"use client";

import { useEffect, useRef } from "react";

interface StarSpeck {
  nx: number;
  ny: number;
  radius: number;
  alpha: number;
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
 * Returns the world coordinates of the wand tip & broom tail for trail particles.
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

  // Subtle moonlight rim + deep nocturnal silhouette matching harrypotter.com
  ctx.fillStyle = "#080912";
  ctx.strokeStyle = "rgba(199, 210, 254, 0.28)";
  ctx.lineWidth = 0.85;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // 1. Broomstick handle (sleek angled shaft)
  ctx.beginPath();
  ctx.moveTo(-36, 9);
  ctx.lineTo(34, -4);
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = "#080912";
  ctx.stroke();

  // Subtle moonlight highlight along top edge of broom handle
  ctx.beginPath();
  ctx.moveTo(-34, 7.8);
  ctx.lineTo(33, -5);
  ctx.lineWidth = 0.7;
  ctx.strokeStyle = "rgba(199, 210, 254, 0.3)";
  ctx.stroke();

  // 2. Broom bristles (flared aerodynamic tail)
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

  // 3. Billowing Wizard Cloak / Cape streaming behind
  ctx.beginPath();
  ctx.moveTo(4, -12);
  ctx.quadraticCurveTo(-16, -15 + capeWave * 0.5, -36, -6 + capeWave);
  ctx.quadraticCurveTo(-48, -1 + capeWave2, -56, -6 + capeWave * 1.15);
  ctx.quadraticCurveTo(-42, 4 + capeWave2 * 0.7, -26, 3 + capeWave * 0.5);
  ctx.quadraticCurveTo(-12, 4, 2, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 4. Rider Torso & Legs gripping broom
  ctx.beginPath();
  // Bent leg tucked on broom
  ctx.moveTo(-4, 2);
  ctx.quadraticCurveTo(-10, 12, -16, 15);
  ctx.lineTo(-11, 16);
  ctx.quadraticCurveTo(-4, 12, 2, 3);
  // Leaning forward torso
  ctx.lineTo(11, -10);
  ctx.lineTo(3, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 5. Head, messy hair tuft & subtle glasses rim
  ctx.beginPath();
  ctx.arc(12.5, -16.5, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Messy windswept hair silhouette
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

  // Tiny faint glasses glint
  ctx.strokeStyle = "rgba(226, 232, 240, 0.5)";
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.arc(15.2, -16.2, 1.5, 0, Math.PI * 2);
  ctx.stroke();

  // 6. Extended Wand Arm + Slender Wand
  ctx.strokeStyle = "#080912";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(9, -10);
  ctx.lineTo(25, -13);
  ctx.stroke();

  // Wand
  ctx.strokeStyle = "rgba(226, 232, 240, 0.48)";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(25, -13);
  ctx.lineTo(40, -18.5);
  ctx.stroke();

  // 7. Glowing Lumos / Magic Spell Tip at end of wand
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

  // Transform wand tip (40, -18.5) and broom tail (-58, 10) back to screen coords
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

/**
 * Nocturnal starry-dust sky + Hogwarts horizon silhouette (harrypotter.com style)
 * with a flying Harry Potter on a broomstick casting Lumos magic dust.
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
      tint: tints[Math.floor(Math.random() * tints.length)],
    }));

    const magicDust: MagicParticle[] = [];

    // Wizard flight state (starts visibly entering from left on load)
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

      // 1. Subtle starry-dust sky (harrypotter.com backdrop)
      for (const s of stars) {
        const x = s.nx * width;
        const y = s.ny * height;
        const horizonFade = Math.max(0, 1 - s.ny / 0.9);
        const alpha = s.alpha * (0.35 + 0.65 * horizonFade);

        ctx.fillStyle = `rgba(${s.tint}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Update & draw fading Lumos magic trail particles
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

      // 3. Flying Harry Potter on broomstick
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

      // Subtle aerodynamic pitch angle aligned with swoop curve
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

      // Emit delicate Lumos magic dust from wand tip and subtle wind-sparks from broom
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

      // Wrap smoothly to opposite side after short pause off-screen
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

        {/* Distant hills & treeline */}
        <path
          d="M0 220 L0 176 Q140 150 280 172 Q420 148 560 168 Q700 144 860 166 Q1020 146 1180 170 Q1310 152 1440 174 L1440 220 Z"
          fill="url(#hp-horizon-silhouette)"
        />

        {/* Hogwarts Castle spires silhouette on right-center horizon */}
        <path
          d="M780 220 L780 162 L794 162 L794 128 L802 98 L810 128 L810 154 L836 154 L836 134 L854 134 L854 114 L862 82 L870 114 L870 142 L904 142 L904 106 L914 62 L924 106 L924 138 L954 138 L954 150 L986 150 L986 110 L998 52 L1010 110 L1010 138 L1038 138 L1038 92 L1049 28 L1060 92 L1060 136 L1090 136 L1090 122 L1118 122 L1118 86 L1128 42 L1138 86 L1138 144 L1172 144 L1172 120 L1184 92 L1196 120 L1196 160 L1228 160 L1228 140 L1244 140 L1244 168 L1276 168 L1276 220 Z"
          fill="url(#hp-horizon-silhouette)"
        />
      </svg>
    </div>
  );
}
