export default function Score({ name, score, target, color }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-sm font-semibold">{name}</span>
      <span className="flex gap-1.5" role="img" aria-label={`${name}: ${score} of ${target}`}>
        {Array.from({ length: target }, (_, i) => (
          <i key={i} className="size-3 rounded-full border border-white/30" style={i < score ? { background: color, borderColor: color } : undefined} />
        ))}
      </span>
    </div>
  );
}
