"use client";

import type { CSSProperties } from "react";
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

function createLumosGlow(size: number): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "rgba(255, 251, 214, 0.95)");
  grad.addColorStop(0.28, "rgba(253, 224, 71, 0.45)");
  grad.addColorStop(0.62, "rgba(191, 219, 254, 0.14)");
  grad.addColorStop(1, "rgba(191, 219, 254, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

/**
 * Draws a sleek flying Harry Potter silhouette on a broomstick
 * with a billowing cloak, extended wand, and glowing Lumos tip.
 */
function drawFlyingWizard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  dir: 1 | -1,
  tiltAngle: number,
  now: number,
  lumosSprite: HTMLCanvasElement
): { wandX: number; wandY: number; tailX: number; tailY: number } {
  const capeWave = Math.sin(now * 0.0085) * 3.5;
  const capeWave2 = Math.cos(now * 0.011) * 2.5;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.rotate(tiltAngle);

  ctx.fillStyle = "#080912";
  ctx.strokeStyle = "rgba(199, 210, 254, 0.28)";
  ctx.lineWidth = 0.85;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Broomstick handle
  ctx.beginPath();
  ctx.moveTo(-36, 9);
  ctx.lineTo(34, -4);
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = "#080912";
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-34, 7.8);
  ctx.lineTo(33, -5);
  ctx.lineWidth = 0.7;
  ctx.strokeStyle = "rgba(199, 210, 254, 0.3)";
  ctx.stroke();

  // Broom bristles
  ctx.fillStyle = "#080912";
  ctx.strokeStyle = "rgba(199, 210, 254, 0.24)";
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(-34, 8.5);
  ctx.quadraticCurveTo(-48, 3 + capeWave * 0.2, -62, 7 + capeWave * 0.35);
  ctx.lineTo(-57, 11 + capeWave * 0.25);
  ctx.lineTo(-63, 14 + capeWave * 0.3);
  ctx.lineTo(-55, 16.5 + capeWave * 0.2);
  ctx.quadraticCurveTo(-44, 15, -34, 10.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Billowing Wizard Cloak
  ctx.beginPath();
  ctx.moveTo(4, -12);
  ctx.quadraticCurveTo(-16, -15 + capeWave * 0.5, -36, -6 + capeWave);
  ctx.quadraticCurveTo(-48, -1 + capeWave2, -56, -6 + capeWave * 1.15);
  ctx.quadraticCurveTo(-42, 4 + capeWave2 * 0.7, -26, 3 + capeWave * 0.5);
  ctx.quadraticCurveTo(-12, 4, 2, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Torso & Legs
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.quadraticCurveTo(-10, 12, -16, 15);
  ctx.lineTo(-11, 16);
  ctx.quadraticCurveTo(-4, 12, 2, 3);
  ctx.lineTo(11, -10);
  ctx.lineTo(3, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head & messy hair
  ctx.beginPath();
  ctx.arc(12.5, -16.5, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(9, -20.5);
  ctx.lineTo(6.5, -24);
  ctx.lineTo(10.5, -22);
  ctx.lineTo(12, -25);
  ctx.lineTo(14.5, -21.5);
  ctx.lineTo(17.5, -22.5);
  ctx.lineTo(16, -19);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(226, 232, 240, 0.5)";
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.arc(15.2, -16.2, 1.5, 0, Math.PI * 2);
  ctx.stroke();

  // Wand arm + wand
  ctx.strokeStyle = "#080912";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(9, -10);
  ctx.lineTo(25, -13);
  ctx.stroke();

  ctx.strokeStyle = "rgba(226, 232, 240, 0.48)";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(25, -13);
  ctx.lineTo(40, -18.5);
  ctx.stroke();

  // Lumos tip
  const pulse = 0.9 + Math.sin(now * 0.014) * 0.14;
  const glowSize = 28 * pulse;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.drawImage(
    lumosSprite,
    40 - glowSize / 2,
    -18.5 - glowSize / 2,
    glowSize,
    glowSize
  );
  ctx.fillStyle = "#fffbeb";
  ctx.beginPath();
  ctx.arc(40, -18.5, 1.8 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();

  const cos = Math.cos(tiltAngle);
  const sin = Math.sin(tiltAngle);
  const toWorld = (lx: number, ly: number) => ({
    wx: x + dir * scale * (lx * cos - ly * sin),
    wy: y + scale * (lx * sin + ly * cos),
  });

  const wand = toWorld(40, -18.5);
  const tail = toWorld(-58, 10);
  return {
    wandX: wand.wx,
    wandY: wand.wy,
    tailX: tail.wx,
    tailY: tail.wy,
  };
}

function floatStyle(
  rot: string,
  dx: string,
  dy: string,
  tilt: string,
  dur: string,
  delay: string
): CSSProperties {
  return {
    "--hp-rot": rot,
    "--hp-dx": dx,
    "--hp-dy": dy,
    "--hp-tilt": tilt,
    "--hp-dur": dur,
    "--hp-delay": delay,
  } as CSSProperties;
}

/**
 * Nocturnal starry-dust sky + Hogwarts horizon silhouette + flying Harry Potter
 * + cute illustrated Harry Potter objects floating softly in the background.
 */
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

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let animationId = 0;
    let lastTime = performance.now();

    const lumosSprite = createLumosGlow(48);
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

    const flyer = {
      x: width * 0.12,
      baseYRatio: 0.24,
      dir: 1 as 1 | -1,
      speed: width < 640 ? 1.15 : 1.55,
      pauseMs: 0,
      phase: 0.4,
    };

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      flyer.speed = width < 640 ? 1.15 : 1.55;
    };

    const drawFrame = (now: number, dt: number) => {
      ctx.clearRect(0, 0, width, height);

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

      if (!prefersReducedMotion) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = magicDust.length - 1; i >= 0; i--) {
          const p = magicDust[i];
          p.life -= 0.018 * dt;
          if (p.life <= 0) {
            magicDust.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          const alpha = p.life * 0.72;
          ctx.fillStyle = p.isGold
            ? `rgba(253, 224, 71, ${alpha})`
            : `rgba(191, 219, 254, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * p.life), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (prefersReducedMotion) {
        const staticScale = width < 640 ? 0.72 : 0.95;
        drawFlyingWizard(
          ctx,
          width * 0.68,
          height * 0.28,
          staticScale,
          1,
          -0.08,
          now,
          lumosSprite
        );
        return;
      }

      if (flyer.pauseMs > 0) {
        flyer.pauseMs -= dt * 16.667;
        return;
      }

      flyer.x += flyer.dir * flyer.speed * dt;
      const progress = flyer.x / Math.max(1, width);
      const swoopY =
        Math.sin(progress * Math.PI * 1.6 + flyer.phase) * (height * 0.075) +
        Math.cos(now * 0.0022) * 8;
      const currentY = height * flyer.baseYRatio + swoopY;

      const dyDerivative =
        Math.cos(progress * Math.PI * 1.6 + flyer.phase) * 0.14;
      const tiltAngle = Math.max(-0.22, Math.min(0.22, dyDerivative - 0.06));
      const scale = width < 640 ? 0.75 : width < 1024 ? 0.9 : 1.04;

      const { wandX, wandY, tailX, tailY } = drawFlyingWizard(
        ctx,
        flyer.x,
        currentY,
        scale,
        flyer.dir,
        tiltAngle,
        now,
        lumosSprite
      );

      if (Math.random() < 0.85) {
        magicDust.push({
          x: wandX + (Math.random() - 0.5) * 3,
          y: wandY + (Math.random() - 0.5) * 3,
          vx: -flyer.dir * (0.25 + Math.random() * 0.45),
          vy: (Math.random() - 0.5) * 0.35 - 0.08,
          life: 1,
          size: 1.2 + Math.random() * 1.9,
          isGold: Math.random() < 0.7,
        });
      }
      if (Math.random() < 0.38) {
        magicDust.push({
          x: tailX + (Math.random() - 0.5) * 4,
          y: tailY + (Math.random() - 0.5) * 4,
          vx: -flyer.dir * (0.35 + Math.random() * 0.4),
          vy: (Math.random() - 0.5) * 0.3,
          life: 0.75,
          size: 0.9 + Math.random() * 1.3,
          isGold: true,
        });
      }
      if (magicDust.length > 90) {
        magicDust.splice(0, magicDust.length - 90);
      }

      if (flyer.dir === 1 && flyer.x > width + 110) {
        flyer.dir = -1;
        flyer.x = width + 100;
        flyer.baseYRatio = 0.16 + Math.random() * 0.24;
        flyer.phase = Math.random() * Math.PI;
        flyer.pauseMs = 1400;
      } else if (flyer.dir === -1 && flyer.x < -110) {
        flyer.dir = 1;
        flyer.x = -100;
        flyer.baseYRatio = 0.18 + Math.random() * 0.24;
        flyer.phase = Math.random() * Math.PI;
        flyer.pauseMs = 1400;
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
      {/* Starry-dust sky + Flying Harry Potter on broomstick */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full block"
      />

      {/* Cute Illustrated Harry Potter Objects Layer */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none select-none [&_svg]:drop-shadow-[0_6px_14px_rgba(0,0,0,0.4)]"
      >
        {/* 1. Hogwarts Acceptance Letter with Red Wax Seal (Top-Left) */}
        <svg
          viewBox="0 0 96 68"
          className="hp-float-object absolute top-[11%] left-[4%] sm:left-[6%] w-14 sm:w-20 opacity-[0.36]"
          style={floatStyle("-10deg", "12px", "-18px", "7deg", "4.8s", "-1.2s")}
        >
          <rect x="4" y="6" width="88" height="56" rx="5" fill="#fef3c7" stroke="#5c4033" strokeWidth="2.5" />
          <path d="M5 8 L48 39 L91 8" fill="none" stroke="#5c4033" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M5 60 L36 33 M91 60 L60 33" fill="none" stroke="#5c4033" strokeWidth="2" opacity="0.65" />
          <circle cx="48" cy="39" r="7.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
          <circle cx="46" cy="37" r="2" fill="#fca5a5" opacity="0.65" />
        </svg>

        {/* 2. Golden Snitch with Fluttering Wings (Upper-Right) */}
        <svg
          viewBox="0 0 120 56"
          className="hp-float-object absolute top-[12%] right-[5%] sm:right-[8%] w-20 sm:w-28 opacity-[0.4]"
          style={floatStyle("8deg", "-14px", "-20px", "8deg", "4.1s", "-0.5s")}
        >
          <path className="hp-wing-left" d="M46 28 Q26 8 6 12 Q16 24 30 28 Q18 32 10 36 Q28 38 46 31 Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
          <path className="hp-wing-right" d="M74 28 Q94 8 114 12 Q104 24 90 28 Q102 32 110 36 Q92 38 74 31 Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
          <circle cx="60" cy="30" r="13" fill="#fbbf24" stroke="#78350f" strokeWidth="2" />
          <path d="M51 22 Q60 30 69 22 M51 38 Q60 30 69 38 M60 17 L60 43" fill="none" stroke="#92400e" strokeWidth="1.4" />
          <circle cx="56" cy="25" r="2.5" fill="#fef9c3" opacity="0.85" />
        </svg>

        {/* 3. Round Glasses & Lightning Scar (Upper-Mid Left, Desktop/Tablet) */}
        <svg
          viewBox="0 0 110 64"
          className="hp-float-object hidden sm:block absolute top-[29%] left-[11%] w-20 opacity-[0.34]"
          style={floatStyle("-6deg", "10px", "-15px", "6deg", "5.4s", "-3.1s")}
        >
          <polygon points="44,4 35,19 42,19 36,31 50,15 43,15" fill="#facc15" />
          <circle cx="30" cy="42" r="15" fill="rgba(224,242,254,0.22)" stroke="#1e293b" strokeWidth="3.5" />
          <circle cx="80" cy="42" r="15" fill="rgba(224,242,254,0.22)" stroke="#1e293b" strokeWidth="3.5" />
          <circle cx="30" cy="42" r="15" fill="none" stroke="#e2e8f0" strokeWidth="1.2" opacity="0.7" />
          <circle cx="80" cy="42" r="15" fill="none" stroke="#e2e8f0" strokeWidth="1.2" opacity="0.7" />
          <path d="M45 40 Q55 34 65 40" fill="none" stroke="#e2e8f0" strokeWidth="2.4" />
        </svg>

        {/* 4. Sorting Hat (Mid-Right) */}
        <svg
          viewBox="0 0 110 92"
          className="hp-float-object absolute top-[34%] right-[3%] sm:right-[6%] w-16 sm:w-24 opacity-[0.36]"
          style={floatStyle("9deg", "-11px", "-16px", "7deg", "5.6s", "-2.2s")}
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

        {/* 5. Bubbling Potion Cauldron (Mid-Left Lower) */}
        <svg
          viewBox="0 0 96 96"
          className="hp-float-object absolute top-[56%] left-[3%] sm:left-[5%] w-16 sm:w-22 opacity-[0.36]"
          style={floatStyle("-7deg", "11px", "-17px", "6deg", "4.9s", "-4.0s")}
        >
          <circle className="hp-bubble-1" cx="40" cy="18" r="3.5" fill="#86efac" />
          <circle className="hp-bubble-2" cx="56" cy="16" r="2.7" fill="#bef264" />
          <circle className="hp-bubble-3" cx="49" cy="22" r="2.2" fill="#bbf7d0" />
          <path d="M28 76 L23 88 M68 76 L73 88" stroke="#1e1b2e" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M20 40 C16 66, 26 82, 48 82 C70 82, 80 66, 76 40 Z" fill="#27243a" stroke="#0f0e1a" strokeWidth="2.5" />
          <ellipse cx="48" cy="38" rx="30" ry="7" fill="#3f3a59" stroke="#0f0e1a" strokeWidth="2.5" />
          <ellipse cx="48" cy="38" rx="23" ry="4.5" fill="#4ade80" />
        </svg>

        {/* 6. Gryffindor Striped Scarf (Lower-Right) */}
        <svg
          viewBox="0 0 100 100"
          className="hp-float-object absolute top-[62%] right-[4%] sm:right-[7%] w-16 sm:w-22 opacity-[0.36]"
          style={floatStyle("11deg", "-12px", "-18px", "7deg", "5.8s", "-1.8s")}
        >
          <path d="M50 38 L78 82 L54 88 L30 42 Z" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2" />
          <path d="M40 54 L62 50 M46 66 L68 62 M52 77 L74 73" stroke="#fbbf24" strokeWidth="4.5" />
          <path d="M56 88 L59 95 M63 86 L66 93 M70 84 L73 91 M76 82 L79 89" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="20" y="18" width="56" height="26" rx="9" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2.2" />
          <rect x="31" y="19" width="8" height="24" fill="#fbbf24" />
          <rect x="52" y="19" width="8" height="24" fill="#fbbf24" />
        </svg>

        {/* 7. Felix Felicis / Liquid Luck Vial (Upper-Mid Left) */}
        <svg
          viewBox="0 0 60 96"
          className="hp-float-object hidden md:block absolute top-[43%] left-[9%] w-11 opacity-[0.36]"
          style={floatStyle("-12deg", "13px", "-16px", "8deg", "4.5s", "-2.7s")}
        >
          <rect x="22" y="6" width="16" height="10" rx="2" fill="#a16207" stroke="#451a03" strokeWidth="2" />
          <rect x="20" y="15" width="20" height="7" rx="3" fill="#e0f2fe" stroke="#64748b" strokeWidth="1.5" />
          <path d="M23 22 L12 42 Q10 52 14 66 L26 86 Q30 90 34 86 L46 66 Q50 52 48 42 L37 22 Z" fill="rgba(224,242,254,0.35)" stroke="#cbd5e1" strokeWidth="2" />
          <path d="M16 48 Q30 43 44 48 L44 64 L30 85 L16 64 Z" fill="#fde047" opacity="0.88" />
          <rect x="17" y="55" width="26" height="9" rx="2" fill="#fef3c7" stroke="#92400e" strokeWidth="1" />
        </svg>

        {/* 8. Glowing Magic Wand (Lower-Left) */}
        <svg
          viewBox="0 0 60 110"
          className="hp-float-object hidden sm:block absolute bottom-[16%] left-[10%] w-11 opacity-[0.38]"
          style={floatStyle("16deg", "12px", "-19px", "9deg", "4.4s", "-0.9s")}
        >
          <g className="hp-spell-pulse">
            <circle cx="30" cy="24" r="14" fill="rgba(103, 232, 249, 0.25)" />
            <circle cx="30" cy="24" r="7" fill="#67e8f9" opacity="0.85" />
            <circle cx="20" cy="14" r="2" fill="#fef08a" />
            <circle cx="42" cy="18" r="1.8" fill="#a5f3fc" />
          </g>
          <path d="M28 28 L32 28 L33 100 L27 100 Z" fill="#78350f" stroke="#451a03" strokeWidth="1.5" />
        </svg>

        {/* 9. Cute Potion Bottle - Purple/Love Vial (Lower-Right Inner, Desktop) */}
        <svg
          viewBox="0 0 68 88"
          className="hp-float-object hidden md:block absolute bottom-[18%] right-[13%] w-12 opacity-[0.35]"
          style={floatStyle("-9deg", "-11px", "-17px", "7deg", "5.1s", "-3.5s")}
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
