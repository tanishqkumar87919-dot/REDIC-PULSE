'use client';

import { useEffect, useRef } from 'react';

export function ReadingHistoryBeacon({
  targetType,
  targetId,
  enabled,
}: {
  targetType: 'article' | 'report';
  targetId: string;
  enabled: boolean;
}) {
  const sentRef = useRef(false);

  useEffect(() => {
    if (!enabled || sentRef.current || !targetId) return;
    sentRef.current = true;

    fetch('/api/user/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        targetType === 'article'
          ? { articleId: targetId, progressPercent: 100 }
          : { researchReportId: targetId, progressPercent: 100 }
      ),
    }).catch(() => {
      // Best-effort reading telemetry
    });
  }, [enabled, targetId, targetType]);

  return null;
}
