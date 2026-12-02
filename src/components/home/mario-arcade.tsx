"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { SectionHeading } from "@/components/layout/section-heading";
import { marioAudio } from "@/lib/mario/audio";
import { MARIO_LEVELS, TILE_SIZE, type MarioLevel } from "@/lib/mario/levels";
import {
  getCoinSprite,
  getGoombaSprite,
  getItemSprite,
  getKoopaSprite,
  getMarioSprite,
} from "@/lib/mario/sprites";
import {
  IconPlayerPlay,
  IconPlayerPause,
  IconRefresh,
  IconVolume,
  IconVolumeOff,
  IconMaximize,
  IconMinimize,
  IconTrophy,
  IconFlame,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUp,
} from "@tabler/icons-react";

const CANVAS_W = 800;
const CANVAS_H = 448; // 14 * 32px
const FIXED_DT = 1 / 60;

type GamePhase =
  | "idle"
  | "playing"
  | "paused"
  | "flagpole"
  | "stage_clear"
  | "dying"
  | "gameover"
  | "victory";

type MarioMode = "small" | "big" | "fire";

interface BlockBump {
  tx: number;
  ty: number;
  offsetY: number;
  vy: number;
}

interface EnemyEntity {
  id: number;
  kind: "goomba" | "koopa";
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  active: boolean;
  dead: boolean;
  squishTimer: number;
  shellState?: "walk" | "shell" | "sliding";
  shellCooldown?: number;
}

interface ItemEntity {
  id: number;
  kind: "mushroom" | "flower" | "star" | "oneup";
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  emergeY: number;
  collected: boolean;
}

interface MovingPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  minX: number;
  maxX: number;
  vx: number;
}

interface FireballEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bounces: number;
  dead: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

interface HudState {
  score: number;
  coins: number;
  lives: number;
  worldLabel: string;
  levelName: string;
  time: number;
  mode: MarioMode;
  highScore: number;
}

interface GameWorldState {
  levelIdx: number;
  level: MarioLevel;
  grid: string[][];
  widthPx: number;
  cameraX: number;
  tick: number;
  timeRemaining: number;
  score: number;
  coins: number;
  lives: number;
  phase: GamePhase;
  phaseTimer: number;
  flagpoleX: number;
  flagY: number;
  castleX: number;

  mario: {
    x: number;
    y: number;
    w: number;
    h: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    onGround: boolean;
    coyoteFrames: number;
    jumpBufferFrames: number;
    mode: MarioMode;
    invulnFrames: number;
    starFrames: number;
    walkCycle: number;
    fireCooldown: number;
    jumpHeld: boolean;
  };

  enemies: EnemyEntity[];
  items: ItemEntity[];
  platforms: MovingPlatform[];
  fireballs: FireballEntity[];
  bumps: BlockBump[];
  particles: Particle[];
  popups: FloatingText[];
  nextId: number;
}

const SOLID_TILES = new Set(["#", "B", "?", "M", "S", "1", "U", "X", "P", "T"]);

function isSolidTile(ch: string): boolean {
  return SOLID_TILES.has(ch);
}

function buildWorldState(
  levelIdx: number,
  carry?: { score: number; coins: number; lives: number; mode: MarioMode }
): GameWorldState {
  const level = MARIO_LEVELS[levelIdx] ?? MARIO_LEVELS[0];
  const grid = level.rows.map((r) => r.split(""));
  const widthPx = grid[0].length * TILE_SIZE;

  const enemies: EnemyEntity[] = [];
  const platforms: MovingPlatform[] = [];
  let nextId = 1;
  let flagpoleX = widthPx - 10 * TILE_SIZE;

  for (let ty = 0; ty < grid.length; ty++) {
    for (let tx = 0; tx < grid[ty].length; tx++) {
      const ch = grid[ty][tx];
      if (ch === "G") {
        enemies.push({
          id: nextId++,
          kind: "goomba",
          x: tx * TILE_SIZE + 2,
          y: ty * TILE_SIZE + 4,
          w: 28,
          h: 28,
          vx: -1.15,
          vy: 0,
          facing: -1,
          active: false,
          dead: false,
          squishTimer: 0,
        });
        grid[ty][tx] = ".";
      } else if (ch === "K") {
        enemies.push({
          id: nextId++,
          kind: "koopa",
          x: tx * TILE_SIZE + 2,
          y: ty * TILE_SIZE + 2,
          w: 28,
          h: 30,
          vx: -1.1,
          vy: 0,
          facing: -1,
          active: false,
          dead: false,
          squishTimer: 0,
          shellState: "walk",
          shellCooldown: 0,
        });
        grid[ty][tx] = ".";
      } else if (ch === "V") {
        platforms.push({
          x: tx * TILE_SIZE,
          y: ty * TILE_SIZE,
          w: TILE_SIZE * 3,
          h: 16,
          minX: Math.max(0, (tx - 3) * TILE_SIZE),
          maxX: (tx + 3) * TILE_SIZE,
          vx: 1.35,
        });
        grid[ty][tx] = ".";
      } else if (ch === "F") {
        flagpoleX = tx * TILE_SIZE + 12;
      }
    }
  }

  const mode = carry?.mode ?? "small";
  const marioH = mode === "small" ? 28 : 42;

  return {
    levelIdx,
    level,
    grid,
    widthPx,
    cameraX: 0,
    tick: 0,
    timeRemaining: level.timeLimit,
    score: carry?.score ?? 0,
    coins: carry?.coins ?? 0,
    lives: carry?.lives ?? 3,
    phase: "playing",
    phaseTimer: 0,
    flagpoleX,
    flagY: 4 * TILE_SIZE + 8,
    castleX: flagpoleX + 4 * TILE_SIZE,
    mario: {
      x: 3 * TILE_SIZE,
      y: 12 * TILE_SIZE - marioH,
      w: 22,
      h: marioH,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyoteFrames: 0,
      jumpBufferFrames: 0,
      mode,
      invulnFrames: 0,
      starFrames: 0,
      walkCycle: 0,
      fireCooldown: 0,
      jumpHeld: false,
    },
    enemies,
    items: [],
    platforms,
    fireballs: [],
    bumps: [],
    particles: [],
    popups: [],
    nextId,
  };
}

export default function MarioArcade() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<GameWorldState | null>(null);

  const keysRef = useRef({
    left: false,
    right: false,
    jump: false,
    jumpJustPressed: false,
    run: false,
    fireJustPressed: false,
  });

  const [phase, setPhase] = useState<GamePhase>("idle");
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [crtScanlines, setCrtScanlines] = useState(true);
  const [isFocused, setIsFocused] = useState(false);
  const [hud, setHud] = useState<HudState>(() => {
    let savedHigh = 0;
    if (typeof window !== "undefined") {
      savedHigh = Number(localStorage.getItem("mario_high_score") || "0") || 0;
    }
    return {
      score: 0,
      coins: 0,
      lives: 3,
      worldLabel: "1-1",
      levelName: MARIO_LEVELS[0].name,
      time: 300,
      mode: "small",
      highScore: savedHigh,
    };
  });

  const syncHud = useCallback((w: GameWorldState) => {
    setHud((prev) => {
      const nextHigh = Math.max(prev.highScore, w.score);
      if (nextHigh > prev.highScore && typeof window !== "undefined") {
        try {
          localStorage.setItem("mario_high_score", String(nextHigh));
        } catch {}
      }
      return {
        score: w.score,
        coins: w.coins,
        lives: w.lives,
        worldLabel: w.level.worldLabel,
        levelName: w.level.name,
        time: Math.max(0, Math.ceil(w.timeRemaining)),
        mode: w.mario.mode,
        highScore: nextHigh,
      };
    });
  }, []);

  const startNewGame = useCallback(
    (levelIdx = 0) => {
      const world = buildWorldState(levelIdx);
      worldRef.current = world;
      setPhase("playing");
      setIsFocused(true);
      syncHud(world);
      marioAudio.stopBgm();
      marioAudio.startBgm(levelIdx);
      containerRef.current?.focus({ preventScroll: true });
    },
    [syncHud]
  );

  const togglePause = useCallback(() => {
    const w = worldRef.current;
    if (!w) return;
    if (w.phase === "playing") {
      w.phase = "paused";
      setPhase("paused");
      marioAudio.stopBgm();
    } else if (w.phase === "paused") {
      w.phase = "playing";
      setPhase("playing");
      marioAudio.startBgm(w.levelIdx);
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      marioAudio.setMuted(next);
      if (!next && worldRef.current?.phase === "playing") {
        marioAudio.startBgm(worldRef.current.levelIdx);
      }
      return next;
    });
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      marioAudio.stopBgm();
    };
  }, []);

  // Initialize idle preview frame on mount
  useEffect(() => {
    if (!worldRef.current) {
      const preview = buildWorldState(0);
      preview.phase = "idle";
      worldRef.current = preview;
    }
  }, []);

  // Keyboard listener (only captures game keys when game is active & focused)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const w = worldRef.current;
      const activePlay =
        w && (w.phase === "playing" || w.phase === "paused") && isFocused;

      if (e.key === "m" || e.key === "M") {
        if (activePlay) toggleMute();
        return;
      }
      if (e.key === "p" || e.key === "P" || e.key === "Escape") {
        if (w && (w.phase === "playing" || w.phase === "paused")) {
          e.preventDefault();
          togglePause();
        }
        return;
      }
      if (e.key === "r" || e.key === "R") {
        if (activePlay) {
          e.preventDefault();
          startNewGame(w.levelIdx);
        }
        return;
      }

      if (!activePlay) return;

      if (
        e.key === "ArrowLeft" ||
        e.key === "a" ||
        e.key === "A"
      ) {
        e.preventDefault();
        keysRef.current.left = true;
      } else if (
        e.key === "ArrowRight" ||
        e.key === "d" ||
        e.key === "D"
      ) {
        e.preventDefault();
        keysRef.current.right = true;
      } else if (
        e.key === " " ||
        e.key === "ArrowUp" ||
        e.key === "w" ||
        e.key === "W" ||
        e.key === "z" ||
        e.key === "Z"
      ) {
        e.preventDefault();
        if (!keysRef.current.jump) {
          keysRef.current.jumpJustPressed = true;
        }
        keysRef.current.jump = true;
      } else if (
        e.key === "Shift" ||
        e.key === "x" ||
        e.key === "X" ||
        e.key === "j" ||
        e.key === "J"
      ) {
        e.preventDefault();
        if (!keysRef.current.run) {
          keysRef.current.fireJustPressed = true;
        }
        keysRef.current.run = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        keysRef.current.left = false;
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        keysRef.current.right = false;
      } else if (
        e.key === " " ||
        e.key === "ArrowUp" ||
        e.key === "w" ||
        e.key === "W" ||
        e.key === "z" ||
        e.key === "Z"
      ) {
        keysRef.current.jump = false;
      } else if (
        e.key === "Shift" ||
        e.key === "x" ||
        e.key === "X" ||
        e.key === "j" ||
        e.key === "J"
      ) {
        keysRef.current.run = false;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [isFocused, startNewGame, toggleMute, togglePause]);

  // Main 60fps Fixed-Timestep Simulation + Render Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let hudSyncCounter = 0;

    const addPopup = (
      w: GameWorldState,
      x: number,
      y: number,
      text: string,
      color = "#FFFFFF"
    ) => {
      w.popups.push({ x, y, text, life: 45, color });
    };

    const spawnParticles = (
      w: GameWorldState,
      x: number,
      y: number,
      count: number,
      color: string,
      speed = 3.5,
      gravity = 0.22
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const mag = speed * (0.5 + Math.random() * 0.8);
        w.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - 1.5,
          size: 4 + Math.floor(Math.random() * 4),
          color,
          life: 32 + Math.floor(Math.random() * 14),
          maxLife: 46,
          gravity,
        });
      }
    };

    const getTile = (w: GameWorldState, tx: number, ty: number): string => {
      if (ty < 0) return ".";
      if (ty >= w.grid.length) return ".";
      if (tx < 0 || tx >= w.grid[0].length) return "#";
      return w.grid[ty][tx];
    };

    const triggerDeath = (w: GameWorldState) => {
      if (w.phase !== "playing") return;
      w.phase = "dying";
      w.phaseTimer = 95;
      w.mario.vy = -8.5;
      w.mario.vx = 0;
      marioAudio.stopBgm();
      marioAudio.die();
      setPhase("dying");
    };

    const hurtMario = (w: GameWorldState) => {
      const m = w.mario;
      if (m.invulnFrames > 0 || m.starFrames > 0) return;
      if (m.mode === "fire" || m.mode === "big") {
        const oldH = m.h;
        m.mode = "small";
        m.h = 28;
        m.y += oldH - m.h;
        m.invulnFrames = 110;
        marioAudio.powerdown();
        spawnParticles(w, m.x + m.w / 2, m.y + m.h / 2, 10, "#FFFFFF", 3);
      } else {
        triggerDeath(w);
      }
    };

    const hitBlockFromBelow = (w: GameWorldState, tx: number, ty: number) => {
      const ch = getTile(w, tx, ty);
      const bx = tx * TILE_SIZE;
      const by = ty * TILE_SIZE;

      // Knock enemies standing on top of this block
      for (const en of w.enemies) {
        if (
          !en.dead &&
          en.x + en.w > bx &&
          en.x < bx + TILE_SIZE &&
          Math.abs(en.y + en.h - by) < 8
        ) {
          en.dead = true;
          en.vy = -5;
          w.score += 100;
          addPopup(w, en.x, en.y - 8, "+100");
        }
      }

      if (ch === "?" || ch === "M" || ch === "S" || ch === "1") {
        w.grid[ty][tx] = "U";
        w.bumps.push({ tx, ty, offsetY: -6, vy: 1.5 });

        if (ch === "?") {
          w.coins += 1;
          w.score += 200;
          marioAudio.coin();
          addPopup(w, bx + 4, by - 14, "+200", "#FACC15");
          spawnParticles(w, bx + 16, by - 4, 8, "#FACC15", 3.2, 0.28);
        } else if (ch === "M") {
          const itemKind = w.mario.mode === "small" ? "mushroom" : "flower";
          marioAudio.bump();
          w.items.push({
            id: w.nextId++,
            kind: itemKind,
            x: bx + 2,
            y: by - 4,
            w: 28,
            h: 28,
            vx: itemKind === "mushroom" ? 1.5 : 0,
            vy: -1.5,
            emergeY: by - 30,
            collected: false,
          });
        } else if (ch === "S") {
          marioAudio.bump();
          w.items.push({
            id: w.nextId++,
            kind: "star",
            x: bx + 2,
            y: by - 4,
            w: 28,
            h: 28,
            vx: 2.0,
            vy: -4.5,
            emergeY: by - 30,
            collected: false,
          });
        } else if (ch === "1") {
          marioAudio.bump();
          w.items.push({
            id: w.nextId++,
            kind: "oneup",
            x: bx + 2,
            y: by - 4,
            w: 28,
            h: 28,
            vx: 1.6,
            vy: -1.5,
            emergeY: by - 30,
            collected: false,
          });
        }
      } else if (ch === "B") {
        if (w.mario.mode === "small") {
          w.bumps.push({ tx, ty, offsetY: -6, vy: 1.5 });
          marioAudio.bump();
        } else {
          w.grid[ty][tx] = ".";
          w.score += 50;
          marioAudio.breakBrick();
          spawnParticles(w, bx + 16, by + 16, 12, "#D85020", 4.5, 0.3);
        }
      } else if (ch === "U" || ch === "X" || ch === "#") {
        marioAudio.bump();
      }
    };

    const stepSimulation = (w: GameWorldState) => {
      w.tick++;

      // Animate block bumps
      for (let i = w.bumps.length - 1; i >= 0; i--) {
        const b = w.bumps[i];
        b.offsetY += b.vy;
        if (b.offsetY >= 0) {
          w.bumps.splice(i, 1);
        }
      }

      // Particles & popups
      for (let i = w.particles.length - 1; i >= 0; i--) {
        const p = w.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.life--;
        if (p.life <= 0) w.particles.splice(i, 1);
      }
      for (let i = w.popups.length - 1; i >= 0; i--) {
        const pop = w.popups[i];
        pop.y -= 0.7;
        pop.life--;
        if (pop.life <= 0) w.popups.splice(i, 1);
      }

      if (w.phase === "idle" || w.phase === "paused" || w.phase === "gameover" || w.phase === "victory") {
        return;
      }

      if (w.phase === "dying") {
        w.mario.y += w.mario.vy;
        w.mario.vy += 0.38;
        w.phaseTimer--;
        if (w.phaseTimer <= 0) {
          if (w.lives > 1) {
            const nextWorld = buildWorldState(w.levelIdx, {
              score: w.score,
              coins: w.coins,
              lives: w.lives - 1,
              mode: "small",
            });
            worldRef.current = nextWorld;
            setPhase("playing");
            syncHud(nextWorld);
            marioAudio.startBgm(nextWorld.levelIdx);
          } else {
            w.lives = 0;
            w.phase = "gameover";
            setPhase("gameover");
            syncHud(w);
          }
        }
        return;
      }

      if (w.phase === "flagpole") {
        w.phaseTimer--;
        const groundTop = 12 * TILE_SIZE;
        if (w.flagY < groundTop - 36) {
          w.flagY += 4;
        }
        if (w.mario.y + w.mario.h < groundTop) {
          w.mario.y += 3.5;
        } else {
          w.mario.y = groundTop - w.mario.h;
          w.mario.x += 2.2;
          w.mario.walkCycle += 0.25;
        }
        if (w.phaseTimer % 18 === 0) {
          const fx = w.castleX + (Math.random() - 0.5) * 140;
          const fy = 80 + Math.random() * 120;
          const colors = ["#FACC15", "#22D3EE", "#F43F5E", "#4ADE80"];
          spawnParticles(w, fx, fy, 16, colors[w.phaseTimer % colors.length], 4.2, 0.08);
        }
        if (w.phaseTimer <= 0) {
          if (w.levelIdx + 1 < MARIO_LEVELS.length) {
            w.phase = "stage_clear";
            w.phaseTimer = 110;
            setPhase("stage_clear");
          } else {
            w.phase = "victory";
            setPhase("victory");
            syncHud(w);
          }
        }
        return;
      }

      if (w.phase === "stage_clear") {
        w.phaseTimer--;
        if (w.phaseTimer <= 0) {
          const nextWorld = buildWorldState(w.levelIdx + 1, {
            score: w.score,
            coins: w.coins,
            lives: w.lives,
            mode: w.mario.mode,
          });
          worldRef.current = nextWorld;
          setPhase("playing");
          syncHud(nextWorld);
          marioAudio.startBgm(nextWorld.levelIdx);
        }
        return;
      }

      // Countdown timer
      w.timeRemaining -= FIXED_DT;
      if (w.timeRemaining <= 0) {
        w.timeRemaining = 0;
        triggerDeath(w);
        return;
      }

      // Moving platforms
      for (const plat of w.platforms) {
        plat.x += plat.vx;
        if (plat.x <= plat.minX) {
          plat.x = plat.minX;
          plat.vx = Math.abs(plat.vx);
        } else if (plat.x + plat.w >= plat.maxX + plat.w) {
          plat.x = plat.maxX;
          plat.vx = -Math.abs(plat.vx);
        }
      }

      const m = w.mario;
      const keys = keysRef.current;

      if (m.invulnFrames > 0) m.invulnFrames--;
      if (m.starFrames > 0) m.starFrames--;
      if (m.fireCooldown > 0) m.fireCooldown--;

      // Horizontal movement with momentum
      const maxSpeed = keys.run ? 5.1 : 3.6;
      const accel = m.onGround ? 0.34 : 0.22;
      const friction = m.onGround ? 0.26 : 0.06;

      if (keys.left && !keys.right) {
        if (m.vx > 1.5 && m.onGround && w.tick % 4 === 0) {
          spawnParticles(w, m.x + m.w, m.y + m.h, 1, "#E5E7EB", 1.2, 0.05);
        }
        m.vx = Math.max(-maxSpeed, m.vx - accel);
        m.facing = -1;
      } else if (keys.right && !keys.left) {
        if (m.vx < -1.5 && m.onGround && w.tick % 4 === 0) {
          spawnParticles(w, m.x, m.y + m.h, 1, "#E5E7EB", 1.2, 0.05);
        }
        m.vx = Math.min(maxSpeed, m.vx + accel);
        m.facing = 1;
      } else {
        if (Math.abs(m.vx) <= friction) m.vx = 0;
        else m.vx -= Math.sign(m.vx) * friction;
      }

      // Fireball shooting
      if (keys.fireJustPressed) {
        keys.fireJustPressed = false;
        if (m.mode === "fire" && m.fireCooldown === 0 && w.fireballs.length < 3) {
          m.fireCooldown = 16;
          marioAudio.fireball();
          w.fireballs.push({
            x: m.facing === 1 ? m.x + m.w : m.x - 10,
            y: m.y + 12,
            vx: m.facing * 6.8,
            vy: 1.5,
            bounces: 0,
            dead: false,
          });
        }
      }

      // Jump buffer & coyote time
      if (keys.jumpJustPressed) {
        m.jumpBufferFrames = 8;
        keys.jumpJustPressed = false;
      } else if (m.jumpBufferFrames > 0) {
        m.jumpBufferFrames--;
      }

      if (m.onGround) {
        m.coyoteFrames = 7;
      } else if (m.coyoteFrames > 0) {
        m.coyoteFrames--;
      }

      if (m.jumpBufferFrames > 0 && m.coyoteFrames > 0) {
        m.vy = keys.run && Math.abs(m.vx) > 3.2 ? -10.8 : -10.1;
        m.onGround = false;
        m.coyoteFrames = 0;
        m.jumpBufferFrames = 0;
        m.jumpHeld = true;
        marioAudio.jump(m.mode !== "small");
      }

      // Variable jump cut when button released early
      if (!keys.jump && m.jumpHeld && m.vy < -3.5) {
        m.vy *= 0.55;
        m.jumpHeld = false;
      }

      // Gravity
      m.vy = Math.min(11.5, m.vy + 0.48);

      // Move X & resolve tile collisions
      m.x += m.vx;
      if (m.x < w.cameraX) {
        m.x = w.cameraX;
        m.vx = 0;
      }

      const leftTx = Math.floor(m.x / TILE_SIZE);
      const rightTx = Math.floor((m.x + m.w - 0.01) / TILE_SIZE);
      const topTyX = Math.floor((m.y + 2) / TILE_SIZE);
      const botTyX = Math.floor((m.y + m.h - 2) / TILE_SIZE);

      for (let ty = topTyX; ty <= botTyX; ty++) {
        for (let tx = leftTx; tx <= rightTx; tx++) {
          if (isSolidTile(getTile(w, tx, ty))) {
            if (m.vx > 0) {
              m.x = tx * TILE_SIZE - m.w;
              m.vx = 0;
            } else if (m.vx < 0) {
              m.x = (tx + 1) * TILE_SIZE;
              m.vx = 0;
            }
          }
        }
      }

      // Move Y & resolve tile collisions
      const prevBottom = m.y + m.h;
      m.y += m.vy;
      m.onGround = false;

      const leftTxY = Math.floor((m.x + 2) / TILE_SIZE);
      const rightTxY = Math.floor((m.x + m.w - 2) / TILE_SIZE);
      const topTyY = Math.floor(m.y / TILE_SIZE);
      const botTyY = Math.floor((m.y + m.h - 0.01) / TILE_SIZE);

      for (let ty = topTyY; ty <= botTyY; ty++) {
        for (let tx = leftTxY; tx <= rightTxY; tx++) {
          if (isSolidTile(getTile(w, tx, ty))) {
            if (m.vy > 0) {
              m.y = ty * TILE_SIZE - m.h;
              m.vy = 0;
              m.onGround = true;
            } else if (m.vy < 0) {
              m.y = (ty + 1) * TILE_SIZE;
              m.vy = 0;
              hitBlockFromBelow(w, tx, ty);
            }
          }
        }
      }

      // Moving platform landing
      for (const plat of w.platforms) {
        if (
          m.vy >= 0 &&
          m.x + m.w > plat.x + 2 &&
          m.x < plat.x + plat.w - 2 &&
          prevBottom <= plat.y + 8 &&
          m.y + m.h >= plat.y
        ) {
          m.y = plat.y - m.h;
          m.vy = 0;
          m.onGround = true;
          m.x += plat.vx;
        }
      }

      // Collect floating coins ('C')
      const cLeft = Math.floor(m.x / TILE_SIZE);
      const cRight = Math.floor((m.x + m.w) / TILE_SIZE);
      const cTop = Math.floor(m.y / TILE_SIZE);
      const cBot = Math.floor((m.y + m.h) / TILE_SIZE);
      for (let ty = cTop; ty <= cBot; ty++) {
        for (let tx = cLeft; tx <= cRight; tx++) {
          if (getTile(w, tx, ty) === "C") {
            w.grid[ty][tx] = ".";
            w.coins += 1;
            w.score += 100;
            marioAudio.coin();
            addPopup(w, tx * TILE_SIZE + 4, ty * TILE_SIZE - 8, "+100", "#FACC15");
            spawnParticles(w, tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, 6, "#FACC15", 2.5);
          }
        }
      }

      // Check Flagpole reach
      if (m.x + m.w >= w.flagpoleX && m.x <= w.flagpoleX + 16) {
        w.phase = "flagpole";
        w.phaseTimer = 115;
        const heightBonus = Math.max(200, Math.round((12 * TILE_SIZE - m.y) * 15));
        w.score += heightBonus;
        addPopup(w, m.x, m.y - 16, `+${heightBonus}`, "#4ADE80");
        marioAudio.stopBgm();
        marioAudio.flagpole();
        setPhase("flagpole");
        syncHud(w);
        return;
      }

      // Pit death
      if (m.y > CANVAS_H + 32) {
        triggerDeath(w);
        return;
      }

      // Walk animation
      if (m.onGround && Math.abs(m.vx) > 0.25) {
        m.walkCycle += Math.abs(m.vx) * 0.08;
      } else if (m.onGround) {
        m.walkCycle = 0;
      }

      // Smooth camera follow (never scroll backwards in classic Mario style, or gentle follow)
      const targetCam = m.x - CANVAS_W * 0.36;
      if (targetCam > w.cameraX) {
        w.cameraX = Math.min(w.widthPx - CANVAS_W, targetCam);
      }

      // Update Items
      for (let i = w.items.length - 1; i >= 0; i--) {
        const it = w.items[i];
        if (it.collected) {
          w.items.splice(i, 1);
          continue;
        }
        if (it.y > it.emergeY && it.vy < 0 && it.kind !== "star") {
          it.y -= 1.2;
          continue;
        }
        if (it.kind !== "flower") {
          it.vy = Math.min(9, it.vy + 0.35);
          it.x += it.vx;
          const itL = Math.floor(it.x / TILE_SIZE);
          const itR = Math.floor((it.x + it.w) / TILE_SIZE);
          const itT = Math.floor((it.y + 2) / TILE_SIZE);
          const itB = Math.floor((it.y + it.h - 2) / TILE_SIZE);
          for (let ty = itT; ty <= itB; ty++) {
            for (let tx = itL; tx <= itR; tx++) {
              if (isSolidTile(getTile(w, tx, ty))) {
                it.vx = -it.vx;
                it.x += it.vx * 2;
              }
            }
          }

          it.y += it.vy;
          const bTy = Math.floor((it.y + it.h) / TILE_SIZE);
          for (let tx = Math.floor((it.x + 2) / TILE_SIZE); tx <= Math.floor((it.x + it.w - 2) / TILE_SIZE); tx++) {
            if (isSolidTile(getTile(w, tx, bTy))) {
              it.y = bTy * TILE_SIZE - it.h;
              it.vy = it.kind === "star" ? -6.5 : 0;
            }
          }
        }

        // Collect item
        if (
          m.x < it.x + it.w &&
          m.x + m.w > it.x &&
          m.y < it.y + it.h &&
          m.y + m.h > it.y
        ) {
          it.collected = true;
          if (it.kind === "mushroom") {
            if (m.mode === "small") {
              m.mode = "big";
              const oldH = m.h;
              m.h = 42;
              m.y -= m.h - oldH;
            }
            w.score += 1000;
            marioAudio.powerup();
            addPopup(w, it.x, it.y - 10, "+1000", "#4ADE80");
          } else if (it.kind === "flower") {
            if (m.mode === "small") {
              const oldH = m.h;
              m.h = 42;
              m.y -= m.h - oldH;
            }
            m.mode = "fire";
            w.score += 1000;
            marioAudio.powerup();
            addPopup(w, it.x, it.y - 10, "FIRE!", "#FB923C");
          } else if (it.kind === "star") {
            m.starFrames = 480;
            w.score += 1000;
            marioAudio.powerup();
            addPopup(w, it.x, it.y - 10, "STAR!", "#FACC15");
          } else if (it.kind === "oneup") {
            w.lives += 1;
            marioAudio.oneUp();
            addPopup(w, it.x, it.y - 10, "1-UP", "#4ADE80");
          }
        }
      }

      // Update Fireballs
      for (let i = w.fireballs.length - 1; i >= 0; i--) {
        const fb = w.fireballs[i];
        fb.vy = Math.min(8, fb.vy + 0.4);
        fb.x += fb.vx;
        fb.y += fb.vy;

        const tx = Math.floor((fb.x + 5) / TILE_SIZE);
        const ty = Math.floor((fb.y + 5) / TILE_SIZE);
        const tyBot = Math.floor((fb.y + 10) / TILE_SIZE);

        if (isSolidTile(getTile(w, tx, tyBot)) && fb.vy > 0) {
          fb.y = tyBot * TILE_SIZE - 10;
          fb.vy = -5.5;
          fb.bounces++;
        } else if (isSolidTile(getTile(w, tx, ty))) {
          fb.dead = true;
          spawnParticles(w, fb.x, fb.y, 6, "#FB923C", 2.5);
        }

        // Hit enemies
        for (const en of w.enemies) {
          if (en.dead) continue;
          if (
            fb.x + 10 > en.x &&
            fb.x < en.x + en.w &&
            fb.y + 10 > en.y &&
            fb.y < en.y + en.h
          ) {
            en.dead = true;
            en.vy = -4.5;
            fb.dead = true;
            w.score += 200;
            marioAudio.stomp();
            addPopup(w, en.x, en.y - 8, "+200", "#FB923C");
            spawnParticles(w, en.x + en.w / 2, en.y + en.h / 2, 10, "#FB923C", 3.2);
            break;
          }
        }

        if (fb.dead || fb.x < w.cameraX - 40 || fb.x > w.cameraX + CANVAS_W + 40 || fb.y > CANVAS_H) {
          w.fireballs.splice(i, 1);
        }
      }

      // Update Enemies
      for (let i = w.enemies.length - 1; i >= 0; i--) {
        const en = w.enemies[i];
        if (!en.active) {
          if (en.x < w.cameraX + CANVAS_W + 120) {
            en.active = true;
          } else {
            continue;
          }
        }

        if (en.dead) {
          if (en.squishTimer > 0) {
            en.squishTimer--;
            if (en.squishTimer <= 0) w.enemies.splice(i, 1);
          } else {
            en.y += en.vy;
            en.vy += 0.35;
            if (en.y > CANVAS_H + 50) w.enemies.splice(i, 1);
          }
          continue;
        }

        if (en.shellCooldown && en.shellCooldown > 0) en.shellCooldown--;

        en.vy = Math.min(9, en.vy + 0.42);
        en.x += en.vx;

        // Enemy wall collision
        const eLeft = Math.floor(en.x / TILE_SIZE);
        const eRight = Math.floor((en.x + en.w - 0.1) / TILE_SIZE);
        const eTop = Math.floor((en.y + 2) / TILE_SIZE);
        const eBot = Math.floor((en.y + en.h - 2) / TILE_SIZE);
        for (let ty = eTop; ty <= eBot; ty++) {
          for (let tx = eLeft; tx <= eRight; tx++) {
            if (isSolidTile(getTile(w, tx, ty))) {
              if (en.vx > 0) {
                en.x = tx * TILE_SIZE - en.w;
                en.vx = -Math.abs(en.vx);
                en.facing = -1;
              } else if (en.vx < 0) {
                en.x = (tx + 1) * TILE_SIZE;
                en.vx = Math.abs(en.vx);
                en.facing = 1;
              }
            }
          }
        }

        en.y += en.vy;
        const ebTy = Math.floor((en.y + en.h) / TILE_SIZE);
        for (
          let tx = Math.floor((en.x + 2) / TILE_SIZE);
          tx <= Math.floor((en.x + en.w - 2) / TILE_SIZE);
          tx++
        ) {
          if (isSolidTile(getTile(w, tx, ebTy))) {
            en.y = ebTy * TILE_SIZE - en.h;
            en.vy = 0;
          }
        }

        if (en.y > CANVAS_H + 40) {
          w.enemies.splice(i, 1);
          continue;
        }

        // Sliding Koopa shell bowls over other enemies
        if (en.kind === "koopa" && en.shellState === "sliding") {
          for (const other of w.enemies) {
            if (other.id === en.id || other.dead) continue;
            if (
              en.x < other.x + other.w &&
              en.x + en.w > other.x &&
              en.y < other.y + other.h &&
              en.y + en.h > other.y
            ) {
              other.dead = true;
              other.vy = -5.5;
              w.score += 400;
              marioAudio.kick();
              addPopup(w, other.x, other.y - 8, "+400", "#38BDF8");
            }
          }
        }

        // Mario <-> Enemy Collision
        if (
          m.x + 2 < en.x + en.w &&
          m.x + m.w - 2 > en.x &&
          m.y + 2 < en.y + en.h &&
          m.y + m.h > en.y
        ) {
          if (m.starFrames > 0) {
            en.dead = true;
            en.vy = -5.5;
            w.score += 200;
            marioAudio.kick();
            addPopup(w, en.x, en.y - 8, "+200", "#FACC15");
            continue;
          }

          const isStomp = m.vy > 0 && prevBottom <= en.y + 16;

          if (en.kind === "koopa" && en.shellState === "shell") {
            if (en.shellCooldown && en.shellCooldown > 0) continue;
            const kickDir = m.x + m.w / 2 < en.x + en.w / 2 ? 1 : -1;
            en.shellState = "sliding";
            en.vx = kickDir * 5.6;
            en.shellCooldown = 14;
            marioAudio.kick();
            w.score += 200;
            if (isStomp) m.vy = -6.5;
            continue;
          }

          if (isStomp) {
            m.vy = -7.6;
            marioAudio.stomp();
            if (en.kind === "goomba") {
              en.dead = true;
              en.squishTimer = 22;
              w.score += 100;
              addPopup(w, en.x, en.y - 8, "+100");
            } else if (en.kind === "koopa") {
              en.shellState = "shell";
              en.vx = 0;
              en.h = 24;
              en.y += 6;
              en.shellCooldown = 12;
              w.score += 100;
              addPopup(w, en.x, en.y - 8, "+100");
            }
          } else {
            if (en.kind === "koopa" && en.shellState === "sliding" && en.shellCooldown && en.shellCooldown > 0) {
              continue;
            }
            hurtMario(w);
          }
        }
      }
    };

    const drawTile = (
      ctx: CanvasRenderingContext2D,
      ch: string,
      sx: number,
      sy: number,
      w: GameWorldState,
      tx: number,
      ty: number
    ) => {
      const bump = w.bumps.find((b) => b.tx === tx && b.ty === ty);
      const y = sy + (bump ? bump.offsetY : 0);
      const theme = w.level.theme;

      if (ch === "#") {
        ctx.fillStyle =
          theme === "underground"
            ? "#1E3A5F"
            : theme === "castle"
            ? "#4A4E69"
            : "#C84C0C";
        ctx.fillRect(sx, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle =
          theme === "underground"
            ? "#3B82F6"
            : theme === "castle"
            ? "#9A8C98"
            : "#F09050";
        ctx.fillRect(sx + 1, y + 1, TILE_SIZE - 2, 4);
        ctx.strokeStyle = "#111827";
        ctx.lineWidth = 1;
        ctx.strokeRect(sx + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
      } else if (ch === "B") {
        ctx.fillStyle = theme === "underground" ? "#1D4ED8" : "#B84010";
        ctx.fillRect(sx, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = theme === "underground" ? "#60A5FA" : "#E87038";
        ctx.fillRect(sx + 2, y + 2, 13, 12);
        ctx.fillRect(sx + 17, y + 2, 13, 12);
        ctx.fillRect(sx + 9, y + 17, 14, 12);
        ctx.fillStyle = "#111827";
        ctx.fillRect(sx, y + 15, TILE_SIZE, 2);
        ctx.fillRect(sx + 15, y, 2, 16);
        ctx.fillRect(sx + 7, y + 16, 2, 16);
        ctx.fillRect(sx + 24, y + 16, 2, 16);
      } else if (ch === "?" || ch === "M" || ch === "S" || ch === "1") {
        const pulse = Math.sin(w.tick * 0.1) > 0;
        ctx.fillStyle = pulse ? "#F59E0B" : "#D97706";
        ctx.fillRect(sx, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = "#78350F";
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        ctx.fillStyle = "#FEF3C7";
        ctx.font = "bold 20px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("?", sx + TILE_SIZE / 2, y + TILE_SIZE / 2 + 1);
      } else if (ch === "U") {
        ctx.fillStyle = "#6B4423";
        ctx.fillRect(sx, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = "#29180B";
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      } else if (ch === "X") {
        ctx.fillStyle = theme === "castle" ? "#64748B" : "#9A6432";
        ctx.fillRect(sx, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = "rgba(255,255,255,0.2)";
        ctx.fillRect(sx + 2, y + 2, TILE_SIZE - 4, 4);
        ctx.strokeStyle = "#1E293B";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
      } else if (ch === "T" || ch === "P") {
        ctx.fillStyle = "#00A800";
        ctx.fillRect(sx, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = "#78F828";
        ctx.fillRect(sx + 4, y, 6, TILE_SIZE);
        ctx.fillStyle = "#006800";
        ctx.fillRect(sx + TILE_SIZE - 6, y, 6, TILE_SIZE);
        if (ch === "T") {
          ctx.strokeStyle = "#052E16";
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
        }
      } else if (ch === "C") {
        const coinSprite = getCoinSprite(w.tick);
        ctx.drawImage(coinSprite, sx + 2, y + 2, 28, 28);
      }
    };

    const renderWorld = (ctx: CanvasRenderingContext2D, w: GameWorldState) => {
      ctx.imageSmoothingEnabled = false;

      // Sky Gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      skyGrad.addColorStop(0, w.level.skyTop);
      skyGrad.addColorStop(1, w.level.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Parallax Background Scenery
      if (w.level.theme === "overworld") {
        // Soft clouds
        ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
        for (let i = 0; i < 8; i++) {
          const cx = ((i * 280 - w.cameraX * 0.35) % (CANVAS_W + 240)) - 100;
          const cy = 50 + (i % 3) * 38;
          ctx.beginPath();
          ctx.arc(cx, cy, 18, 0, Math.PI * 2);
          ctx.arc(cx + 18, cy - 6, 22, 0, Math.PI * 2);
          ctx.arc(cx + 38, cy, 18, 0, Math.PI * 2);
          ctx.fill();
        }
        // Rolling hills
        ctx.fillStyle = "#2E9D3B";
        for (let i = 0; i < 6; i++) {
          const hx = ((i * 360 - w.cameraX * 0.5) % (CANVAS_W + 360)) - 120;
          ctx.beginPath();
          ctx.arc(hx, 12 * TILE_SIZE + 12, 75, Math.PI, 0);
          ctx.fill();
        }
      } else if (w.level.theme === "castle") {
        // Distant stars / embers
        ctx.fillStyle = "rgba(251, 146, 60, 0.45)";
        for (let i = 0; i < 24; i++) {
          const ex = ((i * 97 - w.cameraX * 0.2) % CANVAS_W + CANVAS_W) % CANVAS_W;
          const ey = ((i * 53 + w.tick * 0.4) % 300);
          ctx.fillRect(ex, 360 - ey, 3, 3);
        }
      }

      const startTx = Math.max(0, Math.floor(w.cameraX / TILE_SIZE));
      const endTx = Math.min(
        w.grid[0].length - 1,
        Math.ceil((w.cameraX + CANVAS_W) / TILE_SIZE)
      );

      // Draw Tiles
      for (let ty = 0; ty < w.grid.length; ty++) {
        for (let tx = startTx; tx <= endTx; tx++) {
          const ch = w.grid[ty][tx];
          if (ch === "." || ch === "F") continue;
          drawTile(ctx, ch, Math.round(tx * TILE_SIZE - w.cameraX), ty * TILE_SIZE, w, tx, ty);
        }
      }

      // Draw Moving Platforms
      for (const plat of w.platforms) {
        const px = Math.round(plat.x - w.cameraX);
        ctx.fillStyle = "#F59E0B";
        ctx.fillRect(px, plat.y, plat.w, plat.h);
        ctx.fillStyle = "#FEF3C7";
        ctx.fillRect(px + 2, plat.y + 2, plat.w - 4, 4);
        ctx.strokeStyle = "#78350F";
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 1, plat.y + 1, plat.w - 2, plat.h - 2);
      }

      // Draw Flagpole & Castle
      const poleScreenX = Math.round(w.flagpoleX - w.cameraX);
      if (poleScreenX > -100 && poleScreenX < CANVAS_W + 200) {
        ctx.fillStyle = "#E5E7EB";
        ctx.fillRect(poleScreenX + 2, 4 * TILE_SIZE, 5, 8 * TILE_SIZE);
        ctx.fillStyle = "#22C55E";
        ctx.beginPath();
        ctx.arc(poleScreenX + 4.5, 4 * TILE_SIZE, 7, 0, Math.PI * 2);
        ctx.fill();

        // Flag pennant
        ctx.fillStyle = "#EF4444";
        ctx.beginPath();
        ctx.moveTo(poleScreenX + 7, w.flagY);
        ctx.lineTo(poleScreenX + 38, w.flagY + 12);
        ctx.lineTo(poleScreenX + 7, w.flagY + 24);
        ctx.closePath();
        ctx.fill();

        // Pixel Castle
        const cx = Math.round(w.castleX - w.cameraX);
        const cy = 12 * TILE_SIZE - 96;
        ctx.fillStyle = "#B45309";
        ctx.fillRect(cx, cy + 28, 92, 68);
        ctx.fillRect(cx + 18, cy, 56, 28);
        // Battlements
        for (let b = 0; b < 5; b++) {
          ctx.fillRect(cx + b * 20, cy + 18, 12, 10);
        }
        // Castle Door
        ctx.fillStyle = "#111827";
        ctx.beginPath();
        ctx.arc(cx + 46, cy + 72, 14, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(cx + 32, cy + 72, 28, 24);
      }

      // Draw Items
      for (const it of w.items) {
        const ix = Math.round(it.x - w.cameraX);
        const sprite = getItemSprite(it.kind === "oneup" ? "mushroom" : it.kind);
        ctx.drawImage(sprite, ix, Math.round(it.y), it.w, it.h);
      }

      // Draw Enemies
      for (const en of w.enemies) {
        if (!en.active) continue;
        const ex = Math.round(en.x - w.cameraX);
        if (ex < -48 || ex > CANVAS_W + 48) continue;

        if (en.kind === "goomba") {
          const frame = en.squishTimer > 0 ? "squished" : ((Math.floor(w.tick / 10) % 2) as 0 | 1);
          const spr = getGoombaSprite(frame, w.level.theme === "underground");
          ctx.drawImage(spr, ex, Math.round(en.y), en.w, en.h);
        } else {
          const spr = getKoopaSprite(
            en.shellState === "walk" ? "walk" : "shell",
            en.facing
          );
          ctx.drawImage(spr, ex, Math.round(en.y), en.w, en.h);
        }
      }

      // Draw Fireballs
      for (const fb of w.fireballs) {
        const fx = Math.round(fb.x - w.cameraX);
        ctx.fillStyle = "#FB923C";
        ctx.beginPath();
        ctx.arc(fx + 5, fb.y + 5, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FEF08A";
        ctx.beginPath();
        ctx.arc(fx + 5, fb.y + 5, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Mario
      const m = w.mario;
      if (m.invulnFrames === 0 || Math.floor(w.tick / 3) % 2 === 0) {
        const frame = !m.onGround
          ? "jump"
          : Math.abs(m.vx) > 0.25
          ? Math.floor(m.walkCycle) % 2 === 0
            ? "walk1"
            : "walk2"
          : "idle";
        const starHue = m.starFrames > 0 && Math.floor(w.tick / 4) % 2 === 0;
        const mSprite = getMarioSprite(frame, m.facing, m.mode, starHue);
        const mx = Math.round(m.x - w.cameraX) - 4;
        ctx.drawImage(mSprite, mx, Math.round(m.y), m.w + 8, m.h);
      }

      // Draw Particles
      for (const p of w.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - w.cameraX), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Draw Floating Score Popups
      ctx.font = "bold 13px monospace";
      ctx.textAlign = "center";
      for (const pop of w.popups) {
        ctx.fillStyle = "#000000";
        ctx.fillText(pop.text, Math.round(pop.x - w.cameraX) + 1, Math.round(pop.y) + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, Math.round(pop.x - w.cameraX), Math.round(pop.y));
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      accumulator += dt;

      const w = worldRef.current;
      if (w) {
        while (accumulator >= FIXED_DT) {
          stepSimulation(w);
          accumulator -= FIXED_DT;
        }

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (ctx) {
          renderWorld(ctx, w);
        }

        hudSyncCounter++;
        if (hudSyncCounter % 12 === 0 && w.phase === "playing") {
          syncHud(w);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [syncHud]);

  const setTouchKey = (key: "left" | "right" | "jump" | "run", pressed: boolean) => {
    if (pressed && key === "jump" && !keysRef.current.jump) {
      keysRef.current.jumpJustPressed = true;
    }
    if (pressed && key === "run" && !keysRef.current.run) {
      keysRef.current.fireJustPressed = true;
    }
    keysRef.current[key] = pressed;
  };

  return (
    <div className="flex flex-col gap-5 w-full">
      <SectionHeading
        number="09"
        chapter="CHAPTER 09 — RETRO ARCADE"
        rightElement={
          <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-zinc-400">
            <IconTrophy className="w-4 h-4 text-amber-400" />
            <span>HI-SCORE {String(hud.highScore).padStart(6, "0")}</span>
          </div>
        }
      >
        <span className="text-[#3B82F6]">SUPER</span>{" "}
        <span className="text-white">MARIO</span>
      </SectionHeading>

      {/* Retro Arcade Cabinet Container */}
      <div
        ref={containerRef}
        tabIndex={0}
        onFocus={() => setIsFocused(true)}
        onBlur={() => {
          setIsFocused(false);
          keysRef.current.left = false;
          keysRef.current.right = false;
          keysRef.current.jump = false;
          keysRef.current.run = false;
        }}
        onClick={() => setIsFocused(true)}
        className="relative w-full max-w-5xl mx-auto rounded-2xl sm:rounded-3xl border border-zinc-800/90 bg-zinc-950/95 shadow-[0_20px_60px_rgba(0,0,0,0.85)] overflow-hidden outline-none focus:ring-2 focus:ring-cyan-500/50"
      >
        {/* Top Arcade HUD Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2.5 bg-zinc-900/90 border-b border-zinc-800 font-mono text-[11px] sm:text-xs">
          <div className="flex items-center gap-3 sm:gap-5 text-zinc-200">
            <div>
              <span className="text-zinc-500 mr-1.5">SCORE</span>
              <span className="font-bold text-white tabular-nums">
                {String(hud.score).padStart(6, "0")}
              </span>
            </div>
            <div>
              <span className="text-amber-400 mr-1">●</span>
              <span className="font-bold text-amber-300 tabular-nums">
                x{String(hud.coins).padStart(2, "0")}
              </span>
            </div>
            <div>
              <span className="text-zinc-500 mr-1.5">WORLD</span>
              <span className="font-bold text-cyan-400">{hud.worldLabel}</span>
            </div>
            <div className="hidden xs:block sm:block">
              <span className="text-zinc-500 mr-1.5">TIME</span>
              <span className="font-bold text-white tabular-nums">
                {String(hud.time).padStart(3, "0")}
              </span>
            </div>
            <div>
              <span className="text-rose-400 font-bold">
                {"♥".repeat(Math.max(0, hud.lives))}
              </span>
            </div>
          </div>

          {/* Arcade Utility Buttons */}
          <div className="flex items-center gap-1.5">
            {MARIO_LEVELS.map((lvl, idx) => (
              <button
                key={lvl.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  startNewGame(idx);
                }}
                className={`px-2 py-1 rounded text-[10px] font-bold transition-colors cursor-pointer ${
                  hud.worldLabel === lvl.worldLabel && phase !== "idle"
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                    : "bg-zinc-800/80 text-zinc-400 hover:text-white border border-zinc-700/60"
                }`}
                title={`Jump to World ${lvl.worldLabel}: ${lvl.name}`}
              >
                {lvl.worldLabel}
              </button>
            ))}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleMute();
              }}
              aria-label={muted ? "Unmute sound" : "Mute sound"}
              title={muted ? "Unmute (M)" : "Mute (M)"}
              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
            >
              {muted ? <IconVolumeOff className="w-4 h-4" /> : <IconVolume className="w-4 h-4" />}
            </button>

            {phase === "playing" || phase === "paused" ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePause();
                }}
                aria-label={phase === "paused" ? "Resume" : "Pause"}
                title="Pause (P)"
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
              >
                {phase === "paused" ? (
                  <IconPlayerPlay className="w-4 h-4 text-emerald-400" />
                ) : (
                  <IconPlayerPause className="w-4 h-4" />
                )}
              </button>
            ) : null}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                startNewGame(0);
              }}
              aria-label="Restart game"
              title="Restart (R)"
              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
            >
              <IconRefresh className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleFullscreen();
              }}
              aria-label="Toggle fullscreen"
              title="Fullscreen"
              className="hidden sm:inline-flex p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
            >
              {isFullscreen ? (
                <IconMinimize className="w-4 h-4" />
              ) : (
                <IconMaximize className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Game Screen Viewport */}
        <div className="relative w-full aspect-[16/9] bg-black select-none">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="w-full h-full block [image-rendering:pixelated]"
          />

          {/* Optional Subtle CRT Scanlines */}
          {crtScanlines && (
            <div
              className="pointer-events-none absolute inset-0 opacity-15"
              style={{
                background:
                  "repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(0,0,0,0.65) 2px, rgba(0,0,0,0.65) 4px)",
              }}
            />
          )}

          {/* Start / Idle Overlay */}
          {phase === "idle" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-[2px] p-4 text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/20 border border-red-500/40 text-red-300 text-[11px] font-mono uppercase tracking-widest mb-3">
                3 Worlds • Power-Ups • 60 FPS
              </div>
              <h3 className="font-[family-name:var(--font-anton)] text-4xl sm:text-6xl tracking-wide text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
                SUPER <span className="text-red-500">MARIO</span> BROS
              </h3>
              <p className="text-xs sm:text-sm text-zinc-300 max-w-md mt-2 mb-5 font-mono">
                Stomp Goombas, kick Koopa shells, smash bricks, grab Fire Flowers &amp; reach the Flagpole!
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  startNewGame(0);
                }}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-red-600 hover:bg-red-500 text-white font-bold text-sm sm:text-base shadow-[0_0_25px_rgba(239,68,68,0.5)] hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <IconPlayerPlay className="w-5 h-5 fill-current" />
                <span>INSERT COIN &amp; PLAY</span>
              </button>
            </div>
          )}

          {/* Paused Overlay */}
          {phase === "paused" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 backdrop-blur-xs p-4 text-center">
              <h3 className="font-[family-name:var(--font-anton)] text-4xl sm:text-5xl text-white tracking-wider mb-4">
                PAUSED
              </h3>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePause();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-sm transition-all cursor-pointer"
              >
                <IconPlayerPlay className="w-4 h-4 fill-current" />
                <span>RESUME</span>
              </button>
            </div>
          )}

          {/* Stage Clear Transition */}
          {phase === "stage_clear" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-xs p-4 text-center">
              <span className="text-xs font-mono text-emerald-400 uppercase tracking-widest mb-1">
                Course Clear!
              </span>
              <h3 className="font-[family-name:var(--font-anton)] text-4xl sm:text-5xl text-white tracking-wide">
                LOADING NEXT WORLD...
              </h3>
            </div>
          )}

          {/* Game Over / Victory Overlay */}
          {(phase === "gameover" || phase === "victory") && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 backdrop-blur-xs p-4 text-center">
              <span
                className={`text-xs font-mono uppercase tracking-widest mb-1 ${
                  phase === "victory" ? "text-amber-400" : "text-red-400"
                }`}
              >
                {phase === "victory" ? "Thank You Mario! All 3 Worlds Cleared!" : "Out of Lives"}
              </span>
              <h3 className="font-[family-name:var(--font-anton)] text-4xl sm:text-6xl text-white tracking-wide mb-2">
                {phase === "victory" ? "VICTORY!" : "GAME OVER"}
              </h3>
              <p className="font-mono text-sm text-zinc-300 mb-5">
                Final Score:{" "}
                <span className="text-amber-400 font-bold">{hud.score}</span> • Coins:{" "}
                <span className="text-amber-300 font-bold">{hud.coins}</span>
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  startNewGame(0);
                }}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-red-600 hover:bg-red-500 text-white font-bold text-sm shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <IconRefresh className="w-4 h-4" />
                <span>PLAY AGAIN</span>
              </button>
            </div>
          )}
        </div>

        {/* Bottom Controls Bar (Desktop Legend + Mobile Touch Gamepad) */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-zinc-900/90 border-t border-zinc-800 text-xs font-mono text-zinc-400">
          {/* Desktop Keyboard Legend */}
          <div className="hidden md:flex items-center gap-4 flex-wrap">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200 border border-zinc-700">
                ← → / A D
              </kbd>{" "}
              Move
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200 border border-zinc-700">
                Space / W / ↑
              </kbd>{" "}
              Jump
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200 border border-zinc-700">
                Shift / X
              </kbd>{" "}
              Sprint &amp; Fireball
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200 border border-zinc-700">
                P
              </kbd>{" "}
              Pause
            </span>
          </div>

          {/* Mobile / Touch Arcade Pad */}
          <div className="flex md:hidden items-center justify-between w-full gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => setTouchKey("left", true)}
                onPointerUp={() => setTouchKey("left", false)}
                onPointerLeave={() => setTouchKey("left", false)}
                onPointerCancel={() => setTouchKey("left", false)}
                aria-label="Move left"
                className="h-12 w-12 rounded-xl bg-zinc-800 active:bg-zinc-700 border border-zinc-700 flex items-center justify-center text-white touch-none"
              >
                <IconArrowLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onPointerDown={() => setTouchKey("right", true)}
                onPointerUp={() => setTouchKey("right", false)}
                onPointerLeave={() => setTouchKey("right", false)}
                onPointerCancel={() => setTouchKey("right", false)}
                aria-label="Move right"
                className="h-12 w-12 rounded-xl bg-zinc-800 active:bg-zinc-700 border border-zinc-700 flex items-center justify-center text-white touch-none"
              >
                <IconArrowRight className="w-6 h-6" />
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onPointerDown={() => setTouchKey("run", true)}
                onPointerUp={() => setTouchKey("run", false)}
                onPointerLeave={() => setTouchKey("run", false)}
                onPointerCancel={() => setTouchKey("run", false)}
                aria-label="Sprint or Fireball"
                className="h-12 px-4 rounded-full bg-amber-600/80 active:bg-amber-500 text-white font-bold flex items-center gap-1 touch-none"
              >
                <IconFlame className="w-4 h-4" />
                <span>FIRE</span>
              </button>
              <button
                type="button"
                onPointerDown={() => setTouchKey("jump", true)}
                onPointerUp={() => setTouchKey("jump", false)}
                onPointerLeave={() => setTouchKey("jump", false)}
                onPointerCancel={() => setTouchKey("jump", false)}
                aria-label="Jump"
                className="h-12 px-5 rounded-full bg-red-600 active:bg-red-500 text-white font-bold flex items-center gap-1 touch-none"
              >
                <IconArrowUp className="w-5 h-5" />
                <span>JUMP</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCrtScanlines((s) => !s)}
              className="text-[11px] px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
            >
              CRT: {crtScanlines ? "ON" : "OFF"}
            </button>
            <span className="text-[11px] text-zinc-500 hidden sm:inline">
              {hud.levelName}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
