// Diverging color scale for displacement: negative (compressed) -> blue, positive (stretched) -> coral.
const NEG: [number, number, number] = [90, 150, 255];
const MID: [number, number, number] = [210, 214, 224];
const POS: [number, number, number] = [255, 110, 96];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function divergingColor(t: number): string {
  const c = Math.max(-1, Math.min(1, t));
  const from = c < 0 ? NEG : POS;
  const k = Math.abs(c);
  const r = lerp(MID[0], from[0], k) | 0;
  const g = lerp(MID[1], from[1], k) | 0;
  const b = lerp(MID[2], from[2], k) | 0;
  return `rgb(${r}, ${g}, ${b})`;
}
