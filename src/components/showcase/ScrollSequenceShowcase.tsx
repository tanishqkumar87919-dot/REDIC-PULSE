'use client';

import { useEffect, useRef, useState } from 'react';
import { SITE_CONFIG } from '@/config/site';
import { cn } from '@/lib/utils/cn';
import './showcase.css';

const TOTAL_FRAMES = 141;
const AUTO_GLIDE_DURATION_MS = 14800;

interface ChapterSpec {
  id: number;
  label: string;
  buttonLabel: string;
  targetFrame: number;
  startFrame: number;
  endFrame: number;
}

const CHAPTERS: readonly ChapterSpec[] = [
  {
    id: 0,
    label: 'LAYER 01 · PLATFORM OVERVIEW',
    buttonLabel: '01 Pulse',
    targetFrame: 0,
    startFrame: 0,
    endFrame: 21,
  },
  {
    id: 1,
    label: 'LAYER 02 · MARKETS & STARTUPS',
    buttonLabel: '02 Markets',
    targetFrame: 34,
    startFrame: 22,
    endFrame: 56,
  },
  {
    id: 2,
    label: 'LAYER 03 · TECH, POLICY & LAUNCHES',
    buttonLabel: '03 Policy & AI',
    targetFrame: 89,
    startFrame: 57,
    endFrame: 102,
  },
  {
    id: 3,
    label: 'LAYER 04 · OSS & FUTURE RESEARCH',
    buttonLabel: '04 Research',
    targetFrame: 140,
    startFrame: 103,
    endFrame: 140,
  },
];

interface BeatWindow {
  enterStart: number;
  holdStart: number;
  holdEnd: number;
  exitEnd: number;
  heroMode: boolean;
}

const BEAT_WINDOWS: readonly BeatWindow[] = [
  { enterStart: -0.05, holdStart: 0.0, holdEnd: 0.055, exitEnd: 0.095, heroMode: true },
  { enterStart: 0.11, holdStart: 0.16, holdEnd: 0.29, exitEnd: 0.34, heroMode: false },
  { enterStart: 0.36, holdStart: 0.41, holdEnd: 0.65, exitEnd: 0.7, heroMode: false },
  { enterStart: 0.72, holdStart: 0.77, holdEnd: 0.89, exitEnd: 0.93, heroMode: false },
  { enterStart: 0.945, holdStart: 0.97, holdEnd: 1.05, exitEnd: 1.08, heroMode: false },
];

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function frameUrl(index: number): string {
  const num = String(index + 1).padStart(3, '0');
  return `/frames/ezgif-frame-${num}.png`;
}

function buildPriorityQueue(): number[] {
  const seen = new Set<number>();
  const order: number[] = [];

  const pushIdx = (idx: number) => {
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

interface FrameSlot {
  img: HTMLImageElement | null;
  ready: boolean;
}

export function ScrollSequenceShowcase({
  supabaseStatus,
}: {
  supabaseStatus: 'connected' | 'unconfigured' | 'error';
}) {
  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const beatRefs = useRef<Array<HTMLElement | null>>([]);
  const scrubberTrackRef = useRef<HTMLDivElement | null>(null);
  const scrubberFillRef = useRef<HTMLDivElement | null>(null);
  const scrubberThumbRef = useRef<HTMLDivElement | null>(null);
  const scrubberTooltipRef = useRef<HTMLDivElement | null>(null);
  const frameReadoutRef = useRef<HTMLSpanElement | null>(null);
  const percentReadoutRef = useRef<HTMLSpanElement | null>(null);
  const hudRef = useRef<HTMLElement | null>(null);

  const [loadPercent, setLoadPercent] = useState(0);
  const [loadedFrames, setLoadedFrames] = useState(0);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [blendEnabled, setBlendEnabled] = useState(true);
  const [activeChapterId, setActiveChapterId] = useState(0);

  const controlsRef = useRef<{
    setAutoGlide: (active: boolean) => void;
    jumpToFrame: (frameIdx: number) => void;
    toggleBlend: () => void;
    scrollToVerticals: () => void;
  } | null>(null);

  useEffect(() => {
    const stageEl = stageRef.current;
    const canvasEl = canvasRef.current;
    if (!stageEl || !canvasEl) return;

    const ctx = canvasEl.getContext('2d', { alpha: false });
    if (!ctx) return;

    let cancelled = false;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frames: FrameSlot[] = Array.from({ length: TOTAL_FRAMES }, () => ({
      img: null,
      ready: false,
    }));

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
      activeChapterId: 0,
    };

    setBlendEnabled(state.blendEnabled);

    const dismissPreloader = () => {
      if (state.preloaderDismissed || cancelled) return;
      state.preloaderDismissed = true;
      setPreloaderDone(true);
    };

    const syncTargetFromScroll = () => {
      const raw = (window.scrollY - state.stageTop) / state.scrollableDistance;
      state.rawStageProgress = raw;
      state.targetProgress = clamp(raw, 0, 1);

      if (hudRef.current) {
        hudRef.current.classList.toggle('is-hidden', raw >= 1.005);
      }
      state.needsRedraw = true;
    };

    const updateScrollMetrics = () => {
      state.stageTop = stageEl.offsetTop;
      state.scrollableDistance = Math.max(1, stageEl.offsetHeight - window.innerHeight);
      syncTargetFromScroll();
    };

    const updateCanvasSize = () => {
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      state.cssWidth = Math.max(1, window.innerWidth);
      state.cssHeight = Math.max(1, window.innerHeight);

      canvasEl.width = Math.round(state.cssWidth * state.dpr);
      canvasEl.height = Math.round(state.cssHeight * state.dpr);
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      updateScrollMetrics();
      state.lastPaintedSignature = '';
      state.needsRedraw = true;
    };

    const findNearestReadyFrame = (targetIdx: number): number => {
      if (frames[targetIdx]?.ready) return targetIdx;
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const left = targetIdx - offset;
        if (left >= 0 && frames[left]?.ready) return left;
        const right = targetIdx + offset;
        if (right < TOTAL_FRAMES && frames[right]?.ready) return right;
      }
      return -1;
    };

    const drawFrameImage = (img: HTMLImageElement, alpha = 1) => {
      const imgW = img.naturalWidth || 736;
      const imgH = img.naturalHeight || 414;
      const cw = state.cssWidth;
      const ch = state.cssHeight;

      const coverScale = Math.max(cw / imgW, ch / imgH);
      const containScale = Math.min(cw / imgW, ch / imgH);
      const aspect = cw / ch;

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
    };

    const renderCanvas = (progress: number, isMoving: boolean) => {
      const exactIdx = clamp(progress, 0, 1) * (TOTAL_FRAMES - 1);
      const baseIdx = Math.floor(exactIdx);
      const nextIdx = Math.min(TOTAL_FRAMES - 1, baseIdx + 1);
      const frac = exactIdx - baseIdx;

      const shouldBlend =
        state.blendEnabled &&
        isMoving &&
        frac > 0.03 &&
        frac < 0.97 &&
        Boolean(frames[baseIdx]?.ready) &&
        Boolean(frames[nextIdx]?.ready);

      const signature = shouldBlend
        ? `b:${baseIdx}:${nextIdx}:${Math.round(frac * 50)}`
        : `s:${Math.round(exactIdx)}`;

      if (signature === state.lastPaintedSignature) return;

      const primaryIdx = shouldBlend ? baseIdx : Math.round(exactIdx);
      const resolvedPrimary = findNearestReadyFrame(primaryIdx);
      if (resolvedPrimary === -1) return;

      const primarySlot = frames[resolvedPrimary];
      if (!primarySlot?.img) return;

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#111111';
      ctx.fillRect(0, 0, state.cssWidth, state.cssHeight);

      drawFrameImage(primarySlot.img, 1);

      const nextSlot = frames[nextIdx];
      if (shouldBlend && resolvedPrimary === baseIdx && nextSlot?.img) {
        drawFrameImage(nextSlot.img, smoothstep(frac));
        ctx.globalAlpha = 1;
      }

      state.lastPaintedSignature = signature;
    };

    const updateBeats = (progress: number) => {
      BEAT_WINDOWS.forEach((beat, idx) => {
        const el = beatRefs.current[idx];
        if (!el) return;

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

        el.style.opacity = opacity.toFixed(3);
        el.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0)`;
        el.classList.toggle('is-interactive', opacity > 0.35);
      });
    };

    const updateHud = (progress: number) => {
      const clamped = clamp(progress, 0, 1);
      const frameIndex = Math.round(clamped * (TOTAL_FRAMES - 1));
      const frameNumber = frameIndex + 1;
      const pct = clamped * 100;

      if (scrubberFillRef.current) {
        scrubberFillRef.current.style.width = `${pct.toFixed(2)}%`;
      }
      if (scrubberThumbRef.current) {
        scrubberThumbRef.current.style.left = `${pct.toFixed(2)}%`;
      }
      if (scrubberTrackRef.current) {
        scrubberTrackRef.current.setAttribute('aria-valuenow', String(frameNumber));
      }
      if (frameReadoutRef.current) {
        frameReadoutRef.current.textContent = `FRAME ${String(frameNumber).padStart(3, '0')} / ${TOTAL_FRAMES}`;
      }
      if (percentReadoutRef.current) {
        percentReadoutRef.current.textContent = `${pct.toFixed(1).padStart(4, '0')}%`;
      }

      const chapter =
        CHAPTERS.find((c) => frameIndex >= c.startFrame && frameIndex <= c.endFrame) ?? CHAPTERS[0];
      if (chapter && chapter.id !== state.activeChapterId) {
        state.activeChapterId = chapter.id;
        setActiveChapterId(chapter.id);
      }
    };

    const cancelProgrammaticScroll = () => {
      if (state.programmaticScrollRaf) {
        cancelAnimationFrame(state.programmaticScrollRaf);
        state.programmaticScrollRaf = 0;
      }
    };

    const setAutoGlide = (active: boolean) => {
      state.isPlaying = active;
      setIsPlaying(active);

      if (active) {
        cancelProgrammaticScroll();
        if (state.rawStageProgress > 0.985 || state.rawStageProgress < 0) {
          window.scrollTo(0, state.stageTop);
          syncTargetFromScroll();
          state.renderProgress = state.targetProgress;
        }
        state.playScrollFloat = window.scrollY;
        state.needsRedraw = true;
      }
    };

    const smoothScrollToY = (targetY: number, duration = 900) => {
      setAutoGlide(false);
      cancelProgrammaticScroll();

      const startY = window.scrollY;
      const delta = targetY - startY;
      if (Math.abs(delta) < 2 || prefersReducedMotion) {
        window.scrollTo(0, targetY);
        return;
      }

      const startTime = performance.now();
      const step = (now: number) => {
        if (cancelled) return;
        const t = clamp((now - startTime) / duration, 0, 1);
        window.scrollTo(0, startY + delta * easeInOutCubic(t));
        if (t < 1) {
          state.programmaticScrollRaf = requestAnimationFrame(step);
        } else {
          state.programmaticScrollRaf = 0;
        }
      };

      state.programmaticScrollRaf = requestAnimationFrame(step);
    };

    const jumpToFrame = (frameIdx: number) => {
      const clampedIdx = clamp(frameIdx, 0, TOTAL_FRAMES - 1);
      const progress = clampedIdx / (TOTAL_FRAMES - 1);
      const targetY = state.stageTop + progress * state.scrollableDistance;
      smoothScrollToY(targetY, 950);
    };

    const seekByRatio = (ratio: number) => {
      const clamped = clamp(ratio, 0, 1);
      const targetY = state.stageTop + clamped * state.scrollableDistance;
      window.scrollTo(0, targetY);
      syncTargetFromScroll();
    };

    controlsRef.current = {
      setAutoGlide,
      jumpToFrame,
      toggleBlend: () => {
        state.blendEnabled = !state.blendEnabled;
        setBlendEnabled(state.blendEnabled);
        state.lastPaintedSignature = '';
        state.needsRedraw = true;
      },
      scrollToVerticals: () => {
        const target =
          document.getElementById('breaking') ?? document.getElementById('verticals');
        if (target) {
          smoothScrollToY(target.offsetTop, 900);
        }
      },
    };

    // Priority preload loop
    const queue = buildPriorityQueue();
    let cursor = 0;
    const fallbackTimer = setTimeout(() => {
      if (frames[0]?.ready) dismissPreloader();
    }, 2400);

    const loadSingleFrame = (idx: number) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = frameUrl(idx);

        const finalize = () => {
          if (cancelled) {
            resolve();
            return;
          }
          frames[idx] = { img, ready: true };
          state.loadedCount += 1;
          const pct = Math.round((state.loadedCount / TOTAL_FRAMES) * 100);
          setLoadedFrames(state.loadedCount);
          setLoadPercent(pct);

          if (idx === 0) {
            state.lastPaintedSignature = '';
            state.needsRedraw = true;
          }
          if (state.loadedCount === TOTAL_FRAMES) {
            setTimeout(dismissPreloader, 150);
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
          if (!cancelled) {
            state.loadedCount += 1;
            setLoadedFrames(state.loadedCount);
          }
          resolve();
        };
      });

    void Promise.all(
      Array.from({ length: 10 }, async () => {
        while (cursor < queue.length && !cancelled) {
          const next = queue[cursor++];
          if (next !== undefined) {
            await loadSingleFrame(next);
          }
        }
      })
    ).then(() => {
      clearTimeout(fallbackTimer);
      dismissPreloader();
      state.needsRedraw = true;
    });

    // Main rAF render loop
    let rafId = 0;
    const tick = (now: number) => {
      if (cancelled) return;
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

      rafId = requestAnimationFrame(tick);
    };

    const interruptAutoMotion = () => {
      if (state.isPlaying) setAutoGlide(false);
      cancelProgrammaticScroll();
    };

    const scrubberEl = scrubberTrackRef.current;
    const getRatioFromPointer = (clientX: number) => {
      if (!scrubberEl) return 0;
      const rect = scrubberEl.getBoundingClientRect();
      return clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    };

    const updateTooltipAtRatio = (ratio: number) => {
      if (!scrubberTooltipRef.current) return;
      const frameNum = Math.round(ratio * (TOTAL_FRAMES - 1)) + 1;
      scrubberTooltipRef.current.style.left = `clamp(2.6rem, ${(ratio * 100).toFixed(2)}%, calc(100% - 2.6rem))`;
      scrubberTooltipRef.current.textContent = `FRAME ${String(frameNum).padStart(3, '0')}`;
    };

    const onScrubberEnter = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        scrubberEl?.classList.add('is-hovering');
      }
    };
    const onScrubberLeave = () => {
      scrubberEl?.classList.remove('is-hovering');
    };
    const onScrubberDown = (e: PointerEvent) => {
      setAutoGlide(false);
      cancelProgrammaticScroll();
      state.isDraggingScrubber = true;
      scrubberEl?.classList.add('is-dragging');
      scrubberEl?.setPointerCapture(e.pointerId);
      const ratio = getRatioFromPointer(e.clientX);
      updateTooltipAtRatio(ratio);
      seekByRatio(ratio);
    };
    const onScrubberMove = (e: PointerEvent) => {
      const ratio = getRatioFromPointer(e.clientX);
      updateTooltipAtRatio(ratio);
      if (state.isDraggingScrubber) {
        seekByRatio(ratio);
      }
    };
    const onScrubberUp = () => {
      if (!state.isDraggingScrubber) return;
      state.isDraggingScrubber = false;
      scrubberEl?.classList.remove('is-dragging');
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space' && state.rawStageProgress <= 1.05) {
        e.preventDefault();
        setAutoGlide(!state.isPlaying);
      } else if (e.code === 'ArrowRight' && state.rawStageProgress <= 1.05) {
        e.preventDefault();
        setAutoGlide(false);
        const nextIdx = clamp(
          Math.round(state.targetProgress * (TOTAL_FRAMES - 1)) + 3,
          0,
          TOTAL_FRAMES - 1
        );
        seekByRatio(nextIdx / (TOTAL_FRAMES - 1));
      } else if (e.code === 'ArrowLeft' && state.rawStageProgress <= 1.05) {
        e.preventDefault();
        setAutoGlide(false);
        const prevIdx = clamp(
          Math.round(state.targetProgress * (TOTAL_FRAMES - 1)) - 3,
          0,
          TOTAL_FRAMES - 1
        );
        seekByRatio(prevIdx / (TOTAL_FRAMES - 1));
      }
    };

    window.addEventListener('scroll', syncTargetFromScroll, { passive: true });
    window.addEventListener('wheel', interruptAutoMotion, { passive: true });
    window.addEventListener('touchstart', interruptAutoMotion, { passive: true });
    window.addEventListener('resize', updateCanvasSize);
    window.addEventListener('keydown', onKeyDown);

    scrubberEl?.addEventListener('pointerenter', onScrubberEnter);
    scrubberEl?.addEventListener('pointerleave', onScrubberLeave);
    scrubberEl?.addEventListener('pointerdown', onScrubberDown);
    scrubberEl?.addEventListener('pointermove', onScrubberMove);
    scrubberEl?.addEventListener('pointerup', onScrubberUp);
    scrubberEl?.addEventListener('pointercancel', onScrubberUp);

    let stageObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver === 'function') {
      stageObserver = new ResizeObserver(() => updateScrollMetrics());
      stageObserver.observe(stageEl);
    }

    updateCanvasSize();
    updateBeats(0);
    updateHud(0);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
      cancelAnimationFrame(rafId);
      cancelProgrammaticScroll();
      stageObserver?.disconnect();
      window.removeEventListener('scroll', syncTargetFromScroll);
      window.removeEventListener('wheel', interruptAutoMotion);
      window.removeEventListener('touchstart', interruptAutoMotion);
      window.removeEventListener('resize', updateCanvasSize);
      window.removeEventListener('keydown', onKeyDown);
      scrubberEl?.removeEventListener('pointerenter', onScrubberEnter);
      scrubberEl?.removeEventListener('pointerleave', onScrubberLeave);
      scrubberEl?.removeEventListener('pointerdown', onScrubberDown);
      scrubberEl?.removeEventListener('pointermove', onScrubberMove);
      scrubberEl?.removeEventListener('pointerup', onScrubberUp);
      scrubberEl?.removeEventListener('pointercancel', onScrubberUp);
    };
  }, []);

  const currentChapter = CHAPTERS[activeChapterId] ?? CHAPTERS[0];

  return (
    <>
      <section
        id="sequence"
        ref={stageRef}
        className="rp-scroll-stage -mt-16"
        aria-label="REDIC PULSE 141-frame smooth scroll intelligence showcase"
      >
        <div className="rp-sticky-viewport">
          <canvas
            ref={canvasRef}
            className="rp-sequence-canvas"
            aria-label="Volumetric 141-frame architectural animation canvas"
          />

          <div className="rp-canvas-vignette" aria-hidden="true" />

          {/* Preloader Curtain */}
          <div
            className={cn('rp-preloader', preloaderDone && 'is-done')}
            aria-live="polite"
            aria-hidden={preloaderDone}
          >
            <div className="rp-preloader-inner">
              <div className="rp-preloader-cube" aria-hidden="true">
                <svg viewBox="0 0 64 64" fill="none">
                  <path
                    d="M32 6L56 20V44L32 58L8 44V20L32 6Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M32 6V32M32 32L56 20M32 32L8 20M32 32V58"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    opacity="0.65"
                  />
                </svg>
              </div>
              <div className="flex w-full items-center justify-between font-mono text-[11px] tracking-wider">
                <span className="text-[#FFD84D]">REDIC PULSE // SPATIAL SEQUENCE</span>
                <span className="tabular-nums text-white">{loadPercent}%</span>
              </div>
              <div className="rp-preloader-track">
                <div className="rp-preloader-bar" style={{ width: `${loadPercent}%` }} />
              </div>
              <p className="m-0 font-mono text-[11px] text-[#A3A198]">
                {loadedFrames >= TOTAL_FRAMES
                  ? 'All 141 volumetric frames cached.'
                  : `Caching spatial sequence (${loadedFrames}/${TOTAL_FRAMES})…`}
              </p>
            </div>
          </div>

          {/* Registration Marks */}
          <div className="rp-blueprint-reticle" aria-hidden="true">
            <span className="rp-reticle-corner tl" />
            <span className="rp-reticle-corner tr" />
            <span className="rp-reticle-corner bl" />
            <span className="rp-reticle-corner br" />
          </div>

          {/* Synchronized Story Beats */}
          <div className="rp-beat-layer">
            {/* Beat 0: Hero Intro */}
            <article
              ref={(el) => {
                beatRefs.current[0] = el;
              }}
              className="rp-story-beat"
            >
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#FFD84D] uppercase">
                  {SITE_CONFIG.name} // 141 SPATIAL FRAMES
                </span>
                <span className="rounded-[2px] border border-[#3A3A38] bg-[#222222]/90 px-2 py-0.5 font-mono text-[10px] text-[#E5E2D8] uppercase">
                  Supabase: {supabaseStatus}
                </span>
              </div>
              <h1 className="mb-3 font-editorial text-4xl leading-[1.06] font-medium tracking-[-0.015em] text-white sm:text-6xl">
                {SITE_CONFIG.name}
                <span className="mt-1.5 block font-editorial italic text-[#FFF3BF]">
                  {SITE_CONFIG.tagline}
                </span>
              </h1>
              <p className="mb-5 max-w-[44ch] text-sm leading-relaxed text-[#E5E2D8] sm:text-base">
                Scroll to glide smoothly through India&apos;s business, capital markets, AI,
                policy, infrastructure, and open-source intelligence platform.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => controlsRef.current?.setAutoGlide(true)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[2px] border border-[#F5C518] bg-[#F5C518] px-5 py-2.5 font-display text-xs font-semibold tracking-[0.04em] text-[#111111] uppercase transition-colors hover:border-[#DDA80E] hover:bg-[#DDA80E]"
                >
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-[#111111]" fill="currentColor" aria-hidden="true">
                    <path d="M4.2 2.8a.6.6 0 0 1 .9-.52l8.2 4.9a.6.6 0 0 1 0 1.04l-8.2 4.9a.6.6 0 0 1-.9-.52V2.8z" />
                  </svg>
                  <span>Auto Glide Sequence</span>
                </button>
                <div className="inline-flex items-center gap-2.5 font-mono text-[11px] tracking-[0.14em] text-[#D8D5CB]">
                  <span className="rp-scroll-cue-line" />
                  <span>SCROLL TO SCRUB</span>
                </div>
              </div>
            </article>

            {/* Beat 1: Business, Startups & Markets */}
            <article
              ref={(el) => {
                beatRefs.current[1] = el;
              }}
              className="rp-story-beat"
            >
              <div className="mb-2">
                <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#FFD84D] uppercase">
                  PHASE 01 · BUSINESS, STARTUPS &amp; MARKETS
                </span>
              </div>
              <h2 className="mb-2.5 font-editorial text-3xl leading-[1.08] font-medium tracking-[-0.015em] text-white sm:text-4xl">
                Capital Flows &amp; Venture Velocity
              </h2>
              <p className="mb-4 max-w-[44ch] text-sm leading-relaxed text-[#E5E2D8] sm:text-base">
                Real-time visibility across Indian startup funding rounds, NSE/BSE sector
                rotations, RBI liquidity policies, and institutional deal flow.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <div className="rounded-[2px] border border-[#3A3A38] bg-[#171717]/92 px-3.5 py-2">
                  <span className="block font-mono text-[10px] tracking-wider text-[#FFD84D]">
                    VERTICAL 01
                  </span>
                  <span className="font-display text-xs font-semibold text-white">
                    BUSINESS &amp; STARTUPS
                  </span>
                </div>
                <div className="rounded-[2px] border border-[#3A3A38] bg-[#171717]/92 px-3.5 py-2">
                  <span className="block font-mono text-[10px] tracking-wider text-[#FFD84D]">
                    VERTICAL 02
                  </span>
                  <span className="font-display text-xs font-semibold text-white">
                    STOCK MARKETS
                  </span>
                </div>
              </div>
            </article>

            {/* Beat 2: Tech, Policy & Launches */}
            <article
              ref={(el) => {
                beatRefs.current[2] = el;
              }}
              className="rp-story-beat"
            >
              <div className="mb-2">
                <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#FFD84D] uppercase">
                  PHASE 02 · AI, POLICY &amp; UPCOMING LAUNCHES
                </span>
              </div>
              <h2 className="mb-2.5 font-editorial text-3xl leading-[1.08] font-medium tracking-[-0.015em] text-white sm:text-4xl">
                Sovereign AI, Policy &amp; Flagships
              </h2>
              <p className="mb-4 max-w-[44ch] text-sm leading-relaxed text-[#E5E2D8] sm:text-base">
                Connecting IndiaAI compute breakthroughs, PLI manufacturing schemes, and major
                upcoming infrastructure and enterprise launches.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <div className="rounded-[2px] border border-[#3A3A38] bg-[#171717]/92 px-3.5 py-2">
                  <span className="block font-mono text-[10px] tracking-wider text-[#FFD84D]">
                    VERTICAL 03
                  </span>
                  <span className="font-display text-xs font-semibold text-white">
                    TECH &amp; AI
                  </span>
                </div>
                <div className="rounded-[2px] border border-[#3A3A38] bg-[#171717]/92 px-3.5 py-2">
                  <span className="block font-mono text-[10px] tracking-wider text-[#FFD84D]">
                    VERTICAL 04
                  </span>
                  <span className="font-display text-xs font-semibold text-white">
                    GOVT SCHEMES
                  </span>
                </div>
                <div className="rounded-[2px] border border-[#3A3A38] bg-[#171717]/92 px-3.5 py-2">
                  <span className="block font-mono text-[10px] tracking-wider text-[#FFD84D]">
                    VERTICAL 05
                  </span>
                  <span className="font-display text-xs font-semibold text-white">
                    UPCOMING PROJECTS
                  </span>
                </div>
              </div>
            </article>

            {/* Beat 3: Developer Ecosystem & Future Markets */}
            <article
              ref={(el) => {
                beatRefs.current[3] = el;
              }}
              className="rp-story-beat"
            >
              <div className="mb-2">
                <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#FFD84D] uppercase">
                  PHASE 03 · DEVELOPERS &amp; FUTURE MARKETS
                </span>
              </div>
              <h2 className="mb-2.5 font-editorial text-3xl leading-[1.08] font-medium tracking-[-0.015em] text-white sm:text-4xl">
                Open Source &amp; Sector Research
              </h2>
              <p className="mb-4 max-w-[44ch] text-sm leading-relaxed text-[#E5E2D8] sm:text-base">
                Tracking India&apos;s open-source engineering ecosystem, DPI protocols, clean
                energy, space-tech, and multi-year strategic intelligence.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <div className="rounded-[2px] border border-[#3A3A38] bg-[#171717]/92 px-3.5 py-2">
                  <span className="block font-mono text-[10px] tracking-wider text-[#FFD84D]">
                    VERTICAL 06
                  </span>
                  <span className="font-display text-xs font-semibold text-white">
                    DEVELOPER OSS
                  </span>
                </div>
                <div className="rounded-[2px] border border-[#3A3A38] bg-[#171717]/92 px-3.5 py-2">
                  <span className="block font-mono text-[10px] tracking-wider text-[#FFD84D]">
                    VERTICAL 07
                  </span>
                  <span className="font-display text-xs font-semibold text-white">
                    FUTURE MARKETS
                  </span>
                </div>
              </div>
            </article>

            {/* Beat 4: Sequence Complete */}
            <div
              ref={(el) => {
                beatRefs.current[4] = el;
              }}
              className="rp-sequence-end-cue"
            >
              <span className="font-mono text-[11px] tracking-[0.14em] text-[#FFD84D] uppercase">
                FRAME 141 / 141 · SEQUENCE COMPLETE
              </span>
              <button
                type="button"
                onClick={() => controlsRef.current?.scrollToVerticals()}
                className="cursor-pointer border-0 bg-transparent p-0 text-left font-editorial text-xl font-medium text-white transition-colors hover:text-[#FFD84D]"
              >
                Continue to Front Page &amp; Market Dispatch ↓
              </button>
            </div>
          </div>

          {/* Bottom Scrubber & Chapter HUD pinned inside sticky viewport */}
          <aside
            ref={hudRef}
            className="rp-timeline-hud"
            aria-label={`Animation playback and chapter scrubber (${currentChapter?.label ?? 'LAYER 01 · PLATFORM OVERVIEW'})`}
          >
            <div className="rp-hud-left">
              <button
                type="button"
                className="rp-hud-icon-btn"
                aria-label={isPlaying ? 'Pause auto-glide animation' : 'Play auto-glide animation'}
                aria-pressed={isPlaying}
                title="Play / Pause Auto Glide (Space)"
                onClick={() => controlsRef.current?.setAutoGlide(!isPlaying)}
              >
                {isPlaying ? (
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                    <rect x="3.5" y="2.5" width="3.2" height="11" rx="0.4" />
                    <rect x="9.3" y="2.5" width="3.2" height="11" rx="0.4" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                    <path d="M4.2 2.8a.6.6 0 0 1 .9-.52l8.2 4.9a.6.6 0 0 1 0 1.04l-8.2 4.9a.6.6 0 0 1-.9-.52V2.8z" />
                  </svg>
                )}
              </button>

              <div className="rp-hud-chapters" role="group" aria-label="Sequence Chapters">
                {CHAPTERS.map((chapter) => (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => controlsRef.current?.jumpToFrame(chapter.targetFrame)}
                    className={cn('rp-chapter-btn', activeChapterId === chapter.id && 'is-active')}
                  >
                    {chapter.buttonLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="rp-hud-scrubber-wrap">
              <div
                ref={scrubberTrackRef}
                className="rp-scrubber-track"
                role="slider"
                tabIndex={0}
                aria-label="Scrub animation frame"
                aria-valuemin={1}
                aria-valuemax={TOTAL_FRAMES}
                aria-valuenow={1}
              >
                <div ref={scrubberFillRef} className="rp-scrubber-fill" />
                <div ref={scrubberThumbRef} className="rp-scrubber-thumb" />
                <div ref={scrubberTooltipRef} className="rp-scrubber-tooltip" aria-hidden="true">
                  FRAME 001
                </div>
              </div>
            </div>

            <div className="rp-hud-right">
              <div className="flex items-baseline gap-2 font-mono tabular-nums">
                <span ref={frameReadoutRef} className="text-[11px] text-white">
                  FRAME 001 / 141
                </span>
                <span ref={percentReadoutRef} className="text-[11px] text-[#A3A198]">
                  00.0%
                </span>
              </div>
              <button
                type="button"
                onClick={() => controlsRef.current?.toggleBlend()}
                className="cursor-pointer rounded-[2px] border border-[#3A3A38] bg-[#222222] px-2.5 py-1 font-mono text-[10px] tracking-wider text-[#E5E2D8] transition-colors hover:border-[#F5C518] hover:text-[#FFD84D]"
                title="Toggle Sub-Frame Optical Blend & Inertia"
              >
                {blendEnabled ? 'BLEND: ON' : 'BLEND: OFF'}
              </button>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
