export default function Water({ body, color }) {
  if (!body.d) return null;
  return (
    <g>
      <path d={body.d} fill={color} opacity="0.78" />
      <ellipse className="surface" cx={(body.left + body.right) / 2} cy={body.y} rx={(body.right - body.left) / 2} ry="3" fill="#c9fbff" opacity="0.65" />
    </g>
  );
}
