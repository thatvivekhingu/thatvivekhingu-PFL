"use client";

import { useEffect, useRef } from "react";

interface StarSpeck {
  nx: number;
  ny: number;
  radius: number;
  alpha: number;
  tint: string;
}

/**
 * Minimal nocturnal starry-dust + dark Hogwarts horizon silhouette
 * modeled after harrypotter.com's homepage background bands.
 */
export function HarryPotterBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const count = window.innerWidth < 768 ? 110 : 210;
    const tints = ["255, 255, 255", "226, 232, 240", "199, 210, 254"];

    // Deterministic-feel fine scattered star dust (matches stars.png subtlety)
    const stars: StarSpeck[] = Array.from({ length: count }, () => ({
      nx: Math.random(),
      ny: Math.random() * 0.88,
      radius: 0.45 + Math.random() * 0.85,
      alpha: 0.14 + Math.random() * 0.42,
      tint: tints[Math.floor(Math.random() * tints.length)],
    }));

    const renderStars = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      for (const s of stars) {
        const x = s.nx * width;
        const y = s.ny * height;
        // Fade star visibility smoothly toward the lower horizon
        const horizonFade = Math.max(0, 1 - s.ny / 0.9);
        const alpha = s.alpha * (0.35 + 0.65 * horizonFade);

        ctx.fillStyle = `rgba(${s.tint}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    renderStars();
    window.addEventListener("resize", renderStars, { passive: true });
    return () => {
      window.removeEventListener("resize", renderStars);
    };
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
      {/* Fine static starry dust overlay */}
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
