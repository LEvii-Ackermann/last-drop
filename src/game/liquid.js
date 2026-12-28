// Flat, gravity-level water inside any container polygon (screen y points down).
const clipBelow = (poly, s) => poly.flatMap((p, i) => {
  const q = poly[(i + 1) % poly.length];
  const out = p[1] >= s ? [p] : [];
  if ((p[1] >= s) !== (q[1] >= s)) out.push([p[0] + ((q[0] - p[0]) * (s - p[1])) / (q[1] - p[1]), s]);
  return out;
});
const area = (poly) => Math.abs(poly.reduce((sum, [x, y], i) => {
  const [u, v] = poly[(i + 1) % poly.length];
  return sum + x * v - u * y;
}, 0)) / 2;

export function liquid(poly, fraction) {
  const ys = poly.map((p) => p[1]);
  let top = Math.min(...ys), bottom = Math.max(...ys);
  const target = area(poly) * Math.max(0, Math.min(1, fraction));
  for (let i = 0; i < 24; i++) {
    const mid = (top + bottom) / 2;
    if (area(clipBelow(poly, mid)) > target) top = mid; else bottom = mid;
  }
  const shape = fraction > 0 ? clipBelow(poly, bottom) : [];
  const xs = shape.filter((p) => Math.abs(p[1] - bottom) < 0.1).map((p) => p[0]);
  return { y: bottom, d: shape.length ? `M${shape.join('L')}Z` : '', left: Math.min(...xs), right: Math.max(...xs) };
}
