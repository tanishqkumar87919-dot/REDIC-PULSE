const TOTAL_FRAMES = 141;
const AUTO_GLIDE_DURATION_MS = 14800;

const CHAPTERS = [
  { id: 0, label: 'PHASE 01 · BIM WIREFRAME', startFrame: 0, endFrame: 21 },
  { id: 1, label: 'PHASE 02 · CAMPUS PODIUM', startFrame: 22, endFrame: 56 },
  { id: 2, label: 'PHASE 03 · URBAN DISTRICT', startFrame: 57, endFrame: 102 },
  { id: 3, label: 'PHASE 04 · SKYLINE SPIRE', startFrame: 103, endFrame: 140 },
];

const BEAT_WINDOWS = [
  { el: null, enterStart: -0.05, holdStart: 0.0, holdEnd: 0.055, exitEnd: 0.095, heroMode: true },
  { el: null, enterStart: 0.11, holdStart: 0.16, holdEnd: 0.29, exitEnd: 0.34, heroMode: false },
  { el: null, enterStart: 0.36, holdStart: 0.41, holdEnd: 0.65, exitEnd: 0.7, heroMode: false },
  { el: null, enterStart: 0.72, holdStart: 0.77, holdEnd: 0.89, exitEnd: 0.93, heroMode: false },
  { el: null, enterStart: 0.945, holdStart: 0.97, holdEnd: 1.05, exitEnd: 1.08, heroMode: false },
];

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function frameUrl(index) {
  const num = String(index + 1).padStart(3, '0');
  return `/frames/ezgif-frame-${num}.png`;
}

// Elements
const preloader = document.getElementById('preloader');
const preloaderPercent = document.getElementById('preloader-percent');
const preloaderBar = document.getElementById('preloader-bar');
const preloaderStatus = document.getElementById('preloader-status');

const scrollStage = document.getElementById('sequence');
const canvas = document.getElementById('sequence-canvas');
const ctx = canvas.getContext('2d', { alpha: false });

const header = document.querySelector('.site-header');
const headerPhaseText = document.getElementById('header-phase-text');
const timelineHud = document.getElementById('timeline-hud');
const playToggleBtn = document.getElementById('play-toggle');
const heroPlayBtn = document.getElementById('hero-play-btn');
const iconPlay = document.getElementById('icon-play');
const iconPause = document.getElementById('icon-pause');

const chapterButtons = Array.from(document.querySelectorAll('.chapter-btn'));
const scrubberTrack = document.getElementById('scrubber-track');
const scrubberFill = document.getElementById('scrubber-fill');
const scrubberThumb = document.getElementById('scrubber-thumb');
const scrubberTooltip = document.getElementById('scrubber-tooltip');

const frameReadout = document.getElementById('frame-readout');
const percentReadout = document.getElementById('percent-readout');
const motionModeBtn = document.getElementById('motion-mode-btn');

const inquiryForm = document.getElementById('inquiry-form');
const formFeedback = document.getElementById('form-feedback');
const replayBtn = document.getElementById('replay-btn');

document.querySelectorAll('[data-beat]').forEach((el) => {
  const idx = Number(el.dataset.beat);
  if (BEAT_WINDOWS[idx]) {
    BEAT_WINDOWS[idx].el = el;
  }
});

// State
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const frames = Array.from({ length: TOTAL_FRAMES }, () => ({ img: null, ready: false }));

const state = {
  loadedCount: 0,
  preloaderDismissed: false,
  cssWidth: window.innerWidth,
  cssHeight: window.innerHeight,
  dpr: 1,

  stageTop: 0,
  scrollableDistance: 1,

  rawStageProgress: 0,
  targetProgress: 0,
  renderProgress: 0,

  blendEnabled: !prefersReducedMotion,
  needsRedraw: true,
  lastDrawTime: performance.now(),
  lastPaintedSignature: '',

  isPlaying: false,
  playScrollFloat: 0,
  programmaticScrollRaf: 0,
  isDraggingScrubber: false,
};

// ============================================================================
// Canvas Sizing & Frame Drawing
// ============================================================================
function updateCanvasSize() {
  state.dpr = Math.min(window.devicePixelRatio || 1, 2);
  state.cssWidth = Math.max(1, window.innerWidth);
  state.cssHeight = Math.max(1, window.innerHeight);

  canvas.width = Math.round(state.cssWidth * state.dpr);
  canvas.height = Math.round(state.cssHeight * state.dpr);
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  updateScrollMetrics();
  state.lastPaintedSignature = '';
  state.needsRedraw = true;
}

function updateScrollMetrics() {
  state.stageTop = scrollStage.offsetTop;
  state.scrollableDistance = Math.max(1, scrollStage.offsetHeight - window.innerHeight);
  syncTargetFromScroll();
}

function syncTargetFromScroll() {
  const raw = (window.scrollY - state.stageTop) / state.scrollableDistance;
  state.rawStageProgress = raw;
  state.targetProgress = clamp(raw, 0, 1);

  const pastSequence = raw >= 1.005;
  timelineHud.classList.toggle('is-hidden', pastSequence);
  if (header) {
    header.classList.toggle('is-solid', raw >= 0.99);
  }

  state.needsRedraw = true;
}

function findNearestReadyFrame(targetIdx) {
  if (frames[targetIdx]?.ready) return targetIdx;
  for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
    const left = targetIdx - offset;
    if (left >= 0 && frames[left]?.ready) return left;
    const right = targetIdx + offset;
    if (right < TOTAL_FRAMES && frames[right]?.ready) return right;
  }
  return -1;
}

function drawFrameImage(img, alpha = 1) {
  const imgW = img.naturalWidth || 736;
  const imgH = img.naturalHeight || 414;
  const cw = state.cssWidth;
  const ch = state.cssHeight;

  const coverScale = Math.max(cw / imgW, ch / imgH);
  const containScale = Math.min(cw / imgW, ch / imgH);
  const aspect = cw / ch;

  // Keep center cube visible on tall portrait screens while going full-bleed on widescreens.
  const scale = aspect >= 1.15 ? coverScale : lerp(containScale, coverScale, 0.34);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const x = (cw - drawW) * 0.5;
  const y =
    aspect < 1
      ? clamp((ch - drawH) * 0.32, 68, Math.max(68, ch * 0.34))
      : (ch - drawH) * 0.5;

  ctx.globalAlpha = alpha;
  ctx.drawImage(img, x, y, drawW, drawH);
}

function renderCanvas(progress, isMoving) {
  const exactIdx = clamp(progress, 0, 1) * (TOTAL_FRAMES - 1);
  const baseIdx = Math.floor(exactIdx);
  const nextIdx = Math.min(TOTAL_FRAMES - 1, baseIdx + 1);
  const frac = exactIdx - baseIdx;

  const shouldBlend =
    state.blendEnabled &&
    isMoving &&
    frac > 0.03 &&
    frac < 0.97 &&
    frames[baseIdx]?.ready &&
    frames[nextIdx]?.ready;

  const signature = shouldBlend
    ? `b:${baseIdx}:${nextIdx}:${Math.round(frac * 50)}`
    : `s:${Math.round(exactIdx)}`;

  if (signature === state.lastPaintedSignature) return;

  const primaryIdx = shouldBlend ? baseIdx : Math.round(exactIdx);
  const resolvedPrimary = findNearestReadyFrame(primaryIdx);
  if (resolvedPrimary === -1) return;

  ctx.globalAlpha = 1;
  ctx.fillStyle = '#050a12';
  ctx.fillRect(0, 0, state.cssWidth, state.cssHeight);

  drawFrameImage(frames[resolvedPrimary].img, 1);

  if (shouldBlend && resolvedPrimary === baseIdx) {
    drawFrameImage(frames[nextIdx].img, smoothstep(frac));
    ctx.globalAlpha = 1;
  }

  state.lastPaintedSignature = signature;
}

// ============================================================================
// Narrative Beats & HUD Synchronization
// ============================================================================
function updateBeats(progress) {
  for (const beat of BEAT_WINDOWS) {
    if (!beat.el) continue;

    let opacity = 0;
    let translateY = 22;

    if (progress >= beat.enterStart && progress <= beat.exitEnd) {
      if (progress < beat.holdStart) {
        const t = smoothstep((progress - beat.enterStart) / (beat.holdStart - beat.enterStart));
        opacity = t;
        translateY = lerp(beat.heroMode ? 12 : 24, 0, t);
      } else if (progress <= beat.holdEnd) {
        opacity = 1;
        translateY = 0;
      } else {
        const t = smoothstep((progress - beat.holdEnd) / (beat.exitEnd - beat.holdEnd));
        opacity = 1 - t;
        translateY = lerp(0, -18, t);
      }
    }

    beat.el.style.opacity = opacity.toFixed(3);
    beat.el.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0)`;
    beat.el.classList.toggle('is-interactive', opacity > 0.35);
  }
}

function updateHud(progress) {
  const clamped = clamp(progress, 0, 1);
  const frameIndex = Math.round(clamped * (TOTAL_FRAMES - 1));
  const frameNumber = frameIndex + 1;
  const pct = clamped * 100;

  scrubberFill.style.width = `${pct.toFixed(2)}%`;
  scrubberThumb.style.left = `${pct.toFixed(2)}%`;
  scrubberTrack.setAttribute('aria-valuenow', String(frameNumber));

  frameReadout.textContent = `FRAME ${String(frameNumber).padStart(3, '0')} / ${TOTAL_FRAMES}`;
  percentReadout.textContent = `${pct.toFixed(1).padStart(4, '0')}%`;

  const chapter =
    CHAPTERS.find((c) => frameIndex >= c.startFrame && frameIndex <= c.endFrame) || CHAPTERS[0];
  headerPhaseText.textContent = chapter.label;

  chapterButtons.forEach((btn, idx) => {
    btn.classList.toggle('is-active', idx === chapter.id);
  });
}

// ============================================================================
// Preloading Pipeline (Keyframes First, Then Remaining Frames)
// ============================================================================
function dismissPreloader() {
  if (state.preloaderDismissed) return;
  state.preloaderDismissed = true;
  preloader.classList.add('is-done');
}

function buildPriorityQueue() {
  const seen = new Set();
  const order = [];

  const pushIdx = (idx) => {
    if (idx >= 0 && idx < TOTAL_FRAMES && !seen.has(idx)) {
      seen.add(idx);
      order.push(idx);
    }
  };

  pushIdx(0);
  for (let i = 0; i < TOTAL_FRAMES; i += 7) pushIdx(i);
  pushIdx(TOTAL_FRAMES - 1);
  for (let i = 0; i < TOTAL_FRAMES; i++) pushIdx(i);

  return order;
}

function loadSingleFrame(idx) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = frameUrl(idx);

    const finalize = () => {
      frames[idx] = { img, ready: true };
      state.loadedCount += 1;

      const pct = Math.round((state.loadedCount / TOTAL_FRAMES) * 100);
      preloaderPercent.textContent = `${pct}%`;
      preloaderBar.style.width = `${pct}%`;
      preloaderStatus.textContent =
        state.loadedCount === TOTAL_FRAMES
          ? 'All 141 volumetric frames cached.'
          : `Caching spatial sequence (${state.loadedCount}/${TOTAL_FRAMES})…`;

      if (idx === 0) {
        state.lastPaintedSignature = '';
        state.needsRedraw = true;
      }

      if (state.loadedCount === TOTAL_FRAMES) {
        setTimeout(dismissPreloader, 160);
      }
      resolve();
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finalize, finalize);
      } else {
        finalize();
      }
    };

    img.onerror = () => {
      state.loadedCount += 1;
      resolve();
    };
  });
}

async function startPreloading() {
  const queue = buildPriorityQueue();
  let cursor = 0;
  const workerCount = 10;

  // Fallback safeguard so UI never blocks indefinitely
  const fallbackTimer = setTimeout(() => {
    if (frames[0]?.ready) dismissPreloader();
  }, 2400);

  const worker = async () => {
    while (cursor < queue.length) {
      const idx = queue[cursor++];
      await loadSingleFrame(idx);
    }
  };

  await Promise.all(Array.from({ length: workerCount }, worker));
  clearTimeout(fallbackTimer);
  dismissPreloader();
  state.needsRedraw = true;
}

// ============================================================================
// Scroll, Auto-Glide & Programmatic Navigation
// ============================================================================
function setAutoGlide(active) {
  state.isPlaying = active;
  playToggleBtn.setAttribute('aria-pressed', String(active));
  playToggleBtn.setAttribute(
    'aria-label',
    active ? 'Pause auto-glide animation' : 'Play auto-glide animation'
  );
  iconPlay.classList.toggle('hidden', active);
  iconPause.classList.toggle('hidden', !active);

  if (active) {
    cancelProgrammaticScroll();
    // If user is below sequence or already at final frame, return to start first
    if (state.rawStageProgress > 0.985 || state.rawStageProgress < 0) {
      window.scrollTo(0, state.stageTop);
      syncTargetFromScroll();
      state.renderProgress = state.targetProgress;
    }
    state.playScrollFloat = window.scrollY;
    state.needsRedraw = true;
  }
}

function cancelProgrammaticScroll() {
  if (state.programmaticScrollRaf) {
    cancelAnimationFrame(state.programmaticScrollRaf);
    state.programmaticScrollRaf = 0;
  }
}

function smoothScrollToY(targetY, duration = 900) {
  setAutoGlide(false);
  cancelProgrammaticScroll();

  const startY = window.scrollY;
  const delta = targetY - startY;
  if (Math.abs(delta) < 2) {
    window.scrollTo(0, targetY);
    return;
  }

  if (prefersReducedMotion) {
    window.scrollTo(0, targetY);
    return;
  }

  const startTime = performance.now();
  const step = (now) => {
    const t = clamp((now - startTime) / duration, 0, 1);
    const eased = easeInOutCubic(t);
    window.scrollTo(0, startY + delta * eased);
    if (t < 1) {
      state.programmaticScrollRaf = requestAnimationFrame(step);
    } else {
      state.programmaticScrollRaf = 0;
    }
  };

  state.programmaticScrollRaf = requestAnimationFrame(step);
}

function jumpToFrame(frameIdx) {
  const clampedIdx = clamp(frameIdx, 0, TOTAL_FRAMES - 1);
  const progress = clampedIdx / (TOTAL_FRAMES - 1);
  const targetY = state.stageTop + progress * state.scrollableDistance;
  smoothScrollToY(targetY, 950);
}

function seekByRatio(ratio) {
  const clamped = clamp(ratio, 0, 1);
  const targetY = state.stageTop + clamped * state.scrollableDistance;
  window.scrollTo(0, targetY);
  syncTargetFromScroll();
}

// ============================================================================
// Main Frame-Rate-Independent Render Loop
// ============================================================================
function tick(now) {
  const dt = Math.min((now - state.lastDrawTime) / 1000, 0.05);
  state.lastDrawTime = now;

  if (state.isPlaying) {
    const pxPerSecond = state.scrollableDistance / (AUTO_GLIDE_DURATION_MS / 1000);
    state.playScrollFloat += pxPerSecond * dt;
    const endY = state.stageTop + state.scrollableDistance;

    if (state.playScrollFloat >= endY) {
      state.playScrollFloat = endY;
      window.scrollTo(0, endY);
      syncTargetFromScroll();
      setAutoGlide(false);
    } else {
      window.scrollTo(0, state.playScrollFloat);
      syncTargetFromScroll();
    }
  }

  const diff = state.targetProgress - state.renderProgress;
  const dampingRate = state.blendEnabled ? 11.5 : 28;
  let isMoving = false;

  if (Math.abs(diff) > 0.00012) {
    if (prefersReducedMotion && !state.isPlaying) {
      state.renderProgress = state.targetProgress;
    } else {
      const alpha = 1 - Math.exp(-dampingRate * dt);
      state.renderProgress += diff * alpha;
      isMoving = true;
    }
    state.needsRedraw = true;
  } else if (diff !== 0) {
    state.renderProgress = state.targetProgress;
    state.needsRedraw = true;
  }

  if (state.isPlaying) {
    isMoving = true;
  }

  if (state.needsRedraw) {
    renderCanvas(state.renderProgress, isMoving);
    updateBeats(state.renderProgress);
    updateHud(state.renderProgress);

    if (!isMoving && Math.abs(state.targetProgress - state.renderProgress) === 0) {
      state.needsRedraw = false;
    }
  }

  requestAnimationFrame(tick);
}

// ============================================================================
// Event Listeners
// ============================================================================
window.addEventListener(
  'scroll',
  () => {
    syncTargetFromScroll();
  },
  { passive: true }
);

const interruptAutoMotion = () => {
  if (state.isPlaying) setAutoGlide(false);
  cancelProgrammaticScroll();
};

window.addEventListener('wheel', interruptAutoMotion, { passive: true });
window.addEventListener('touchstart', interruptAutoMotion, { passive: true });
window.addEventListener('resize', updateCanvasSize);

if (typeof ResizeObserver === 'function') {
  const stageObserver = new ResizeObserver(() => updateScrollMetrics());
  stageObserver.observe(scrollStage);
}

playToggleBtn.addEventListener('click', () => {
  setAutoGlide(!state.isPlaying);
});

heroPlayBtn.addEventListener('click', () => {
  setAutoGlide(true);
});

chapterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetFrame = Number(btn.dataset.frame || 0);
    jumpToFrame(targetFrame);
  });
});

document.querySelectorAll('.jump-frame-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetFrame = Number(btn.dataset.frame || 0);
    jumpToFrame(targetFrame);
  });
});

document.querySelectorAll('[data-scroll-target]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const selector = link.getAttribute('data-scroll-target');
    const target = selector ? document.querySelector(selector) : null;
    if (!target) return;
    e.preventDefault();
    const y = target.id === 'sequence' ? state.stageTop : target.offsetTop;
    smoothScrollToY(y, 900);
  });
});

replayBtn.addEventListener('click', () => {
  smoothScrollToY(state.stageTop, 1000);
});

motionModeBtn.addEventListener('click', () => {
  state.blendEnabled = !state.blendEnabled;
  motionModeBtn.textContent = state.blendEnabled ? 'BLEND: ON' : 'BLEND: OFF';
  state.lastPaintedSignature = '';
  state.needsRedraw = true;
});

// Interactive Scrubber Pointer Events
const getRatioFromPointer = (clientX) => {
  const rect = scrubberTrack.getBoundingClientRect();
  return clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
};

const updateTooltipAtRatio = (ratio) => {
  const frameNum = Math.round(ratio * (TOTAL_FRAMES - 1)) + 1;
  scrubberTooltip.style.left = `clamp(2.6rem, ${(ratio * 100).toFixed(2)}%, calc(100% - 2.6rem))`;
  scrubberTooltip.textContent = `FRAME ${String(frameNum).padStart(3, '0')}`;
};

scrubberTrack.addEventListener('pointerenter', (e) => {
  if (e.pointerType === 'mouse') {
    scrubberTrack.classList.add('is-hovering');
  }
});

scrubberTrack.addEventListener('pointerleave', () => {
  scrubberTrack.classList.remove('is-hovering');
});

scrubberTrack.addEventListener('pointerdown', (e) => {
  setAutoGlide(false);
  cancelProgrammaticScroll();
  state.isDraggingScrubber = true;
  scrubberTrack.classList.add('is-dragging');
  scrubberTrack.setPointerCapture(e.pointerId);

  const ratio = getRatioFromPointer(e.clientX);
  updateTooltipAtRatio(ratio);
  seekByRatio(ratio);
});

scrubberTrack.addEventListener('pointermove', (e) => {
  const ratio = getRatioFromPointer(e.clientX);
  updateTooltipAtRatio(ratio);
  if (state.isDraggingScrubber) {
    seekByRatio(ratio);
  }
});

const endScrubberDrag = () => {
  if (!state.isDraggingScrubber) return;
  state.isDraggingScrubber = false;
  scrubberTrack.classList.remove('is-dragging');
};

scrubberTrack.addEventListener('pointerup', endScrubberDrag);
scrubberTrack.addEventListener('pointercancel', endScrubberDrag);

// Keyboard Navigation
window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  if (e.code === 'Space' && state.rawStageProgress <= 1.05) {
    e.preventDefault();
    setAutoGlide(!state.isPlaying);
  } else if (e.code === 'ArrowRight' && state.rawStageProgress <= 1.05) {
    e.preventDefault();
    setAutoGlide(false);
    const nextIdx = clamp(Math.round(state.targetProgress * (TOTAL_FRAMES - 1)) + 3, 0, TOTAL_FRAMES - 1);
    seekByRatio(nextIdx / (TOTAL_FRAMES - 1));
  } else if (e.code === 'ArrowLeft' && state.rawStageProgress <= 1.05) {
    e.preventDefault();
    setAutoGlide(false);
    const prevIdx = clamp(Math.round(state.targetProgress * (TOTAL_FRAMES - 1)) - 3, 0, TOTAL_FRAMES - 1);
    seekByRatio(prevIdx / (TOTAL_FRAMES - 1));
  }
});

// Inquiry Form Feedback
inquiryForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = inquiryForm.elements.name.value.trim();
  const email = inquiryForm.elements.email.value.trim();
  const asset = inquiryForm.elements.asset.value;

  if (!name || !email || !email.includes('@')) {
    formFeedback.textContent = 'Please provide a valid name and work email address.';
    formFeedback.classList.add('is-error');
    return;
  }

  formFeedback.classList.remove('is-error');
  formFeedback.textContent = `Briefing request logged for ${name} (${asset}). Dossier link prepared.`;
  inquiryForm.reset();
});

// Initialize
motionModeBtn.textContent = state.blendEnabled ? 'BLEND: ON' : 'BLEND: OFF';
updateCanvasSize();
updateBeats(0);
updateHud(0);
startPreloading();
requestAnimationFrame(tick);
