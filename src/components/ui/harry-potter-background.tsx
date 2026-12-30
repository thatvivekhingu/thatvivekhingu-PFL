"use client";

import { useEffect, useRef } from "react";

interface StarSpeck {
  nx: number;
  ny: number;
  radius: number;
  alpha: number;
  phase: number;
  twinkleSpeed: number;
  tint: string;
}

interface MagicParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  isGold: boolean;
}

interface RoamingObjectState {
  nx: number; // initial normalized x (0..1)
  ny: number; // initial normalized y (0..1)
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  sizePx: number;
}

const ROAM_PRESETS: Array<{
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  swayAmp: number;
  swayFreq: number;
  sizePx: number;
}> = [
  // 1. Hogwarts Letter
  { nx: 0.08, ny: 0.12, vx: 0.42, vy: 0.16, rot: -10, vRot: 0.06, swayAmp: 0.22, swayFreq: 0.0012, sizePx: 74 },
  // 2. Golden Snitch
  { nx: 0.82, ny: 0.15, vx: -0.58, vy: 0.22, rot: 8, vRot: -0.05, swayAmp: 0.35, swayFreq: 0.0021, sizePx: 96 },
  // 3. Round Glasses & Lightning Bolt
  { nx: 0.18, ny: 0.32, vx: 0.34, vy: -0.18, rot: -6, vRot: 0.04, swayAmp: 0.18, swayFreq: 0.0011, sizePx: 78 },
  // 4. Sorting Hat
  { nx: 0.86, ny: 0.38, vx: -0.36, vy: 0.19, rot: 9, vRot: -0.045, swayAmp: 0.2, swayFreq: 0.001, sizePx: 84 },
  // 5. Bubbling Cauldron
  { nx: 0.07, ny: 0.58, vx: 0.3, vy: -0.14, rot: -5, vRot: 0.035, swayAmp: 0.16, swayFreq: 0.0013, sizePx: 78 },
  // 6. Gryffindor Scarf
  { nx: 0.84, ny: 0.64, vx: -0.38, vy: -0.2, rot: 11, vRot: -0.05, swayAmp: 0.22, swayFreq: 0.0012, sizePx: 80 },
  // 7. Felix Felicis Vial
  { nx: 0.28, ny: 0.48, vx: 0.44, vy: 0.24, rot: -12, vRot: 0.07, swayAmp: 0.25, swayFreq: 0.0015, sizePx: 46 },
  // 8. Glowing Magic Wand
  { nx: 0.22, ny: 0.76, vx: 0.46, vy: -0.25, rot: 16, vRot: 0.08, swayAmp: 0.24, swayFreq: 0.0016, sizePx: 48 },
  // 9. Purple Potion Bottle
  { nx: 0.72, ny: 0.76, vx: -0.4, vy: -0.22, rot: -9, vRot: -0.06, swayAmp: 0.2, swayFreq: 0.0014, sizePx: 50 },
];

/**
 * Nocturnal starry-dust sky + Hogwarts horizon silhouette + Chibi flying Harry Potter
 * + all Harry Potter objects roaming smoothly across the screen.
 */
export function HarryPotterBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const objectRefs = useRef<Array<SVGSVGElement | null>>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let animationId = 0;
    let lastTime = performance.now();

    // Load user's transparent Chibi Harry Potter flying PNG
    const harryImg = new Image();
    let harryLoaded = false;
    harryImg.onload = () => {
      harryLoaded = true;
    };
    harryImg.src = "/images/chibi-harry-flying.png";

    const count = width < 768 ? 115 : 210;
    const tints = ["255, 255, 255", "226, 232, 240", "199, 210, 254"];

    const stars: StarSpeck[] = Array.from({ length: count }, () => ({
      nx: Math.random(),
      ny: Math.random() * 0.88,
      radius: 0.45 + Math.random() * 0.85,
      alpha: 0.14 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.0014 + Math.random() * 0.0024,
      tint: tints[Math.floor(Math.random() * tints.length)],
    }));

    const magicDust: MagicParticle[] = [];

    // Chibi Harry flight state (starts clearly visible in upper-left sky)
    const flyer = {
      x: width * 0.16,
      baseYRatio: 0.23,
      dir: 1 as 1 | -1,
      speed: width < 640 ? 1.25 : 1.75,
      pauseMs: 0,
      phase: 0.3,
    };

    // Roaming state for all 9 cute HP objects
    const roamers: RoamingObjectState[] = ROAM_PRESETS.map((preset, idx) => ({
      nx: preset.nx,
      ny: preset.ny,
      x: preset.nx * width,
      y: preset.ny * height,
      vx: preset.vx * (width < 640 ? 0.72 : 1),
      vy: preset.vy * (width < 640 ? 0.72 : 1),
      rot: preset.rot,
      vRot: preset.vRot,
      swayAmp: preset.swayAmp,
      swayFreq: preset.swayFreq,
      phase: idx * 1.1,
      sizePx: preset.sizePx,
    }));

    const resizeCanvas = () => {
      const prevW = width || window.innerWidth;
      const prevH = height || window.innerHeight;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      flyer.speed = width < 640 ? 1.25 : 1.75;

      const sx = width / prevW;
      const sy = height / prevH;
      for (const r of roamers) {
        r.x *= sx;
        r.y *= sy;
      }
    };

    const updateRoamers = (now: number, dt: number) => {
      const maxY = Math.max(200, height * 0.85);
      for (let i = 0; i < roamers.length; i++) {
        const r = roamers[i];
        const el = objectRefs.current[i];
        if (!el) continue;

        if (!prefersReducedMotion) {
          const swayX = Math.sin(now * r.swayFreq + r.phase) * r.swayAmp;
          const swayY = Math.cos(now * r.swayFreq * 1.15 + r.phase) * r.swayAmp;

          r.x += (r.vx + swayX) * dt;
          r.y += (r.vy + swayY) * dt;
          r.rot += r.vRot * dt;

          // Smooth gentle bounce inside viewport boundaries so objects roam back and forth
          const pad = 20;
          const maxX = Math.max(pad + 40, width - r.sizePx - pad);
          const minY = 56;
          const boundY = Math.max(minY + 40, maxY - r.sizePx);

          if (r.x < pad) {
            r.x = pad;
            r.vx = Math.abs(r.vx);
          } else if (r.x > maxX) {
            r.x = maxX;
            r.vx = -Math.abs(r.vx);
          }

          if (r.y < minY) {
            r.y = minY;
            r.vy = Math.abs(r.vy);
          } else if (r.y > boundY) {
            r.y = boundY;
            r.vy = -Math.abs(r.vy);
          }
        }

        el.style.transform = `translate3d(${r.x.toFixed(1)}px, ${r.y.toFixed(
          1
        )}px, 0) rotate(${r.rot.toFixed(1)}deg)`;
      }
    };

    const drawChibiHarry = (
      x: number,
      y: number,
      drawW: number,
      drawH: number,
      dir: 1 | -1,
      tilt: number
    ) => {
      if (!harryLoaded) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      ctx.rotate(tilt);
      ctx.globalAlpha = 0.88;
      ctx.shadowColor = "rgba(253, 224, 71, 0.28)";
      ctx.shadowBlur = 14;
      ctx.drawImage(harryImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    };

    const drawFrame = (now: number, dt: number) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Twinkling starry-dust sky
      for (const s of stars) {
        const x = s.nx * width;
        const y = s.ny * height;
        const horizonFade = Math.max(0, 1 - s.ny / 0.9);
        const twinkle = prefersReducedMotion
          ? 1
          : 0.55 + 0.45 * Math.sin(now * s.twinkleSpeed + s.phase);
        const alpha = s.alpha * (0.35 + 0.65 * horizonFade) * twinkle;

        ctx.fillStyle = `rgba(${s.tint}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Move all 9 Harry Potter objects roaming across screen
      updateRoamers(now, dt);

      // 3. Broomstick magic stardust trail
      if (!prefersReducedMotion) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = magicDust.length - 1; i >= 0; i--) {
          const p = magicDust[i];
          p.life -= 0.017 * dt;
          if (p.life <= 0) {
            magicDust.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          const alpha = p.life * 0.78;
          ctx.fillStyle = p.isGold
            ? `rgba(253, 224, 71, ${alpha})`
            : `rgba(191, 219, 254, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * p.life), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Chibi Harry Potter flying on broomstick
      const drawW = width < 640 ? 86 : width < 1024 ? 108 : 124;
      const drawH = drawW * (333 / 417);

      if (prefersReducedMotion) {
        drawChibiHarry(width * 0.66, height * 0.25, drawW, drawH, 1, -0.05);
        return;
      }

      if (flyer.pauseMs > 0) {
        flyer.pauseMs -= dt * 16.667;
        return;
      }

      flyer.x += flyer.dir * flyer.speed * dt;
      const progress = flyer.x / Math.max(1, width);
      const swoopY =
        Math.sin(progress * Math.PI * 1.6 + flyer.phase) * (height * 0.08) +
        Math.cos(now * 0.0024) * 9;
      const currentY = height * flyer.baseYRatio + swoopY;

      const dyDerivative =
        Math.cos(progress * Math.PI * 1.6 + flyer.phase) * 0.13;
      const tiltAngle = Math.max(-0.18, Math.min(0.18, dyDerivative - 0.04));

      drawChibiHarry(flyer.x, currentY, drawW, drawH, flyer.dir, tiltAngle);

      // Emit golden/silver magic sparkles from broom tail
      const tailX = flyer.x - flyer.dir * (drawW * 0.42);
      const tailY = currentY + drawH * 0.26;
      if (Math.random() < 0.85) {
        magicDust.push({
          x: tailX + (Math.random() - 0.5) * 8,
          y: tailY + (Math.random() - 0.5) * 8,
          vx: -flyer.dir * (0.3 + Math.random() * 0.5),
          vy: (Math.random() - 0.5) * 0.4,
          life: 1,
          size: 1.4 + Math.random() * 2.1,
          isGold: Math.random() < 0.72,
        });
      }
      if (magicDust.length > 90) {
        magicDust.splice(0, magicDust.length - 90);
      }

      if (flyer.dir === 1 && flyer.x > width + drawW) {
        flyer.dir = -1;
        flyer.x = width + drawW * 0.85;
        flyer.baseYRatio = 0.16 + Math.random() * 0.28;
        flyer.phase = Math.random() * Math.PI;
        flyer.pauseMs = 1100;
      } else if (flyer.dir === -1 && flyer.x < -drawW) {
        flyer.dir = 1;
        flyer.x = -drawW * 0.85;
        flyer.baseYRatio = 0.18 + Math.random() * 0.28;
        flyer.phase = Math.random() * Math.PI;
        flyer.pauseMs = 1100;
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

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resizeCanvas);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
      {/* Starry-dust sky + Chibi Harry Potter flying on broomstick */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full block"
      />

      {/* Roaming Cute Illustrated Harry Potter Objects Layer */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none select-none [&_svg]:drop-shadow-[0_6px_14px_rgba(0,0,0,0.42)]"
      >
        {/* 1. Hogwarts Acceptance Letter with Red Wax Seal */}
        <svg
          ref={(el) => {
            objectRefs.current[0] = el;
          }}
          viewBox="0 0 96 68"
          className="absolute top-0 left-0 w-14 sm:w-20 opacity-[0.44] will-change-transform"
        >
          <rect x="4" y="6" width="88" height="56" rx="5" fill="#fef3c7" stroke="#5c4033" strokeWidth="2.5" />
          <path d="M5 8 L48 39 L91 8" fill="none" stroke="#5c4033" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M5 60 L36 33 M91 60 L60 33" fill="none" stroke="#5c4033" strokeWidth="2" opacity="0.65" />
          <circle cx="48" cy="39" r="7.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
          <circle cx="46" cy="37" r="2" fill="#fca5a5" opacity="0.65" />
        </svg>

        {/* 2. Golden Snitch with Fluttering Wings */}
        <svg
          ref={(el) => {
            objectRefs.current[1] = el;
          }}
          viewBox="0 0 120 56"
          className="absolute top-0 left-0 w-20 sm:w-28 opacity-[0.48] will-change-transform"
        >
          <path className="hp-wing-left" d="M46 28 Q26 8 6 12 Q16 24 30 28 Q18 32 10 36 Q28 38 46 31 Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
          <path className="hp-wing-right" d="M74 28 Q94 8 114 12 Q104 24 90 28 Q102 32 110 36 Q92 38 74 31 Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
          <circle cx="60" cy="30" r="13" fill="#fbbf24" stroke="#78350f" strokeWidth="2" />
          <path d="M51 22 Q60 30 69 22 M51 38 Q60 30 69 38 M60 17 L60 43" fill="none" stroke="#92400e" strokeWidth="1.4" />
          <circle cx="56" cy="25" r="2.5" fill="#fef9c3" opacity="0.85" />
        </svg>

        {/* 3. Round Glasses & Lightning Scar */}
        <svg
          ref={(el) => {
            objectRefs.current[2] = el;
          }}
          viewBox="0 0 110 64"
          className="hidden sm:block absolute top-0 left-0 w-20 opacity-[0.42] will-change-transform"
        >
          <polygon points="44,4 35,19 42,19 36,31 50,15 43,15" fill="#facc15" />
          <circle cx="30" cy="42" r="15" fill="rgba(224,242,254,0.22)" stroke="#1e293b" strokeWidth="3.5" />
          <circle cx="80" cy="42" r="15" fill="rgba(224,242,254,0.22)" stroke="#1e293b" strokeWidth="3.5" />
          <circle cx="30" cy="42" r="15" fill="none" stroke="#e2e8f0" strokeWidth="1.2" opacity="0.7" />
          <circle cx="80" cy="42" r="15" fill="none" stroke="#e2e8f0" strokeWidth="1.2" opacity="0.7" />
          <path d="M45 40 Q55 34 65 40" fill="none" stroke="#e2e8f0" strokeWidth="2.4" />
        </svg>

        {/* 4. Sorting Hat */}
        <svg
          ref={(el) => {
            objectRefs.current[3] = el;
          }}
          viewBox="0 0 110 92"
          className="absolute top-0 left-0 w-16 sm:w-24 opacity-[0.44] will-change-transform"
        >
          <path
            d="M10 74 Q55 86 100 74 Q82 62 72 56 L66 32 Q62 12 76 14 Q56 4 46 18 L34 55 Q22 63 10 74 Z"
            fill="#6b4423"
            stroke="#3e2723"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M40 42 Q54 47 68 41" fill="none" stroke="#3e2723" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M36 56 Q55 62 74 55" fill="none" stroke="#2d1a14" strokeWidth="3" strokeLinecap="round" />
          <path d="M44 29 L52 34 M62 29 L56 34" fill="none" stroke="#3e2723" strokeWidth="2" strokeLinecap="round" />
        </svg>

        {/* 5. Bubbling Potion Cauldron */}
        <svg
          ref={(el) => {
            objectRefs.current[4] = el;
          }}
          viewBox="0 0 96 96"
          className="absolute top-0 left-0 w-16 sm:w-22 opacity-[0.44] will-change-transform"
        >
          <circle className="hp-bubble-1" cx="40" cy="18" r="3.5" fill="#86efac" />
          <circle className="hp-bubble-2" cx="56" cy="16" r="2.7" fill="#bef264" />
          <circle className="hp-bubble-3" cx="49" cy="22" r="2.2" fill="#bbf7d0" />
          <path d="M28 76 L23 88 M68 76 L73 88" stroke="#1e1b2e" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M20 40 C16 66, 26 82, 48 82 C70 82, 80 66, 76 40 Z" fill="#27243a" stroke="#0f0e1a" strokeWidth="2.5" />
          <ellipse cx="48" cy="38" rx="30" ry="7" fill="#3f3a59" stroke="#0f0e1a" strokeWidth="2.5" />
          <ellipse cx="48" cy="38" rx="23" ry="4.5" fill="#4ade80" />
        </svg>

        {/* 6. Gryffindor Striped Scarf */}
        <svg
          ref={(el) => {
            objectRefs.current[5] = el;
          }}
          viewBox="0 0 100 100"
          className="absolute top-0 left-0 w-16 sm:w-22 opacity-[0.44] will-change-transform"
        >
          <path d="M50 38 L78 82 L54 88 L30 42 Z" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2" />
          <path d="M40 54 L62 50 M46 66 L68 62 M52 77 L74 73" stroke="#fbbf24" strokeWidth="4.5" />
          <path d="M56 88 L59 95 M63 86 L66 93 M70 84 L73 91 M76 82 L79 89" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="20" y="18" width="56" height="26" rx="9" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2.2" />
          <rect x="31" y="19" width="8" height="24" fill="#fbbf24" />
          <rect x="52" y="19" width="8" height="24" fill="#fbbf24" />
        </svg>

        {/* 7. Felix Felicis / Liquid Luck Vial */}
        <svg
          ref={(el) => {
            objectRefs.current[6] = el;
          }}
          viewBox="0 0 60 96"
          className="hidden md:block absolute top-0 left-0 w-11 opacity-[0.44] will-change-transform"
        >
          <rect x="22" y="6" width="16" height="10" rx="2" fill="#a16207" stroke="#451a03" strokeWidth="2" />
          <rect x="20" y="15" width="20" height="7" rx="3" fill="#e0f2fe" stroke="#64748b" strokeWidth="1.5" />
          <path d="M23 22 L12 42 Q10 52 14 66 L26 86 Q30 90 34 86 L46 66 Q50 52 48 42 L37 22 Z" fill="rgba(224,242,254,0.35)" stroke="#cbd5e1" strokeWidth="2" />
          <path d="M16 48 Q30 43 44 48 L44 64 L30 85 L16 64 Z" fill="#fde047" opacity="0.88" />
          <rect x="17" y="55" width="26" height="9" rx="2" fill="#fef3c7" stroke="#92400e" strokeWidth="1" />
        </svg>

        {/* 8. Glowing Magic Wand */}
        <svg
          ref={(el) => {
            objectRefs.current[7] = el;
          }}
          viewBox="0 0 60 110"
          className="hidden sm:block absolute top-0 left-0 w-11 opacity-[0.46] will-change-transform"
        >
          <g className="hp-spell-pulse">
            <circle cx="30" cy="24" r="14" fill="rgba(103, 232, 249, 0.25)" />
            <circle cx="30" cy="24" r="7" fill="#67e8f9" opacity="0.85" />
            <circle cx="20" cy="14" r="2" fill="#fef08a" />
            <circle cx="42" cy="18" r="1.8" fill="#a5f3fc" />
          </g>
          <path d="M28 28 L32 28 L33 100 L27 100 Z" fill="#78350f" stroke="#451a03" strokeWidth="1.5" />
        </svg>

        {/* 9. Cute Potion Bottle - Purple/Love Vial */}
        <svg
          ref={(el) => {
            objectRefs.current[8] = el;
          }}
          viewBox="0 0 68 88"
          className="hidden md:block absolute top-0 left-0 w-12 opacity-[0.42] will-change-transform"
        >
          <rect x="26" y="8" width="16" height="10" rx="2" fill="#a16207" stroke="#451a03" strokeWidth="2" />
          <rect x="22" y="18" width="24" height="6" rx="2.5" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
          <rect x="12" y="28" width="44" height="50" rx="14" fill="rgba(226,232,240,0.28)" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="15" y="42" width="38" height="33" rx="11" fill="#a855f7" opacity="0.85" />
          <rect x="19" y="51" width="30" height="10" rx="2" fill="#fef3c7" stroke="#78350f" strokeWidth="1" />
          <circle cx="24" cy="48" r="2" fill="#f3e8ff" opacity="0.8" />
          <circle cx="42" cy="68" r="2.2" fill="#f3e8ff" opacity="0.7" />
        </svg>
      </div>

      {/* Clean dark horizon silhouette (rolling hills + Hogwarts towers, matching harrypotter.com bands) */}
      <svg
        viewBox="0 0 1440 220"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        className="absolute bottom-0 left-0 w-full h-[130px] sm:h-[165px] md:h-[200px]"
      >
        <defs>
          <linearGradient id="hp-horizon-silhouette" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0e0c18" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#080910" stopOpacity="1" />
          </linearGradient>
        </defs>

        <path
          d="M0 220 L0 176 Q140 150 280 172 Q420 148 560 168 Q700 144 860 166 Q1020 146 1180 170 Q1310 152 1440 174 L1440 220 Z"
          fill="url(#hp-horizon-silhouette)"
        />

        <path
          d="M780 220 L780 162 L794 162 L794 128 L802 98 L810 128 L810 154 L836 154 L836 134 L854 134 L854 114 L862 82 L870 114 L870 142 L904 142 L904 106 L914 62 L924 106 L924 138 L954 138 L954 150 L986 150 L986 110 L998 52 L1010 110 L1010 138 L1038 138 L1038 92 L1049 28 L1060 92 L1060 136 L1090 136 L1090 122 L1118 122 L1118 86 L1128 42 L1138 86 L1138 144 L1172 144 L1172 120 L1184 92 L1196 120 L1196 160 L1228 160 L1228 140 L1244 140 L1244 168 L1276 168 L1276 220 Z"
          fill="url(#hp-horizon-silhouette)"
        />
      </svg>
    </div>
  );
}
