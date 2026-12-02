"use client";

type Palette = Record<string, string>;

const PALETTE: Palette = {
  ".": "",
  // Mario colors
  R: "#E52521", // Red cap/shirt
  S: "#FBD000", // Gold/yellow buttons & coins
  F: "#FFCC99", // Skin
  B: "#6B3E11", // Brown hair/boots
  O: "#049CD8", // Blue overalls
  W: "#FFFFFF", // White (Fire Mario / eyes / clouds)
  K: "#111111", // Black outlines/eyes
  // Enemy colors
  G: "#C84C0C", // Goomba brown
  T: "#FCE0B0", // Tan
  K2: "#00A800", // Koopa green
  L: "#94E832", // Light green
  // World colors
  C: "#F8B800", // Coin / Question block gold
  D: "#A86000", // Dark gold / brick shadow
  P: "#00B800", // Pipe green
  Q: "#78F828", // Pipe highlight
  E: "#006800", // Pipe shadow
  M: "#D85020", // Brick terracotta
  N: "#802000", // Brick mortar
};

// 16x16 Small Mario (Idle, Walk1, Walk2, Jump, Skid)
const MARIO_SMALL_IDLE = [
  "....RRRRR.......",
  "...RRRRRRRRR....",
  "...BBBFFKF......",
  "..BFBFFFKFFF....",
  "..BFBBFFFKFFF...",
  "..BBFFFFBBBB....",
  "....FFFFFFF.....",
  "...RRRROORRR....",
  "..RRRRROOORRRR..",
  "..FFRRROOORRFF..",
  "..FF.OOOOOO.FF..",
  ".....OOOOOO.....",
  "....OOO..OOO....",
  "...BBB....BBB...",
  "..BBBB....BBBB..",
  "................",
];

const MARIO_SMALL_WALK1 = [
  "....RRRRR.......",
  "...RRRRRRRRR....",
  "...BBBFFKF......",
  "..BFBFFFKFFF....",
  "..BFBBFFFKFFF...",
  "..BBFFFFBBBB....",
  "....FFFFFFF.....",
  "...RRROORRR.....",
  "..RRRROOORRRR...",
  "..FF.OOOOO.FF...",
  ".....OOOOOO.....",
  "....OOOOOOOO....",
  "...OOO....OOO...",
  "..BBB......BBB..",
  "...........BBB..",
  "................",
];

const MARIO_SMALL_WALK2 = [
  "....RRRRR.......",
  "...RRRRRRRRR....",
  "...BBBFFKF......",
  "..BFBFFFKFFF....",
  "..BFBBFFFKFFF...",
  "..BBFFFFBBBB....",
  "....FFFFFFF.....",
  "....RRROORR.....",
  "...RRRROOORRR...",
  "...FFOOOOOOFF...",
  "....OOOOOOOO....",
  ".....OOOOOO.....",
  ".....OOO.OOO....",
  "....BBB...BBB...",
  "....BBBB........",
  "................",
];

const MARIO_SMALL_JUMP = [
  ".............FF.",
  "....RRRRR...FFF.",
  "...RRRRRRRRRFF..",
  "...BBBFFKFFF....",
  "..BFBFFFKFFF....",
  "..BFBBFFFKFFF...",
  "..BBFFFFBBBB....",
  "....FFFFFFF.....",
  "..RRRRROORRRR...",
  ".FFRRRROOORRR...",
  ".FF..OOOOOOO....",
  "....OOOOOOOO....",
  "...OOO....OOO...",
  "..BBB......BBB..",
  "..BBB...........",
  "................",
];

const GOOMBA_1 = [
  "......GGGG......",
  "....GGGGGGGG....",
  "...GGGGGGGGGG...",
  "..GGGGGGGGGGGG..",
  ".GGKKGGGGGGKKGG.",
  ".GGKWKGGGGKWKGG.",
  ".GGKWKGGGGKWKGG.",
  ".GGGGGGGGGGGGGG.",
  "..GGGTTTTTTGGG..",
  "....TTTTTTTT....",
  "....TTTTTTTT....",
  "...TTTTTTTTTT...",
  "..KKKK....KKKK..",
  ".KKKKK....KKKKK.",
  ".KKKK......KKKK.",
  "................",
];

const GOOMBA_2 = [
  "......GGGG......",
  "....GGGGGGGG....",
  "...GGGGGGGGGG...",
  "..GGGGGGGGGGGG..",
  ".GGKKGGGGGGKKGG.",
  ".GGKWKGGGGKWKGG.",
  ".GGKWKGGGGKWKGG.",
  ".GGGGGGGGGGGGGG.",
  "..GGGTTTTTTGGG..",
  "....TTTTTTTT....",
  "....TTTTTTTT....",
  "...TTTTTTTTTT...",
  "...KKKK..KKKK...",
  "..KKKKK..KKKK...",
  "..........KKKK..",
  "................",
];

const GOOMBA_SQUISHED = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "..GGGGGGGGGGGG..",
  ".GGKKGGGGGGKKGG.",
  ".GGGGTTTTTTGGGG.",
  ".GGGTTTTTTTTGGG.",
  "..KKKKKKKKKKKK..",
  "................",
  "................",
];

const KOOPA_1 = [
  ".......PP.......",
  "......PPPP......",
  ".....PPWKPP.....",
  ".....PPWKPP.....",
  "......PPPP......",
  "....TTTTPPP.....",
  "...TTPPPPPP.....",
  "..TTPPPLLLPP....",
  "..TPPPPLLLPPP...",
  "..TPPPPLLLPPP...",
  "..TPPPPPPPPPP...",
  "...TTTTTTTTTT...",
  "....TTT..TTT....",
  "...CCC....CCC...",
  "..CCCC....CCCC..",
  "................",
];

const KOOPA_SHELL = [
  "................",
  "................",
  "................",
  "................",
  ".....PPPPPP.....",
  "...PPPLLLLPPP...",
  "..PPPLLLLLLPPP..",
  "..PPLLLLLLLLPP..",
  ".PPPLLLLLLLLPPP.",
  ".PPPPPPPPPPPPPP.",
  ".TTTTTTTTTTTTTT.",
  "..TTTTTTTTTTTT..",
  "...KKKKKKKKKK...",
  "................",
  "................",
  "................",
];

const MUSHROOM = [
  ".....RRRRRR.....",
  "...RRRRRRRRRR...",
  "..RRWWWRRWWWRR..",
  ".RRWWWWRRWWWWRR.",
  ".RRWWWWRRWWWWRR.",
  ".RRRRWWWRRWWWRR.",
  "RRRRRRRRRRRRRRRR",
  "RRRRWWWWWWWWWRRR",
  "WWWWWWWWWWWWWWWW",
  "..TTTTTTTTTTTT..",
  "..TTTKKTTKKTTT..",
  "..TTTKKTTKKTTT..",
  "..TTTTTTTTTTTT..",
  "...TTTTTTTTTT...",
  "....TTTTTTTT....",
  "................",
];

const FIRE_FLOWER = [
  ".....RRRRRR.....",
  "...RRCCCCCCRR...",
  "..RCCWWWWWWCCR..",
  "..RCWWKKKKWWCR..",
  "..RCWWKKKKWWCR..",
  "..RCCWWWWWWCCR..",
  "...RRCCCCCCRR...",
  ".....RRRRRR.....",
  ".......PP.......",
  "..PPP..PP..PPP..",
  ".PPQPP.PP.PPQPP.",
  ".PPQPPPPPPPPQPP.",
  "..PPPPPPPPPPPP..",
  "....PPPPPPPP....",
  "......PPPP......",
  "................",
];

const STAR_SPRITE = [
  ".......CC.......",
  ".......CC.......",
  "......CCCC......",
  "......CCCC......",
  ".CCCCCCCCCCCCCC.",
  "..CCCCCCCCCCCC..",
  "...CCCKCCKCCC...",
  "...CCCKCCKCCC...",
  "....CCCCCCCC....",
  "...CCCCCCCCCC...",
  "...CCCC..CCCC...",
  "..CCCC....CCCC..",
  "..CC........CC..",
  "................",
  "................",
  "................",
];

const COIN_1 = [
  ".....CCCCCC.....",
  "...CCCSSSSCCC...",
  "..CCSSDDDDSSCC..",
  "..CSSDCCCCDSSC..",
  ".CCSDCCSSCCDSCC.",
  ".CCSDCCSSCCDSCC.",
  ".CCSDCCSSCCDSCC.",
  ".CCSDCCSSCCDSCC.",
  ".CCSDCCSSCCDSCC.",
  ".CCSDCCSSCCDSCC.",
  "..CSSDCCCCDSSC..",
  "..CCSSDDDDSSCC..",
  "...CCCSSSSCCC...",
  ".....CCCCCC.....",
  "................",
  "................",
];

const COIN_2 = [
  "......CCCC......",
  ".....CCSSCC.....",
  "....CCSDDSCC....",
  "....CSDCCDSC....",
  "....CSDCCDSC....",
  "....CSDCCDSC....",
  "....CSDCCDSC....",
  "....CSDCCDSC....",
  "....CSDCCDSC....",
  "....CSDCCDSC....",
  "....CCSDDSCC....",
  ".....CCSSCC.....",
  "......CCCC......",
  "................",
  "................",
  "................",
];

const COIN_3 = [
  ".......CC.......",
  "......CSCC......",
  "......CSDC......",
  "......CSDC......",
  "......CSDC......",
  "......CSDC......",
  "......CSDC......",
  "......CSDC......",
  "......CSDC......",
  "......CSDC......",
  "......CSDC......",
  "......CSCC......",
  ".......CC.......",
  "................",
  "................",
  "................",
];

const spriteCache = new Map<string, HTMLCanvasElement>();

function buildSpriteCanvas(
  key: string,
  rows: string[],
  scale = 2,
  flipX = false,
  overrides?: Record<string, string>
): HTMLCanvasElement {
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const h = rows.length;
  const w = rows[0].length;
  const canvas = document.createElement("canvas");
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === ".") continue;
      const color = overrides?.[ch] ?? PALETTE[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      const drawX = flipX ? w - 1 - x : x;
      ctx.fillRect(drawX * scale, y * scale, scale, scale);
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

export function getMarioSprite(
  frame: "idle" | "walk1" | "walk2" | "jump",
  facing: 1 | -1,
  mode: "small" | "big" | "fire",
  starHue = false
): HTMLCanvasElement {
  const rows =
    frame === "jump"
      ? MARIO_SMALL_JUMP
      : frame === "walk1"
      ? MARIO_SMALL_WALK1
      : frame === "walk2"
      ? MARIO_SMALL_WALK2
      : MARIO_SMALL_IDLE;

  const overrides: Record<string, string> | undefined = starHue
    ? { R: "#FACC15", O: "#EC4899", B: "#22D3EE" }
    : mode === "fire"
    ? { R: "#FFFFFF", O: "#E52521" }
    : undefined;

  const key = `mario_${frame}_${facing}_${mode}_${starHue ? "star" : "std"}`;
  return buildSpriteCanvas(key, rows, 2, facing === -1, overrides);
}

export function getGoombaSprite(
  frame: 0 | 1 | "squished",
  underground = false
): HTMLCanvasElement {
  const rows =
    frame === "squished" ? GOOMBA_SQUISHED : frame === 0 ? GOOMBA_1 : GOOMBA_2;
  const overrides = underground ? { G: "#147488", T: "#9CE8E8" } : undefined;
  return buildSpriteCanvas(
    `goomba_${frame}_${underground ? "ug" : "ow"}`,
    rows,
    2,
    false,
    overrides
  );
}

export function getKoopaSprite(
  type: "walk" | "shell",
  facing: 1 | -1
): HTMLCanvasElement {
  const rows = type === "shell" ? KOOPA_SHELL : KOOPA_1;
  return buildSpriteCanvas(
    `koopa_${type}_${facing}`,
    rows,
    2,
    facing === -1
  );
}

export function getItemSprite(
  type: "mushroom" | "flower" | "star"
): HTMLCanvasElement {
  const rows =
    type === "mushroom"
      ? MUSHROOM
      : type === "flower"
      ? FIRE_FLOWER
      : STAR_SPRITE;
  return buildSpriteCanvas(`item_${type}`, rows, 2);
}

export function getCoinSprite(animTick: number): HTMLCanvasElement {
  const phase = Math.floor(animTick / 8) % 4;
  const rows =
    phase === 0 ? COIN_1 : phase === 1 ? COIN_2 : phase === 2 ? COIN_3 : COIN_2;
  return buildSpriteCanvas(`coin_${phase}`, rows, 2);
}
