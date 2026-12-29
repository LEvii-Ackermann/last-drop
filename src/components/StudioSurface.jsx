import { useId } from 'react';

// Subtle water droplets resting on the matte dark slate studio surface
const SURFACE_DROPLETS = [
  { x: 64, y: 292, rx: 10, ry: 2.8, op: 0.68 },
  { x: 84, y: 299, rx: 6.5, ry: 2.0, op: 0.6 },
  { x: 48, y: 304, rx: 4.2, ry: 1.3, op: 0.48 },
  { x: 100, y: 309, rx: 3.4, ry: 1.1, op: 0.44 },
  { x: 196, y: 306, rx: 4.8, ry: 1.3, op: 0.4 },
  { x: 214, y: 299, rx: 2.8, ry: 0.9, op: 0.36 },
];

export default function StudioSurface({
  groundY = 300,
  bottleX = 140,
  glassX = 278,
  bottleFill = 0.5,
  glassFill = 0,
  glassVariant = 'blue',
  showDroplets = true,
  width = 420,
  x0 = 0,
}) {
  const uid = useId().replace(/:/g, '');
  const horizonY = groundY - 46;
  const isSilverGlass = glassVariant === 'silver';

  const bgGlowId = `st-bg-${uid}`;
  const slateId = `st-sl-${uid}`;
  const horizonRimId = `st-hr-${uid}`;
  const bottleCausticId = `st-bc-${uid}`;
  const glassCausticId = `st-gc-${uid}`;
  const reflFadeId = `st-rf-${uid}`;
  const noiseId = `st-nz-${uid}`;
  const surfaceClipId = `st-sc-${uid}`;

  const safeBottleFill = Math.max(0, Math.min(1, bottleFill));
  const safeGlassFill = Math.max(0, Math.min(1, glassFill));

  return (
    <g aria-hidden="true">
      <defs>
        {/* Subtle studio backlight halo behind bottle & glass */}
        <radialGradient id={bgGlowId} cx="50%" cy="48%" r="52%">
          <stop offset="0%" stopColor="#1E4D7A" stopOpacity="0.44" />
          <stop offset="48%" stopColor="#102942" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#06090D" stopOpacity="0" />
        </radialGradient>

        {/* Dark wet matte slate tabletop */}
        <linearGradient id={slateId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#090F17" stopOpacity="0.96" />
          <stop offset="22%" stopColor="#111C28" stopOpacity="0.98" />
          <stop offset="60%" stopColor="#0B121B" stopOpacity="1" />
          <stop offset="100%" stopColor="#05080C" stopOpacity="1" />
        </linearGradient>

        {/* Cool-blue rim highlight across stone edge */}
        <linearGradient id={horizonRimId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#258CEB" stopOpacity="0" />
          <stop offset="30%" stopColor="#5AA9E6" stopOpacity="0.28" />
          <stop offset="50%" stopColor="#A7D4F5" stopOpacity="0.34" />
          <stop offset="72%" stopColor="#5AA9E6" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#258CEB" stopOpacity="0" />
        </linearGradient>

        {/* Caustic blue light spill beneath bottle */}
        <radialGradient id={bottleCausticId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#4FA8FF" stopOpacity={0.14 + safeBottleFill * 0.42} />
          <stop offset="46%" stopColor="#258CEB" stopOpacity={0.08 + safeBottleFill * 0.22} />
          <stop offset="100%" stopColor="#06090D" stopOpacity="0" />
        </radialGradient>

        {/* Caustic light spill beneath glass */}
        <radialGradient id={glassCausticId} cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={isSilverGlass ? '#A7C4D9' : '#4FA8FF'}
            stopOpacity={0.1 + safeGlassFill * 0.36}
          />
          <stop
            offset="48%"
            stopColor={isSilverGlass ? '#60778C' : '#258CEB'}
            stopOpacity={0.04 + safeGlassFill * 0.18}
          />
          <stop offset="100%" stopColor="#06090D" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={reflFadeId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isSilverGlass ? '#A7C4D9' : '#4FA8FF'} stopOpacity="0.24" />
          <stop offset="100%" stopColor="#06090D" stopOpacity="0" />
        </linearGradient>

        {/* Subtle procedural dark stone micro-grain */}
        <filter id={noiseId} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.65 0.18" numOctaves="3" seed="7" result="noise" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.55  0 0 0 0 0.68  0 0 0 0 0.80  0 0 0 0.085 0"
          />
        </filter>

        <clipPath id={surfaceClipId}>
          <rect x={x0 - 40} y={horizonY} width={width + 80} height={140} />
        </clipPath>
      </defs>

      {/* Atmospheric studio spotlight behind containers */}
      <ellipse cx={(bottleX + glassX) / 2} cy={groundY - 96} rx="185" ry="132" fill={`url(#${bgGlowId})`} />

      {/* Matte dark stone horizon surface */}
      <rect x={x0 - 40} y={horizonY} width={width + 80} height={140} fill={`url(#${slateId})`} />

      {/* Fine slate stone texture */}
      <rect
        x={x0 - 40}
        y={horizonY}
        width={width + 80}
        height={140}
        filter={`url(#${noiseId})`}
        clipPath={`url(#${surfaceClipId})`}
        opacity="0.9"
      />

      {/* Soft wet edge reflection line at horizon */}
      <line x1={x0} y1={horizonY} x2={x0 + width} y2={horizonY} stroke={`url(#${horizonRimId})`} strokeWidth="1.2" />

      {/* Soft stone bevel shadow line */}
      <path
        d={`M ${x0 - 30} ${groundY + 18} Q ${(bottleX + glassX) / 2} ${groundY + 26} ${x0 + width + 30} ${groundY + 16}`}
        fill="none"
        stroke="#030508"
        strokeWidth="12"
        opacity="0.48"
      />

      {/* Blue caustic pool under bottle (shifts intensity dynamically with bottle water!) */}
      <ellipse cx={bottleX} cy={groundY + 5} rx={68} ry={17} fill={`url(#${bottleCausticId})`} />
      {/* Caustic pool under glass (shifts intensity dynamically with glass water!) */}
      <ellipse cx={glassX} cy={groundY + 5} rx={62} ry={15} fill={`url(#${glassCausticId})`} />

      {/* Grounded contact shadows */}
      <ellipse cx={bottleX} cy={groundY + 1.5} rx={42} ry={6.5} fill="#020509" opacity="0.82" />
      <ellipse cx={glassX} cy={groundY + 1.5} rx={38} ry={5.8} fill="#020509" opacity="0.8" />

      {/* Faint mirrored vertical reflections on wet stone */}
      <ellipse
        cx={bottleX}
        cy={groundY + 12}
        rx={34}
        ry={10}
        fill="#4FA8FF"
        opacity={0.05 + safeBottleFill * 0.14}
      />
      <ellipse
        cx={glassX}
        cy={groundY + 11}
        rx={30}
        ry={8.5}
        fill={isSilverGlass ? '#A7C4D9' : '#4FA8FF'}
        opacity={0.05 + safeGlassFill * 0.12}
      />
      <rect
        x={bottleX - 24}
        y={groundY + 3}
        width="48"
        height="28"
        fill={`url(#${reflFadeId})`}
        opacity={0.14 + safeBottleFill * 0.25}
      />
      <rect
        x={glassX - 20}
        y={groundY + 3}
        width="40"
        height="24"
        fill={`url(#${reflFadeId})`}
        opacity={0.12 + safeGlassFill * 0.22}
      />

      {/* Stray surface water droplets near bottle matching reference */}
      {showDroplets &&
        SURFACE_DROPLETS.map((d, i) => (
          <g key={i} opacity={d.op}>
            <ellipse cx={d.x} cy={d.y + 1.1} rx={d.rx * 1.04} ry={d.ry * 1.06} fill="#020509" opacity="0.72" />
            <ellipse
              cx={d.x}
              cy={d.y}
              rx={d.rx}
              ry={d.ry}
              fill="#153252"
              stroke="#9ED6FF"
              strokeOpacity="0.45"
              strokeWidth="0.6"
            />
            <ellipse cx={d.x - d.rx * 0.3} cy={d.y - d.ry * 0.32} rx={d.rx * 0.38} ry={d.ry * 0.32} fill="#E6F4FF" opacity="0.72" />
          </g>
        ))}
    </g>
  );
}
