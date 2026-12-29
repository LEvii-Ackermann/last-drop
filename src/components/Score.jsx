export default function Score({ name, score, target, color, variant }) {
  const isSilver = variant === 'silver' || (typeof color === 'string' && color.toLowerCase() !== '#3ee6e0' && color.toLowerCase() !== '#258ceb');
  const dotStyle = (filled) => {
    if (!filled) return undefined;
    if (isSilver) {
      return {
        background: 'radial-gradient(circle at 35% 30%, #DCE8F2 0%, #9BB2C4 62%, #607485 100%)',
        borderColor: '#C2D5E6',
        boxShadow: '0 0 8px rgba(167, 196, 217, 0.35)',
      };
    }
    return {
      background: 'radial-gradient(circle at 35% 30%, #8FD1FF 0%, #258CEB 65%, #1154A3 100%)',
      borderColor: '#72C2FF',
      boxShadow: '0 0 10px rgba(37, 140, 235, 0.6)',
    };
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <span className="max-w-[7.5rem] truncate text-[0.72rem] font-semibold tracking-[0.16em] text-ink uppercase">
        {name}
      </span>
      <span className="flex items-center gap-1.5" role="img" aria-label={`${name}: ${score} of ${target}`}>
        {Array.from({ length: target }, (_, i) => (
          <i
            key={i}
            className="size-2.5 rounded-full border border-[#A7C4D9]/35 transition-all duration-300"
            style={dotStyle(i < score)}
          />
        ))}
      </span>
    </div>
  );
}
