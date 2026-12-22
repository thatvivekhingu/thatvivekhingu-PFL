"use client";

import { useEffect, useRef } from "react";

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  layer: 0 | 1 | 2;
  speedY: number;
  driftOffset: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  baseOpacity: number;
  vx: number;
  vy: number;
}

/**
 * Creates a soft matte snow particle sprite (no hard glowing halo)
 * for natural mid-ground snowflakes.
 */
function createSoftSnowSprite(size: number): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "rgba(236, 242, 248, 0.95)");
  grad.addColorStop(0.42, "rgba(226, 234, 244, 0.65)");
  grad.addColorStop(0.75, "rgba(210, 222, 235, 0.16)");
  grad.addColorStop(1, "rgba(210, 222, 235, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

/**
 * Creates an out-of-focus camera bokeh snow puff for foreground flakes
 * close to the lens.
 */
function createBokehSprite(size: number): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "rgba(232, 240, 248, 0.65)");
  grad.addColorStop(0.35, "rgba(224, 234, 245, 0.45)");
  grad.addColorStop(0.7, "rgba(208, 220, 234, 0.14)");
  grad.addColorStop(1, "rgba(208, 220, 234, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

export function WinterSnowBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let animationId = 0;
    let lastTime = performance.now();

    const midSprite = createSoftSnowSprite(24);
    const bokehSprite = createBokehSprite(48);

    const mouse = {
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      active: false,
    };

    const getFlakeCount = (w: number) => {
      if (w < 640) return 68;
      if (w < 1024) return 105;
      return 145;
    };

    const createFlake = (
      w: number,
      h: number,
      randomY = true
    ): Snowflake => {
      const roll = Math.random();
      // 45% far dust, 40% mid snowflakes, 15% near-lens soft bokeh
      const layer: 0 | 1 | 2 = roll < 0.45 ? 0 : roll < 0.85 ? 1 : 2;

      const radius =
        layer === 0
          ? 0.55 + Math.random() * 0.65
          : layer === 1
          ? 1.4 + Math.random() * 1.35
          : 5.2 + Math.random() * 4.8;

      const speedY =
        layer === 0
          ? 0.22 + Math.random() * 0.24
          : layer === 1
          ? 0.54 + Math.random() * 0.46
          : 1.15 + Math.random() * 0.7;

      const baseOpacity =
        layer === 0
          ? 0.16 + Math.random() * 0.18
          : layer === 1
          ? 0.3 + Math.random() * 0.26
          : 0.08 + Math.random() * 0.11;

      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -18 - Math.random() * 32,
        radius,
        layer,
        speedY,
        driftOffset: (Math.random() - 0.5) * 0.16,
        swayAmp:
          layer === 0
            ? 0.08 + Math.random() * 0.12
            : layer === 1
            ? 0.18 + Math.random() * 0.24
            : 0.3 + Math.random() * 0.35,
        swayFreq: 0.00055 + Math.random() * 0.00095,
        swayPhase: Math.random() * Math.PI * 2,
        baseOpacity,
        vx: 0,
        vy: 0,
      };
    };

    let flakes: Snowflake[] = [];

    const resizeCanvas = () => {
      const prevW = width || window.innerWidth;
      const prevH = height || window.innerHeight;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (flakes.length === 0) {
        const count = getFlakeCount(width);
        flakes = Array.from({ length: count }, () =>
          createFlake(width, height, true)
        );
      } else {
        const scaleX = width / prevW;
        const scaleY = height / prevH;
        for (let i = 0; i < flakes.length; i++) {
          flakes[i].x *= scaleX;
          flakes[i].y *= scaleY;
        }
        const targetCount = getFlakeCount(width);
        if (flakes.length < targetCount) {
          const diff = targetCount - flakes.length;
          for (let i = 0; i < diff; i++) {
            flakes.push(createFlake(width, height, true));
          }
        } else if (flakes.length > targetCount) {
          flakes.length = targetCount;
        }
      }
    };

    const drawFrame = (now: number, dt: number) => {
      ctx.clearRect(0, 0, width, height);

      // Non-repeating organic winter wind gusts (two incommensurate waves)
      const windGust =
        Math.sin(now * 0.00017) * 0.26 +
        Math.sin(now * 0.00043 + 1.4) * 0.14 +
        0.1;

      // Soft moonlight source position (upper-left / center-left sky)
      const lightX = width * 0.34;
      const lightY = height * 0.06;
      const lightRange = Math.max(width, height) * 0.68;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const depthScale = 0.48 + f.layer * 0.42;

        // Spatial air turbulence + gentle flutter
        const turbulence =
          Math.sin(now * f.swayFreq + f.y * 0.0075 + f.swayPhase) * f.swayAmp;

        const stepX = f.driftOffset + windGust * depthScale + turbulence + f.vx;
        const stepY = f.speedY + f.vy;

        if (!prefersReducedMotion) {
          // Gentle pointer air wake on desktop
          if (!isCoarsePointer && mouse.active) {
            const dx = f.x - mouse.x;
            const dy = f.y - mouse.y;
            const distSq = dx * dx + dy * dy;
            const maxR = 125;
            if (distSq < maxR * maxR && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const falloff = 1 - dist / maxR;
              const influence = falloff * (0.14 + f.layer * 0.12);
              f.vx += (dx / dist) * influence * 0.14 + mouse.vx * influence * 0.025;
              f.vy += (dy / dist) * influence * 0.08 + mouse.vy * influence * 0.015;
            }
          }

          f.vx *= 0.94;
          f.vy *= 0.94;

          f.x += stepX * dt;
          f.y += stepY * dt;

          // Wrap horizontally smoothly
          if (f.x > width + 24) f.x = -24;
          else if (f.x < -24) f.x = width + 24;

          // Respawn above top edge
          if (f.y > height + 24) {
            f.y = -16 - Math.random() * 24;
            f.x = Math.random() * width;
            f.vx = 0;
            f.vy = 0;
          }
        }

        // Subtle atmospheric moonlight illumination: flakes in the upper moonlit cone
        // catch slightly more pale light than flakes in lower ambient shadow.
        const ldx = f.x - lightX;
        const ldy = f.y - lightY;
        const lightDist = Math.sqrt(ldx * ldx + ldy * ldy);
        const lightFactor = Math.max(0, 1 - lightDist / lightRange);
        const litOpacity = Math.min(
          0.78,
          f.baseOpacity + lightFactor * (f.layer === 2 ? 0.06 : 0.16)
        );

        if (f.layer === 0) {
          // Crisp tiny distant snow dust
          ctx.globalAlpha = litOpacity;
          ctx.fillStyle = "#d5e0ec";
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (f.layer === 1) {
          // Mid-ground matte snowflake with subtle wind-direction stretch
          const size = f.radius * 2.5;
          const speed = Math.sqrt(stepX * stepX + stepY * stepY);
          const stretchY = Math.min(1.38, 1 + speed * 0.12);
          const angle = Math.atan2(stepY, stepX) - Math.PI / 2;

          ctx.save();
          ctx.globalAlpha = litOpacity;
          ctx.translate(f.x, f.y);
          ctx.rotate(angle);
          ctx.scale(0.95, stretchY);
          ctx.drawImage(midSprite, -size / 2, -size / 2, size, size);
          ctx.restore();
        } else {
          // Foreground out-of-focus DSLR bokeh puff with gentle motion elongation
          const size = f.radius * 2.6;
          const speed = Math.sqrt(stepX * stepX + stepY * stepY);
          const stretchY = Math.min(1.45, 1 + speed * 0.14);
          const angle = Math.atan2(stepY, stepX) - Math.PI / 2;

          ctx.save();
          ctx.globalAlpha = litOpacity;
          ctx.translate(f.x, f.y);
          ctx.rotate(angle);
          ctx.scale(0.96, stretchY);
          ctx.drawImage(bokehSprite, -size / 2, -size / 2, size, size);
          ctx.restore();
        }
      }

      ctx.globalAlpha = 1;
      mouse.vx *= 0.85;
      mouse.vy *= 0.85;
    };

    const tick = (now: number) => {
      if (document.hidden) {
        animationId = 0;
        return;
      }
      const rawDt = (now - lastTime) / 16.667;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.2), 3);

      drawFrame(now, dt);
      animationId = requestAnimationFrame(tick);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (mouse.active) {
        mouse.vx = Math.max(-18, Math.min(18, e.clientX - mouse.x));
        mouse.vy = Math.max(-18, Math.min(18, e.clientY - mouse.y));
      }
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };

    const onMouseLeave = () => {
      mouse.active = false;
    };

    const onVisibilityChange = () => {
      if (!document.hidden && !prefersReducedMotion && !animationId) {
        lastTime = performance.now();
        animationId = requestAnimationFrame(tick);
      }
    };

    resizeCanvas();

    if (prefersReducedMotion) {
      drawFrame(performance.now(), 0);
    } else {
      lastTime = performance.now();
      animationId = requestAnimationFrame(tick);
    }

    window.addEventListener("resize", resizeCanvas, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    if (!isCoarsePointer) {
      window.addEventListener("mousemove", onMouseMove, { passive: true });
      document.addEventListener("mouseleave", onMouseLeave);
    }

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resizeCanvas);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (!isCoarsePointer) {
        window.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseleave", onMouseLeave);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full block pointer-events-none select-none"
    />
  );
}
