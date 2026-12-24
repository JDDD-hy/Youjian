import { useEffect, useRef, useState } from 'react';
import { AchievementIcon } from '../components/AchievementIcon';
import type { Achievement } from '../domain/types';
import {
  achievementTitle,
  achievementCondition,
} from '../domain/achievementTier';
import { isoDateInTimezone } from '../lib/format';

// Fixed 120 Hz steps in the jar's 280 × 252 coordinate system.
function pour(count: number) {
  const r = Math.min(25, 92 / Math.ceil(Math.sqrt(count)));
  const balls = Array.from({ length: count }, (_, i) => ({
    x: 140 + Math.sin(i * 2.4) * 43,
    y: -r,
    vx: Math.cos(i * 2.4) * 1.3,
    vy: 1,
  }));
  const delay = Math.min(16, Math.ceil(220 / count));
  function step(frame: number) {
    const n = Math.min(count, 1 + Math.floor(frame / delay));
    for (let i = 0; i < n; i++) {
      const b = balls[i]!;
      b.vy += 0.098;
      b.y += b.vy;
      b.x += b.vx;
    }
    for (let pass = 0; pass < 6; pass++) {
      for (let i = 0; i < n; i++) {
        const b = balls[i]!;
        for (let j = 0; j < i; j++) {
          const a = balls[j]!,
            dx = b.x - a.x,
            dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          if (!d || d >= 2 * r) continue;
          const nx = dx / d,
            ny = dy / d,
            push = r - d / 2;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
          const impulse =
            Math.min(0, (b.vx - a.vx) * nx + (b.vy - a.vy) * ny) * 0.62;
          a.vx += nx * impulse;
          a.vy += ny * impulse;
          b.vx -= nx * impulse;
          b.vy -= ny * impulse;
        }
        const wall =
          26 +
          Math.min(40, Math.max(0, 83 - b.y) * 0.86) +
          Math.max(0, b.y - 214) * 0.55;
        if (b.x < wall + r || b.x > 280 - wall - r) {
          b.x = Math.min(280 - wall - r, Math.max(wall + r, b.x));
          b.vx *= -0.42;
        }
        if (b.y > 235 - r) {
          b.y = 235 - r;
          b.vy *= -0.33;
          b.vx *= 0.89;
        }
      }
    }
    return n;
  }
  return { balls, r, step, end: delay * (count - 1) + 250 };
}

export function AchievementJar({
  items,
  timezone,
}: {
  items: Achievement[];
  timezone: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [selected, select] = useState<number | null>(null);
  const [round, replay] = useState(0);
  const chosen = selected === null ? null : items[selected];
  useEffect(() => {
    const root = ref.current!;
    const nodes = root.querySelectorAll('button');
    const { balls, r, step, end } = pour(items.length);
    const still =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
    let frame = 0,
      request = 0,
      start = 0;
    function tick(now: number) {
      if (!start) start = now;
      const limit = still
        ? end
        : Math.min(end, Math.floor((now - start) * 0.12));
      let n = 0;
      while (frame <= limit) n = step(frame++);
      if (n)
        nodes.forEach((node, i) => {
          const b = balls[i]!;
          node.style.visibility = i < n ? 'visible' : 'hidden';
          node.style.width = (2 * r) / 2.8 + '%';
          node.style.transform =
            'translate(' +
            ((b.x - r) * 50) / r +
            '%,' +
            ((b.y - r) * 50) / r +
            '%) rotate(' +
            (Math.sin(i * 8) * 11 + b.vx * 9) +
            'deg)';
        });
      if (frame <= end) request = requestAnimationFrame(tick);
    }
    if (still) tick(0);
    else request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [items.length, round]);
  return (
    <div className="jar-display">
      <div className="jar-glass">
        <div className="jar-badges" ref={ref}>
          {items.map((item, i) => (
            <button
              type="button"
              key={item.achievement_id}
              aria-label={achievementTitle(item)}
              aria-pressed={selected === i}
              onClick={() => select(i)}
            >
              <AchievementIcon item={item} />
            </button>
          ))}
        </div>
        <div className="jar-rim" />
      </div>
      <div className="jar-caption" aria-live="polite">
        {chosen ? (
          <>
            <strong>{achievementTitle(chosen)}</strong> ·{' '}
            {isoDateInTimezone(timezone, new Date(chosen.earned_at))}
            <div>{achievementCondition(chosen)}</div>
            {chosen.participants?.map((p) => p.display_name).join('、')}
          </>
        ) : (
          <>轻点罐里的图标，查看成就</>
        )}
      </div>
      <button
        className="jar-repeat"
        onClick={() => {
          select(null);
          replay((v) => v + 1);
        }}
      >
        ↻ 再倒一次
      </button>
    </div>
  );
}
