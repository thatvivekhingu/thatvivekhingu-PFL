"use client";

import { useEffect, useRef } from "react";

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  layer: 0 | 1 | 2;
  speedY: number;
  baseSpeedX: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  opacity: number;
  rotation: number;
  rotationSpeed: number;
  isCrystal: boolean;
  tint: "white" | "ice";
  vx: number;
  vy: number;
}

function createGlowSprite(size: number, rgb: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const sCtx = sprite.getContext("2d");
  if (!sCtx) return sprite;

  const half = size / 2;
  const grad = sCtx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, `rgba(${rgb}, 1)`);
  grad.addColorStop(0.35, `rgba(${rgb}, 0.72)`);
  grad.addColorStop(0.7, `rgba(${rgb}, 0.18)`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);

  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, size, size);
  return sprite;
}

function drawCrystalFlake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  opacity: number,
  tint: "white" | "ice"
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle =
    tint === "ice"
      ? `rgba(186, 230, 253, ${opacity})`
      : `rgba(248, 250, 252, ${opacity})`;
  ctx.lineWidth = Math.max(0.8, radius * 0.2);
  ctx.lineCap = "round";

  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI) / 3;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.beginPath();
    ctx.moveTo(-cos * radius, -sin * radius);
    ctx.lineTo(cos * radius, sin * radius);
    ctx.stroke();
  }

  // Subtle core sparkle
  ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, opacity + 0.15)})`;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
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

    const whiteSprite = createGlowSprite(32, "248, 250, 252");
    const iceSprite = createGlowSprite(32, "186, 230, 253");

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
      return 150;
    };

    const createFlake = (
      w: number,
      h: number,
      randomY = true
    ): Snowflake => {
      const roll = Math.random();
      const layer: 0 | 1 | 2 = roll < 0.48 ? 0 : roll < 0.84 ? 1 : 2;

      const radius =
        layer === 0
          ? 0.8 + Math.random() * 0.8
          : layer === 1
          ? 1.7 + Math.random() * 1.3
          : 3.1 + Math.random() * 1.9;

      const speedY =
        layer === 0
          ? 0.28 + Math.random() * 0.28
          : layer === 1
          ? 0.62 + Math.random() * 0.5
          : 1.15 + Math.random() * 0.72;

      const opacity =
        layer === 0
          ? 0.26 + Math.random() * 0.24
          : layer === 1
          ? 0.44 + Math.random() * 0.3
          : 0.58 + Math.random() * 0.3;

      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -12 - Math.random() * 30,
        radius,
        layer,
        speedY,
        baseSpeedX: (Math.random() - 0.38) * 0.22,
        swayAmp:
          layer === 0
            ? 0.12 + Math.random() * 0.18
            : layer === 1
            ? 0.25 + Math.random() * 0.32
            : 0.4 + Math.random() * 0.45,
        swayFreq: 0.0008 + Math.random() * 0.0014,
        swayPhase: Math.random() * Math.PI * 2,
        opacity,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.018,
        isCrystal: layer === 2 && Math.random() < 0.38,
        tint: Math.random() < 0.32 ? "ice" : "white",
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

      // Gentle ambient winter breeze shifting over time
      const globalWind = Math.sin(now * 0.00028) * 0.24 + 0.08;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (!prefersReducedMotion) {
          // Subtle air current from desktop pointer movement
          if (!isCoarsePointer && mouse.active) {
            const dx = f.x - mouse.x;
            const dy = f.y - mouse.y;
            const distSq = dx * dx + dy * dy;
            const maxR = 135;
            if (distSq < maxR * maxR && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const strength = (1 - dist / maxR) * (0.35 + f.layer * 0.22);
              f.vx += (dx / dist) * strength * 0.28 + mouse.vx * strength * 0.04;
              f.vy += (dy / dist) * strength * 0.16 + mouse.vy * strength * 0.02;
            }
          }

          f.vx *= 0.94;
          f.vy *= 0.94;

          const sway =
            Math.sin(now * f.swayFreq + f.swayPhase) * f.swayAmp;

          f.x += (f.baseSpeedX + globalWind * (0.6 + f.layer * 0.35) + sway + f.vx) * dt;
          f.y += (f.speedY + f.vy) * dt;
          f.rotation += f.rotationSpeed * dt;

          // Wrap horizontally
          if (f.x > width + 16) f.x = -16;
          else if (f.x < -16) f.x = width + 16;

          // Respawn at top when passing bottom
          if (f.y > height + 18) {
            f.y = -12 - Math.random() * 18;
            f.x = Math.random() * width;
            f.vx = 0;
            f.vy = 0;
          }
        }

        if (f.isCrystal) {
          drawCrystalFlake(
            ctx,
            f.x,
            f.y,
            f.radius * 1.15,
            f.rotation,
            f.opacity,
            f.tint
          );
        } else {
          const sprite = f.tint === "ice" ? iceSprite : whiteSprite;
          const drawSize = f.radius * (f.layer === 2 ? 3.2 : 2.6);
          ctx.globalAlpha = f.opacity;
          ctx.drawImage(
            sprite,
            f.x - drawSize / 2,
            f.y - drawSize / 2,
            drawSize,
            drawSize
          );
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
        mouse.vx = e.clientX - mouse.x;
        mouse.vy = e.clientY - mouse.y;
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
