import { type RefObject, useEffect, useRef } from 'react';

interface Bubble {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  life: number;
  maxLife: number;
  phase: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface TileState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface WaterCanvasProps {
  tileRefs: RefObject<(HTMLDivElement | null)[]>;
}

/**
 * Lightweight, zero-dependency water bubble + ripple canvas paired with
 * gentle GPU-only push-away and drift-back physics on background tiles.
 * Auto-pauses when idle and fully disables under prefers-reduced-motion.
 */
export function WaterCanvas({ tileRefs }: WaterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    const context = canvasEl.getContext('2d', { alpha: true });
    if (!context) return;

    const canvas: HTMLCanvasElement = canvasEl;
    const ctx: CanvasRenderingContext2D = context;

    let disposed = false;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId: number | null = null;
    let lastMoveSpawn = 0;

    const bubbles: Bubble[] = [];
    const ripples: Ripple[] = [];
    const tileStates: TileState[] = [];

    function isCompactScreen() {
      return width < 640;
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = isCompactScreen() ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function ensureTileStates(count: number) {
      while (tileStates.length < count) {
        tileStates.push({ x: 0, y: 0, vx: 0, vy: 0 });
      }
    }

    function spawnBubble(x: number, y: number, burst = false) {
      const maxBubbles = isCompactScreen() ? 16 : 26;
      if (bubbles.length >= maxBubbles) {
        bubbles.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const speed = burst ? 0.6 + Math.random() * 1.1 : 0.15 + Math.random() * 0.35;
      bubbles.push({
        x: x + (Math.random() - 0.5) * (burst ? 14 : 18),
        y: y + (Math.random() - 0.5) * (burst ? 14 : 18),
        r: burst ? 3.5 + Math.random() * 6 : 2.5 + Math.random() * 5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.5 - (0.45 + Math.random() * 0.65),
        alpha: burst ? 0.42 : 0.28,
        life: 0,
        maxLife: burst ? 52 + Math.random() * 28 : 44 + Math.random() * 24,
        phase: Math.random() * Math.PI * 2,
      });
    }

    function spawnRipple(x: number, y: number) {
      const maxRipples = isCompactScreen() ? 4 : 6;
      if (ripples.length >= maxRipples) {
        ripples.shift();
      }
      ripples.push({
        x,
        y,
        r: 8,
        maxR: isCompactScreen() ? 86 : 120,
        alpha: 0.34,
      });
    }

    function applyWaterImpulse(px: number, py: number, strength: number) {
      const tiles = tileRefs.current;
      if (!tiles || tiles.length === 0) return;
      ensureTileStates(tiles.length);

      const cols = 3;
      const rows = 3;
      const cellW = width / cols;
      const cellH = height / rows;
      const maxDist = Math.hypot(width, height) * 0.55;

      for (let i = 0; i < tiles.length; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = (col + 0.5) * cellW;
        const cy = (row + 0.5) * cellH;
        const dx = cx - px;
        const dy = cy - py;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist > maxDist) continue;

        const falloff = (1 - dist / maxDist) ** 1.35;
        const push = falloff * strength;
        tileStates[i].vx += (dx / dist) * push;
        tileStates[i].vy += (dy / dist) * push;
      }
    }

    function startLoop() {
      if (rafId !== null || disposed || motionQuery.matches) return;
      rafId = window.requestAnimationFrame(tick);
    }

    function tick() {
      rafId = null;
      if (disposed || motionQuery.matches) return;

      ctx.clearRect(0, 0, width, height);

      // Draw & advance expanding water ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += (rp.maxR - rp.r) * 0.085 + 0.65;
        const progress = rp.r / rp.maxR;
        const a = rp.alpha * (1 - progress);
        if (progress >= 1 || a <= 0.01) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 240, 222, ${a.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Subtle inner secondary echo ring
        if (rp.r > 18) {
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r * 0.68, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(251, 191, 36, ${(a * 0.42).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Draw & advance soft translucent bubbles
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.life += 1;
        if (b.life >= b.maxLife) {
          bubbles.splice(i, 1);
          continue;
        }
        const t = b.life / b.maxLife;
        b.x += b.vx + Math.sin(b.phase + b.life * 0.12) * 0.28;
        b.y += b.vy;
        b.vx *= 0.985;
        b.vy *= 0.992;

        const fade = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
        const a = b.alpha * Math.max(0, fade);

        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 242, 226, ${(a * 0.22).toFixed(3)})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 244, 232, ${(a * 0.88).toFixed(3)})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // Tiny water glint highlight
        ctx.beginPath();
        ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, Math.max(0.9, b.r * 0.22), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${(a * 0.9).toFixed(3)})`;
        ctx.fill();
      }

      // Advance gentle background tile push-away & drift-back physics
      let tilesMoving = false;
      const tiles = tileRefs.current;
      if (tiles) {
        ensureTileStates(tiles.length);
        const maxShift = isCompactScreen() ? 10 : 18;

        for (let i = 0; i < tiles.length; i++) {
          const st = tileStates[i];
          const el = tiles[i];
          // Soft spring return toward origin + smooth water damping
          st.vx = (st.vx - st.x * 0.055) * 0.84;
          st.vy = (st.vy - st.y * 0.055) * 0.84;
          st.x = Math.max(-maxShift, Math.min(maxShift, st.x + st.vx));
          st.y = Math.max(-maxShift, Math.min(maxShift, st.y + st.vy));

          if (Math.abs(st.x) < 0.06 && Math.abs(st.y) < 0.06 && Math.abs(st.vx) < 0.04 && Math.abs(st.vy) < 0.04) {
            st.x = 0;
            st.y = 0;
            st.vx = 0;
            st.vy = 0;
            if (el) el.style.transform = 'translate3d(0px, 0px, 0px)';
          } else {
            tilesMoving = true;
            if (el) {
              el.style.transform = `translate3d(${st.x.toFixed(2)}px, ${st.y.toFixed(2)}px, 0px)`;
            }
          }
        }
      }

      if (bubbles.length > 0 || ripples.length > 0 || tilesMoving) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function handlePointerMove(event: PointerEvent) {
      if (motionQuery.matches) return;
      const now = performance.now();
      if (now - lastMoveSpawn < (isCompactScreen() ? 85 : 58)) return;
      lastMoveSpawn = now;

      spawnBubble(event.clientX, event.clientY, false);
      applyWaterImpulse(event.clientX, event.clientY, isCompactScreen() ? 0.8 : 1.15);
      startLoop();
    }

    function handlePointerDown(event: PointerEvent) {
      if (motionQuery.matches) return;
      spawnRipple(event.clientX, event.clientY);
      const count = isCompactScreen() ? 3 : 5;
      for (let i = 0; i < count; i++) {
        spawnBubble(event.clientX, event.clientY, true);
      }
      applyWaterImpulse(event.clientX, event.clientY, isCompactScreen() ? 2.4 : 3.4);
      startLoop();
    }

    function handleMotionChange() {
      if (motionQuery.matches) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        bubbles.length = 0;
        ripples.length = 0;
        ctx.clearRect(0, 0, width, height);
        const tiles = tileRefs.current;
        if (tiles) {
          for (let i = 0; i < tiles.length; i++) {
            const el = tiles[i];
            if (el) el.style.transform = 'translate3d(0px, 0px, 0px)';
            if (tileStates[i]) {
              tileStates[i].x = 0;
              tileStates[i].y = 0;
              tileStates[i].vx = 0;
              tileStates[i].vy = 0;
            }
          }
        }
      }
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    motionQuery.addEventListener('change', handleMotionChange);

    return () => {
      disposed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, [tileRefs]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[5] pointer-events-none h-full w-full"
    />
  );
}
