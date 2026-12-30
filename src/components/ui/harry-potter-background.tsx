"use client";

import { useEffect, useRef } from "react";

interface Star {
  x: number;
  y: number;
  radius: number;
  phase: number;
  speed: number;
  isFourPoint: boolean;
  baseAlpha: number;
}

interface FloatingCandle {
  x: number;
  baseY: number;
  y: number;
  scale: number;
  bobAmp: number;
  bobSpeed: number;
  bobPhase: number;
  driftX: number;
  flickerPhase: number;
  height: number;
  width: number;
}

interface MagicMote {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
  color: "gold" | "silver";
}

interface WandSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: "gold" | "silver";
}

interface SnitchTrail {
  x: number;
  y: number;
  life: number;
  size: number;
}

function createGlowSprite(size: number, innerRgb: string, outerRgb: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, `rgba(${innerRgb}, 0.85)`);
  grad.addColorStop(0.32, `rgba(${outerRgb}, 0.36)`);
  grad.addColorStop(0.68, `rgba(${outerRgb}, 0.08)`);
  grad.addColorStop(1, `rgba(${outerRgb}, 0)`);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number,
  color = "254, 243, 199"
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = `rgba(${color}, ${alpha})`;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(0, 0, size, 0);
  ctx.quadraticCurveTo(0, 0, 0, size);
  ctx.quadraticCurveTo(0, 0, -size, 0);
  ctx.quadraticCurveTo(0, 0, 0, -size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function HarryPotterBackground() {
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

    const candleGlow = createGlowSprite(64, "254, 240, 138", "245, 158, 11");
    const silverGlow = createGlowSprite(40, "224, 242, 254", "147, 197, 253");

    let stars: Star[] = [];
    let candles: FloatingCandle[] = [];
    let motes: MagicMote[] = [];
    const sparks: WandSpark[] = [];
    const snitchTrail: SnitchTrail[] = [];

    const mouse = {
      x: -9999,
      y: -9999,
      active: false,
      lastSpawn: 0,
    };

    const owl = {
      x: -80,
      y: 0.18,
      speed: 0.55,
      active: false,
      nextFlight: 4000,
    };

    const initScene = (w: number, h: number) => {
      const isMobile = w < 640;
      const starCount = isMobile ? 55 : w < 1024 ? 85 : 115;
      const candleCount = isMobile ? 9 : w < 1024 ? 13 : 17;
      const moteCount = isMobile ? 32 : w < 1024 ? 50 : 68;

      stars = Array.from({ length: starCount }, () => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.85,
        radius: 0.7 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.0012 + Math.random() * 0.0025,
        isFourPoint: Math.random() < 0.18,
        baseAlpha: 0.28 + Math.random() * 0.55,
      }));

      candles = Array.from({ length: candleCount }, (_, idx) => {
        const scale = 0.58 + Math.random() * 0.55;
        // Spread candles across width with natural vertical staggering in upper/mid sky
        const laneX = ((idx + 0.25 + Math.random() * 0.5) / candleCount) * w;
        const baseY = h * (0.08 + Math.random() * 0.62);
        return {
          x: laneX,
          baseY,
          y: baseY,
          scale,
          bobAmp: 5 + Math.random() * 8,
          bobSpeed: 0.0007 + Math.random() * 0.0009,
          bobPhase: Math.random() * Math.PI * 2,
          driftX: (Math.random() - 0.5) * 0.08,
          flickerPhase: Math.random() * Math.PI * 2,
          height: (18 + Math.random() * 14) * scale,
          width: (4.2 + Math.random() * 2) * scale,
        };
      });

      motes = Array.from({ length: moteCount }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        radius: 1 + Math.random() * 1.8,
        speedY: 0.18 + Math.random() * 0.36,
        swayAmp: 0.18 + Math.random() * 0.3,
        swayFreq: 0.001 + Math.random() * 0.0015,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.32 + Math.random() * 0.55,
        color: Math.random() < 0.72 ? "gold" : "silver",
      }));
    };

    const resizeCanvas = () => {
      const prevW = width || window.innerWidth;
      const prevH = height || window.innerHeight;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (stars.length === 0) {
        initScene(width, height);
      } else {
        const sx = width / prevW;
        const sy = height / prevH;
        for (const s of stars) {
          s.x *= sx;
          s.y *= sy;
        }
        for (const c of candles) {
          c.x *= sx;
          c.baseY *= sy;
          c.y *= sy;
        }
        for (const m of motes) {
          m.x *= sx;
          m.y *= sy;
        }
      }
    };

    const drawCandle = (c: FloatingCandle, now: number) => {
      const flicker =
        1 +
        Math.sin(now * 0.013 + c.flickerPhase) * 0.12 +
        Math.sin(now * 0.029 + c.flickerPhase * 1.7) * 0.07;

      const flameY = c.y - c.height / 2 - 4.5 * c.scale;

      // Soft warm enchanted candle halo
      const glowSize = 48 * c.scale * flicker;
      ctx.save();
      ctx.globalAlpha = 0.65 * Math.min(1, c.scale + 0.1);
      ctx.drawImage(
        candleGlow,
        c.x - glowSize / 2,
        flameY - glowSize / 2,
        glowSize,
        glowSize
      );

      // Wax body with subtle soft shading
      const bodyGrad = ctx.createLinearGradient(
        c.x - c.width / 2,
        c.y - c.height / 2,
        c.x + c.width / 2,
        c.y + c.height / 2
      );
      bodyGrad.addColorStop(0, "rgba(255, 251, 235, 0.88)");
      bodyGrad.addColorStop(0.55, "rgba(253, 230, 138, 0.72)");
      bodyGrad.addColorStop(1, "rgba(217, 179, 130, 0.35)");

      ctx.fillStyle = bodyGrad;
      const rx = c.x - c.width / 2;
      const ry = c.y - c.height / 2;
      const radius = Math.max(1, c.width * 0.35);
      ctx.beginPath();
      ctx.roundRect(rx, ry, c.width, c.height, [radius, radius, radius * 0.6, radius * 0.6]);
      ctx.fill();

      // Tiny wick
      ctx.strokeStyle = "rgba(30, 27, 75, 0.75)";
      ctx.lineWidth = Math.max(0.7, 0.9 * c.scale);
      ctx.beginPath();
      ctx.moveTo(c.x, ry);
      ctx.lineTo(c.x, ry - 2.4 * c.scale);
      ctx.stroke();

      // Teardrop flickering flame
      const fH = 6.5 * c.scale * flicker;
      const fW = 2.6 * c.scale;
      const fTipY = ry - 2.4 * c.scale - fH;
      const fBaseY = ry - 1.8 * c.scale;
      const sway = Math.sin(now * 0.009 + c.flickerPhase) * 0.8 * c.scale;

      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.moveTo(c.x, fBaseY);
      ctx.quadraticCurveTo(c.x - fW, (fBaseY + fTipY) * 0.55, c.x + sway, fTipY);
      ctx.quadraticCurveTo(c.x + fW, (fBaseY + fTipY) * 0.55, c.x, fBaseY);
      ctx.fill();

      // Inner bright core
      ctx.fillStyle = "#fef9c3";
      ctx.beginPath();
      ctx.ellipse(
        c.x + sway * 0.25,
        fBaseY - fH * 0.32,
        fW * 0.42,
        fH * 0.35,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.restore();
    };

    const drawGoldenSnitch = (now: number, dt: number) => {
      // Smooth continuous Lissajous enchanted flight across upper/mid sky
      const t = now * 0.00028;
      const sx =
        width * 0.5 +
        Math.sin(t) * (width * 0.38) +
        Math.cos(t * 2.1) * (width * 0.06);
      const sy =
        height * 0.28 +
        Math.sin(t * 1.7 + 0.8) * (height * 0.14) +
        Math.cos(t * 3.1) * 18;

      if (!prefersReducedMotion && Math.random() < 0.72) {
        snitchTrail.push({
          x: sx + (Math.random() - 0.5) * 4,
          y: sy + (Math.random() - 0.5) * 4,
          life: 1,
          size: 1.2 + Math.random() * 1.6,
        });
      }

      // Draw fading sparkle trail
      for (let i = snitchTrail.length - 1; i >= 0; i--) {
        const p = snitchTrail[i];
        p.life -= 0.025 * dt;
        if (p.life <= 0) {
          snitchTrail.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(253, 224, 71, ${p.life * 0.65})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
      }

      // Snitch glow
      const glow = 34;
      ctx.save();
      ctx.globalAlpha = 0.75;
      ctx.drawImage(candleGlow, sx - glow / 2, sy - glow / 2, glow, glow);

      // Fluttering translucent silver-gold wings
      const wingFlap = Math.sin(now * 0.036) * 0.55;
      ctx.strokeStyle = "rgba(254, 249, 195, 0.85)";
      ctx.fillStyle = "rgba(254, 243, 199, 0.28)";
      ctx.lineWidth = 1;

      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(sx + dir * 3.5, sy - 1);
        ctx.rotate(dir * (-0.35 + wingFlap));
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(dir * 9, -8, dir * 15, -3);
        ctx.quadraticCurveTo(dir * 10, 2, 0, 1.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Golden orb body
      const orbGrad = ctx.createRadialGradient(sx - 1.5, sy - 1.5, 0.5, sx, sy, 4.8);
      orbGrad.addColorStop(0, "#fef9c3");
      orbGrad.addColorStop(0.5, "#facc15");
      orbGrad.addColorStop(1, "#b45309");
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(sx, sy, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawOwl = (now: number, dt: number) => {
      if (prefersReducedMotion) return;

      if (!owl.active) {
        owl.nextFlight -= dt * 16.667;
        if (owl.nextFlight <= 0) {
          owl.active = true;
          owl.x = -60;
          owl.y = 0.1 + Math.random() * 0.22;
          owl.speed = 0.75 + Math.random() * 0.45;
        }
        return;
      }

      owl.x += owl.speed * dt;
      const oy = height * owl.y + Math.sin(now * 0.003) * 10;
      const wing = Math.sin(now * 0.011) * 7;

      ctx.save();
      ctx.translate(owl.x, oy);
      ctx.strokeStyle = "rgba(15, 10, 75, 0.55)";
      ctx.fillStyle = "rgba(226, 232, 240, 0.36)";
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";

      // Subtle moonlit Hedwig-like gliding silhouette
      ctx.beginPath();
      ctx.moveTo(-14, wing);
      ctx.quadraticCurveTo(-6, -6 - wing * 0.3, 0, 0);
      ctx.quadraticCurveTo(6, -6 - wing * 0.3, 14, wing);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 1, 3.2, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (owl.x > width + 80) {
        owl.active = false;
        owl.nextFlight = 9000 + Math.random() * 9000;
      }
    };

    const drawFrame = (now: number, dt: number) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Twinkling Hogwarts Great Hall enchanted ceiling stars
      for (const s of stars) {
        const twinkle = prefersReducedMotion
          ? 0.85
          : 0.45 + 0.55 * Math.sin(now * s.speed + s.phase);
        const alpha = s.baseAlpha * twinkle;

        if (s.isFourPoint) {
          drawFourPointStar(ctx, s.x, s.y, s.radius * 3.2, alpha);
        } else {
          ctx.fillStyle = `rgba(238, 242, 255, ${alpha})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Distant owl flight
      drawOwl(now, dt);

      // 3. Drifting golden & Patronus-silver magic motes
      for (const m of motes) {
        if (!prefersReducedMotion) {
          m.y -= m.speedY * dt;
          m.x += Math.sin(now * m.swayFreq + m.phase) * m.swayAmp * dt;
          if (m.y < -12) {
            m.y = height + 12;
            m.x = Math.random() * width;
          }
          if (m.x < -12) m.x = width + 12;
          else if (m.x > width + 12) m.x = -12;
        }

        const pulse = prefersReducedMotion
          ? 1
          : 0.6 + 0.4 * Math.sin(now * 0.0024 + m.phase);
        const alpha = m.alpha * pulse;
        const glowSize = m.radius * 8;

        ctx.save();
        ctx.globalAlpha = alpha * 0.75;
        ctx.drawImage(
          m.color === "gold" ? candleGlow : silverGlow,
          m.x - glowSize / 2,
          m.y - glowSize / 2,
          glowSize,
          glowSize
        );
        ctx.globalAlpha = alpha;
        ctx.fillStyle = m.color === "gold" ? "#fef08a" : "#e0f2fe";
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Floating Great Hall enchanted candles
      for (const c of candles) {
        if (!prefersReducedMotion) {
          c.y = c.baseY + Math.sin(now * c.bobSpeed + c.bobPhase) * c.bobAmp;
          c.x += c.driftX * dt;
          if (c.x < -20) c.x = width + 20;
          else if (c.x > width + 20) c.x = -20;
        }
        drawCandle(c, now);
      }

      // 5. Golden Snitch gliding across the sky
      drawGoldenSnitch(now, dt);

      // 6. Interactive wand spell sparks on desktop pointer movement
      if (!prefersReducedMotion && sparks.length > 0) {
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.life -= dt * 0.028;
          if (sp.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vy -= 0.015 * dt; // subtle magical rise
          sp.vx *= 0.97;

          const alpha = (sp.life / sp.maxLife) * 0.85;
          drawFourPointStar(
            ctx,
            sp.x,
            sp.y,
            sp.size * (0.5 + 0.5 * (sp.life / sp.maxLife)),
            alpha,
            sp.color === "gold" ? "253, 224, 71" : "191, 219, 254"
          );
        }
      }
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
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;

      const now = performance.now();
      if (!prefersReducedMotion && now - mouse.lastSpawn > 32) {
        mouse.lastSpawn = now;
        sparks.push({
          x: e.clientX + (Math.random() - 0.5) * 10,
          y: e.clientY + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8 - 0.2,
          life: 1,
          maxLife: 1,
          size: 3.5 + Math.random() * 4.5,
          color: Math.random() < 0.7 ? "gold" : "silver",
        });
        if (sparks.length > 48) {
          sparks.shift();
        }
      }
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
    }

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resizeCanvas);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (!isCoarsePointer) {
        window.removeEventListener("mousemove", onMouseMove);
      }
    };
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
      {/* Subtle Enchanted Celestial Astrolabe & Deathly Hallows Watermark */}
      <svg
        viewBox="0 0 600 600"
        aria-hidden="true"
        className="hp-celestial-ring absolute -top-24 right-[-12%] sm:right-[4%] w-[420px] h-[420px] sm:w-[560px] sm:h-[560px] opacity-[0.11] text-amber-200"
      >
        <circle cx="300" cy="300" r="245" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="4 6" />
        <circle cx="300" cy="300" r="205" fill="none" stroke="currentColor" strokeWidth="0.6" />
        <circle cx="300" cy="300" r="145" fill="none" stroke="currentColor" strokeWidth="0.7" strokeDasharray="2 8" />
        {/* Deathly Hallows subtle emblem at core */}
        <polygon points="300,228 362,336 238,336" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="300" cy="300" r="36" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <line x1="300" y1="228" x2="300" y2="336" stroke="currentColor" strokeWidth="1.2" />
      </svg>

      {/* Canvas Layer: Floating Candles, Enchanted Stars, Magic Motes, Golden Snitch & Wand Sparks */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full block"
      />

      {/* Distant Hogwarts Castle Silhouette & Warm Lit Windows Along Bottom Horizon */}
      <svg
        viewBox="0 0 1440 240"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        className="absolute bottom-0 left-0 w-full h-[135px] sm:h-[175px] md:h-[210px] opacity-[0.34]"
      >
        <defs>
          <linearGradient id="hogwarts-castle-fill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#120a6a" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#09053d" stopOpacity="0.98" />
          </linearGradient>
        </defs>

        {/* Distant rolling hills / Forbidden Forest treeline */}
        <path
          d="M0 240 L0 198 Q120 172 240 192 Q360 165 480 188 Q640 156 800 184 Q960 164 1120 188 Q1280 170 1440 195 L1440 240 Z"
          fill="url(#hogwarts-castle-fill)"
        />

        {/* Hogwarts Castle Silhouette (Centered-Right Architectural Profile) */}
        <path
          d="M470 240 L470 176 L484 176 L484 138 L492 108 L500 138 L500 166 L526 166 L526 146 L544 146 L544 128 L552 94 L560 128 L560 154 L596 154 L596 118 L606 72 L616 118 L616 148 L645 148 L645 162 L678 162 L678 122 L692 60 L706 122 L706 150 L735 150 L735 104 L746 38 L757 104 L757 148 L788 148 L788 134 L816 134 L816 98 L826 52 L836 98 L836 156 L872 156 L872 132 L884 102 L896 132 L896 172 L928 172 L928 152 L944 152 L944 182 L978 182 L978 240 Z"
          fill="url(#hogwarts-castle-fill)"
        />

        {/* Subtle Great Hall & Tower Warm Golden Windows */}
        <g fill="#fde047" opacity="0.72">
          <rect x="604" y="132" width="3" height="6" rx="1" />
          <rect x="690" y="128" width="3" height="7" rx="1" />
          <rect x="744" y="96" width="3.5" height="8" rx="1" />
          <rect x="744" y="114" width="3.5" height="7" rx="1" />
          <rect x="782" y="162" width="3" height="9" rx="1" />
          <rect x="791" y="162" width="3" height="9" rx="1" />
          <rect x="800" y="162" width="3" height="9" rx="1" />
          <rect x="824" y="110" width="3" height="6" rx="1" />
          <rect x="882" y="144" width="3" height="5" rx="1" />
          <rect x="550" y="138" width="2.5" height="5" rx="1" />
        </g>
      </svg>
    </div>
  );
}
