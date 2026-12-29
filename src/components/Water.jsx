import { useId } from 'react';

const PALETTES = {
  blue: {
    top: '#4DA9FF',
    mid: '#1D74D1',
    deep: '#082A5B',
    abyss: '#04142E',
    glow: '#58B6FF',
    meniscusTop: '#B5E2FF',
    meniscusRim: '#5FB8FF',
    meniscusBack: '#155499',
  },
  silver: {
    top: '#B8CAD9',
    mid: '#7A90A3',
    deep: '#3D5062',
    abyss: '#1D2935',
    glow: '#CFE0EE',
    meniscusTop: '#E4EEF6',
    meniscusRim: '#A7C0D4',
    meniscusBack: '#465A6C',
  },
};

export default function Water({ body, color, variant = 'blue', active = false, clipPath }) {
  const uid = useId().replace(/:/g, '');
  if (!body?.d) return null;

  const isSilver = variant === 'silver' || (typeof color === 'string' && color.toLowerCase().includes('8fa3'));
  const p = isSilver ? PALETTES.silver : PALETTES.blue;

  const cx = (body.left + body.right) / 2;
  const rx = Math.max(0.5, (body.right - body.left) / 2);
  const ry = Math.max(1.8, Math.min(4.8, rx * 0.135));
  const surfaceClass = active ? 'surface-active' : 'surface';

  const gradId = `w-grad-${uid}`;
  const glowId = `w-glow-${uid}`;
  const bandId = `w-band-${uid}`;
  const surfId = `w-surf-${uid}`;
  const clipId = `w-clip-${uid}`;

  return (
    <g clipPath={clipPath}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.top} stopOpacity="0.92" />
          <stop offset="28%" stopColor={p.mid} stopOpacity="0.86" />
          <stop offset="72%" stopColor={p.deep} stopOpacity="0.92" />
          <stop offset="100%" stopColor={p.abyss} stopOpacity="0.96" />
        </linearGradient>

        <radialGradient id={glowId} cx="46%" cy="38%" r="58%">
          <stop offset="0%" stopColor={p.glow} stopOpacity="0.52" />
          <stop offset="55%" stopColor={p.mid} stopOpacity="0.16" />
          <stop offset="100%" stopColor={p.abyss} stopOpacity="0" />
        </radialGradient>

        <linearGradient id={bandId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="16%" stopColor={p.glow} stopOpacity="0.06" />
          <stop offset="48%" stopColor="#000000" stopOpacity="0.14" />
          <stop offset="80%" stopColor={p.mid} stopOpacity="0.08" />
          <stop offset="100%" stopColor={p.glow} stopOpacity="0.34" />
        </linearGradient>

        <linearGradient id={surfId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={p.meniscusTop} stopOpacity="0.72" />
          <stop offset="45%" stopColor={p.meniscusRim} stopOpacity="0.9" />
          <stop offset="100%" stopColor="#E6F4FF" stopOpacity="0.78" />
        </linearGradient>

        <clipPath id={clipId}>
          <path d={body.d} />
        </clipPath>
      </defs>

      {/* Main translucent liquid volume */}
      <path d={body.d} fill={`url(#${gradId})`} />

      {/* Internal backlight scatter & cylindrical edge shading */}
      <g clipPath={`url(#${clipId})`}>
        <rect x={cx - rx * 1.4} y={body.y - 4} width={rx * 2.8} height={240} fill={`url(#${glowId})`} />
        <rect x={cx - rx * 1.4} y={body.y - 4} width={rx * 2.8} height={240} fill={`url(#${bandId})`} />
        {/* Subsurface light refraction ribbon directly under meniscus */}
        <ellipse cx={cx} cy={body.y + 3} rx={rx * 0.96} ry={ry * 1.35} fill={p.glow} opacity="0.26" />
        {/* Subtle left internal caustic stripe */}
        <rect x={cx - rx * 0.62} y={body.y + 4} width={Math.max(2.2, rx * 0.12)} height={200} rx="2" fill={p.glow} opacity="0.18" />
      </g>

      {/* Crisp water meniscus & elliptical top surface */}
      <g className={surfaceClass}>
        {/* Back meniscus arc */}
        <ellipse cx={cx} cy={body.y} rx={rx} ry={ry} fill={`url(#${surfId})`} opacity="0.58" />
        {/* Inner top liquid plane */}
        <ellipse cx={cx} cy={body.y + 0.4} rx={rx * 0.94} ry={ry * 0.78} fill={p.top} opacity="0.46" />
        {/* Bright front meniscus specular rim */}
        <path
          d={`M ${cx - rx} ${body.y} A ${rx} ${ry} 0 0 0 ${cx + rx} ${body.y}`}
          fill="none"
          stroke={p.meniscusTop}
          strokeWidth="1.45"
          strokeOpacity="0.92"
        />
        {/* Faint rear edge line */}
        <path
          d={`M ${cx - rx * 0.96} ${body.y} A ${rx * 0.96} ${ry * 0.9} 0 0 1 ${cx + rx * 0.96} ${body.y}`}
          fill="none"
          stroke={p.meniscusBack}
          strokeWidth="0.9"
          strokeOpacity="0.7"
        />
        {/* Narrow crisp surface glint */}
        <path
          d={`M ${cx - rx * 0.56} ${body.y + ry * 0.6} Q ${cx - rx * 0.12} ${body.y + ry * 1.05} ${cx + rx * 0.28} ${body.y + ry * 0.78}`}
          fill="none"
          stroke="#F0F8FF"
          strokeWidth="1.15"
          strokeLinecap="round"
          strokeOpacity="0.78"
        />
      </g>
    </g>
  );
}
