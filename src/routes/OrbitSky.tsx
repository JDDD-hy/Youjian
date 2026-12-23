import { useEffect, useRef } from 'react';

export function OrbitSky({ lit }: { lit: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !window.matchMedia) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const scene = canvas.parentElement!;
    let w = 0,
      h = 0,
      frame = 0,
      last = 0,
      started = performance.now(),
      chapter: Element | null = null;
    let x = 0,
      y = 0,
      sourceX = 0,
      sourceY = 0;
    const stars = Array.from(
      { length: 1500 },
      () =>
        [Math.random(), Math.random(), Math.random(), Math.random()] as const,
    );
    function resize() {
      w = innerWidth;
      h = innerHeight;
      const d = Math.min(devicePixelRatio, 1.5);
      canvas!.width = w * d;
      canvas!.height = h * d;
      ctx!.setTransform(d, 0, 0, d, 0, 0);
    }
    resize();
    function draw(now: number) {
      if (!reduced.matches) frame = requestAnimationFrame(draw);
      if (now - last < 30 && !reduced.matches) return;
      last = now;
      const current = scene.querySelector('.review-story__in');
      const lamp = scene
        .querySelector('.annual-review__shade')!
        .getBoundingClientRect();
      const lx = lamp.left + lamp.width / 2,
        ly = lamp.bottom;
      if (current !== chapter) {
        chapter = current;
        started = now;
        sourceX = lx;
        sourceY = ly;
      }
      const age = reduced.matches ? 10 : (now - started) / 1000;
      const t = reduced.matches ? 0 : now / 1000;
      const burst = lit ? Math.exp(-age * 3) : 0;
      const cx = lit ? w * 0.5 : lx,
        cy = lit ? h * 0.5 : ly + lamp.height * 0.5;
      const radius = lit
        ? Math.min(w * 0.49, h * 0.72)
        : Math.min(w * 0.37, 420);
      ctx!.clearRect(0, 0, w, h);
      ctx!.globalCompositeOperation = 'lighter';
      for (const [a, b, c, k] of stars.slice(0, 420)) {
        ctx!.fillStyle =
          'rgba(190,218,255,' + (0.35 + 0.3 * Math.sin(t * 1.6 + k * 20)) + ')';
        ctx!.fillRect(a * w + x * c, b * h + y * c, c * 1.9, c * 1.9);
      }
      ctx!.save();
      ctx!.translate(cx, cy);
      ctx!.rotate(-0.33 + 0.045 * Math.sin(t * 0.38));
      ctx!.scale(
        1 + burst * 0.42,
        (lit ? (w < 700 ? 1.56 : 0.63) : 0.46) + burst * 0.25,
      );
      for (let i = 0; i < 13; i++) {
        const r = radius * (0.86 + i * 0.023);
        ctx!.strokeStyle = i === 3 ? '#98edff59' : '#a19aff1a';
        ctx!.lineWidth = i === 3 ? 1 : 0.6;
        ctx!.beginPath();
        ctx!.arc(0, 0, r, t * 0.06 + i * 1.9, t * 0.06 + i * 1.9 + 3.9);
        ctx!.stroke();
      }
      for (const [a, b, c, k] of stars) {
        const angle = a * Math.PI * 2 + t * (0.035 + b * 0.04);
        const r = radius * (0.95 + (c - 0.5) * (0.08 + 0.68 * k * k));
        const px = Math.cos(angle) * r,
          py = Math.sin(angle) * r;
        ctx!.fillStyle =
          b > 0.83 ? '#ffbf72aa' : c > 0.52 ? '#8a85ff80' : '#52dfff80';
        ctx!.fillRect(px, py, k * 1.8 + 0.4, k * 1.8 + 0.4);
      }
      for (let i = 0; i < 4; i++) {
        const angle = t * (0.22 + i * 0.035) + i * 1.62;
        const r = radius * (0.93 + i * 0.04);
        const color = i % 2 ? '119,207,255' : '255,193,111';
        for (let n = 0; n < 36; n++) {
          ctx!.beginPath();
          ctx!.arc(0, 0, r, angle - (n + 1) * 0.012, angle - n * 0.012);
          ctx!.strokeStyle =
            'rgba(' + color + ',' + 0.85 * (1 - n / 36) ** 3 + ')';
          ctx!.lineWidth = 2;
          ctx!.stroke();
        }
        const px = r * Math.cos(angle),
          py = r * Math.sin(angle);
        const glow = ctx!.createRadialGradient(px, py, 0, px, py, 28);
        glow.addColorStop(0, 'white');
        glow.addColorStop(0.12, 'rgba(' + color + ',.9)');
        glow.addColorStop(1, 'rgba(' + color + ',0)');
        ctx!.fillStyle = glow;
        ctx!.fillRect(px - 28, py - 28, 56, 56);
      }
      ctx!.restore();
      if (lit && age < 1.6) {
        const targets = current?.querySelectorAll(
          '.folio-months i,.folio-days .lit,.review-earned-icon,.folio-date',
        );
        const rects = Array.from(targets ?? [], (e) =>
          e.getBoundingClientRect(),
        );
        for (const [a, b, c] of stars.slice(0, 200)) {
          const p = Math.min(1, age / (0.84 + 0.7 * c));
          const target = rects[Math.floor(a * rects.length)];
          const tx = target ? target.x + target.width * b : cx;
          const ty = target ? target.y + target.height * c : cy;
          const arc = Math.sin(p * Math.PI);
          ctx!.fillStyle = 'rgba(255,209,127,' + (1 - p * p) + ')';
          ctx!.fillRect(
            sourceX + (tx - sourceX) * p + arc * (a - 0.5) * w,
            sourceY + (ty - sourceY) * p + arc * (b - 0.5) * h,
            2.4,
            2.4,
          );
        }
      }
    }
    const reset = () => {
      cancelAnimationFrame(frame);
      resize();
      draw(performance.now());
    };
    const move = (e: PointerEvent) => {
      x = 15 * (e.clientX / w - 0.5);
      y = 15 * (e.clientY / h - 0.5);
    };
    reset();
    window.addEventListener('resize', reset);
    reduced.addEventListener('change', reset);
    window.addEventListener('pointermove', move);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', reset);
      reduced.removeEventListener('change', reset);
      window.removeEventListener('pointermove', move);
    };
  }, [lit]);
  return <canvas className="orbit-sky" ref={ref} aria-hidden />;
}
