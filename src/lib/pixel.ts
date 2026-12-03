// Shared pixel-art sprites (the ninja), baked once into small canvases and scaled up with nearest-neighbour.
export const PALETTE: Record<string, string> = {
  k: "#07080d", N: "#23283a", n: "#3a4160", S: "#f0c29a", R: "#e0484f", m: "#9aa6bd", w: "#f4efe2",
};

export const NINJA_BODY = [
  "................",
  ".....kkkkkk.....",
  "....kNNNNNNk....",
  "...kNNNNNNNNk...",
  "RRRkmmmmmmmmk...",
  "..RkNNNSSSSSk...",
  "...kNNNSkSkSk...",
  "...kNNNNNNNNk...",
  "....kNNNNNNk....",
  "...kkRRRRRRkk...",
  "..kNNNNNNNNNNk..",
  "..kNnNNNNNNnNk..",
  "...kNNNNNNNNk...",
  "...knnnnnnnnk...",
];
export const NINJA_LEGS = [["...kNNk..kNNk...", "...kkkk..kkkk..."], ["....kNNkkNNk....", "....kkkk.kkkk..."]];

/** Rasterise rows of palette letters ('.' = transparent) into a canvas. */
export function bake(rows: string[], flip = false, palette = PALETTE) {
  const c = document.createElement("canvas");
  c.width = rows[0].length; c.height = rows.length;
  const x = c.getContext("2d")!;
  rows.forEach((r, j) => [...(flip ? [...r].reverse().join("") : r)].forEach((ch, i) => {
    if (palette[ch]) { x.fillStyle = palette[ch]; x.fillRect(i, j, 1, 1); }
  }));
  return c;
}

/** The ninja facing right (or left), walk frame 0 or 1. */
export const ninjaSprite = (frame: 0 | 1, flip = false) => bake([...NINJA_BODY, ...NINJA_LEGS[frame]], flip);
