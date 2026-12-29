import { useId } from 'react';
import Water from './Water.jsx';
import { liquid } from '../game/liquid.js';

export const BOTTLE_HEIGHT = 212;

// Local coordinates: open mouth center is (0, 0) (rotation pivot), base sits flush at y=212.
const INNER = [
  [-11, 2],
  [11, 2],
  [11, 34],
  [21, 43],
  [31, 55],
  [37, 68],
  [38.5, 78],
  [38.5, 192],
  [34, 197],
  [-34, 197],
  [-38.5, 192],
  [-38.5, 78],
  [-37, 68],
  [-31, 55],
  [-21, 43],
  [-11, 34],
];

// Smooth realistic luxury cylindrical bottle with rounded shoulders & thick solid glass base
const OUTER_PATH =
  'M -13.5 0 ' +
  'L -13.5 32 ' +
  'C -13.5 41, -42 50, -42 78 ' +
  'L -42 195 ' +
  'C -42 204, -37 210, -29 211.5 ' +
  'Q 0 214 29 211.5 ' +
  'C 37 210, 42 204, 42 195 ' +
  'L 42 78 ' +
  'C 42 50, 13.5 41, 13.5 32 ' +
  'L 13.5 0 Z';

const INNER_PATH =
  'M -11 2 ' +
  'L -11 33 ' +
  'C -11 43, -38.5 52, -38.5 78 ' +
  'L -38.5 190 ' +
  'C -38.5 195, -34 198, -28 198.5 ' +
  'Q 0 200 28 198.5 ' +
  'C 34 198, 38.5 195, 38.5 190 ' +
  'L 38.5 78 ' +
  'C 38.5 52, 11 43, 11 33 ' +
  'L 11 2 Z';

// Subtle condensation droplets resting along the outer cylindrical wall & shoulder
const DROPLETS = [
  [-28, 72, 1.3, 1.9, 0.55],
  [-22, 86, 1.0, 1.3, 0.45],
  [-31, 98, 1.5, 2.3, 0.62],
  [-18, 108, 0.9, 1.2, 0.38],
  [-34, 122, 1.2, 1.8, 0.5],
  [-25, 134, 1.7, 2.6, 0.6],
  [-15, 146, 0.9, 1.1, 0.35],
  [-30, 158, 1.3, 2.0, 0.52],
  [-21, 171, 1.1, 1.6, 0.46],
  [-33, 178, 0.85, 1.2, 0.4],
  [21, 68, 1.2, 1.6, 0.48],
  [30, 81, 1.4, 2.1, 0.56],
  [18, 96, 1.0, 1.3, 0.4],
  [27, 112, 1.6, 2.5, 0.58],
  [34, 127, 1.1, 1.6, 0.46],
  [22, 139, 0.9, 1.2, 0.38],
  [12, 152, 1.2, 1.7, 0.42],
  [29, 164, 1.5, 2.3, 0.54],
  [18, 176, 1.0, 1.4, 0.44],
  [33, 182, 0.9, 1.2, 0.36],
  [-6, 118, 0.85, 1.1, 0.32],
  [5, 84, 0.95, 1.25, 0.34],
];

export default function Bottle({ x, y, angle = 0, fill = 0, active = false }) {
  const uid = useId().replace(/:/g, '');
  const rad = (angle * Math.PI) / 180;
  const world = INNER.map(([px, py]) => [
    x + px * Math.cos(rad) - py * Math.sin(rad),
    y + px * Math.sin(rad) + py * Math.cos(rad),
  ]);
  const place = `translate(${x} ${y}) rotate(${angle})`;
  const safeFill = Math.max(0, Math.min(1, fill));

  const bodyGrad = `b-body-${uid}`;
  const edgeGrad = `b-edge-${uid}`;
  const baseGrad = `b-base-${uid}`;
  const neckGrad = `b-neck-${uid}`;
  const softboxL = `b-sb-l-${uid}`;
  const softboxR = `b-sb-r-${uid}`;
  const innerClip = `b-ic-${uid}`;
  const worldInnerClip = `b-wic-${uid}`;

  return (
    <g>
      <defs>
        <linearGradient id={bodyGrad} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9ED2FF" stopOpacity="0.32" />
          <stop offset="10%" stopColor="#DCEEFF" stopOpacity="0.16" />
          <stop offset="28%" stopColor="#0E2034" stopOpacity="0.08" />
          <stop offset="68%" stopColor="#09131F" stopOpacity="0.12" />
          <stop offset="88%" stopColor="#5AA9E6" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#B8E0FF" stopOpacity="0.38" />
        </linearGradient>

        <linearGradient id={edgeGrad} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#CFE9FF" stopOpacity="0.88" />
          <stop offset="22%" stopColor="#69A5D1" stopOpacity="0.42" />
          <stop offset="50%" stopColor="#3B6280" stopOpacity="0.28" />
          <stop offset="82%" stopColor="#72B4E8" stopOpacity="0.54" />
          <stop offset="100%" stopColor="#DDF2FF" stopOpacity="0.92" />
        </linearGradient>

        <linearGradient id={baseGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6CB7F5" stopOpacity={0.18 + safeFill * 0.28} />
          <stop offset="45%" stopColor="#122B45" stopOpacity="0.58" />
          <stop offset="82%" stopColor="#B4DCFF" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#060D16" stopOpacity="0.72" />
        </linearGradient>

        <linearGradient id={neckGrad} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#D5EEFF" stopOpacity="0.65" />
          <stop offset="30%" stopColor="#1D3650" stopOpacity="0.22" />
          <stop offset="76%" stopColor="#264C70" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#C8E8FF" stopOpacity="0.68" />
        </linearGradient>

        <linearGradient id={softboxL} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.56" />
          <stop offset="45%" stopColor="#D9EEFF" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <linearGradient id={softboxR} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D9F0FF" stopOpacity="0.62" />
          <stop offset="50%" stopColor="#5AA9EB" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#CFEAFF" stopOpacity="0.52" />
        </linearGradient>

        <clipPath id={innerClip}>
          <path d={INNER_PATH} />
        </clipPath>

        <clipPath id={worldInnerClip}>
          <path d={INNER_PATH} transform={place} />
        </clipPath>
      </defs>

      {/* Back glass silhouette behind water */}
      <g transform={place}>
        <path d={OUTER_PATH} fill={`url(#${bodyGrad})`} />
        {/* Faint inner cavity shadow along top of shoulder */}
        <path
          d="M -11 2 L -11 33 C -11 43, -38.5 52, -38.5 78"
          fill="none"
          stroke="#A7C4D9"
          strokeOpacity="0.16"
          strokeWidth="1.2"
        />
      </g>

      {/* Dynamic gravity-leveled cobalt water clipped to exact rounded inner glass wall */}
      <Water body={liquid(world, safeFill)} variant="blue" active={active} clipPath={`url(#${worldInnerClip})`} />

      {/* Front glass reflections, thick base, open neck, and condensation droplets */}
      <g transform={place}>
        {/* Thick transparent glass base mass */}
        <path
          d="M -39 191 C -38 197, -33 199.5, -24 200 Q 0 202 24 200 C 33 199.5, 38 197, 39 191 L 41 196 C 41 204, 36 210, 28 211.5 Q 0 214 -28 211.5 C -36 210, -41 204, -41 196 Z"
          fill={`url(#${baseGrad})`}
        />
        {/* Base inner meniscus optical ring */}
        <path
          d="M -35 196.5 Q 0 202.5 35 196.5"
          fill="none"
          stroke="#9ED6FF"
          strokeOpacity={0.28 + safeFill * 0.35}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M -31 206.5 Q 0 210.8 31 206.5"
          fill="none"
          stroke="#DCEEFF"
          strokeOpacity="0.46"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Glass wall thickness sheen */}
        <path d={OUTER_PATH} fill="none" stroke={`url(#${edgeGrad})`} strokeWidth="1.65" strokeLinejoin="round" />

        {/* Left softbox reflection running down shoulder and cylinder */}
        <path
          d="M -33 82 L -33 186 C -33 190 -30 192 -27 192 L -27 80 C -27 65 -20 55 -13 48 L -18 45 C -27 54 -33 65 -33 82 Z"
          fill={`url(#${softboxL})`}
          opacity="0.72"
        />
        {/* Crisp left razor highlight */}
        <path
          d="M -37 82 V 188"
          stroke="#EAF6FF"
          strokeOpacity="0.58"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        {/* Curved shoulder specular glint (left) */}
        <path
          d="M -13 40 C -24 47 -33 57 -36 70"
          fill="none"
          stroke="#F0F8FF"
          strokeOpacity="0.68"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {/* Curved shoulder specular glint (right) */}
        <path
          d="M 14 41 C 25 48 33 58 36 72"
          fill="none"
          stroke="#BFE3FF"
          strokeOpacity="0.52"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Right cylindrical reflection band */}
        <path
          d="M 30 82 V 188"
          stroke={`url(#${softboxR})`}
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M 37.5 84 V 186"
          stroke="#E4F4FF"
          strokeOpacity="0.48"
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Realistic open bottle neck (no cap) */}
        <path d="M -13.5 2 V 32 M 13.5 2 V 32" stroke="#DCEEFF" strokeOpacity="0.6" strokeWidth="1.4" />
        <rect x="-13.5" y="1" width="27" height="31" fill={`url(#${neckGrad})`} opacity="0.42" />
        {/* Neck vertical glint */}
        <path d="M -9 6 V 30" stroke="#FFFFFF" strokeOpacity="0.56" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M 9.2 6 V 29" stroke="#B2DCFF" strokeOpacity="0.4" strokeWidth="1.2" strokeLinecap="round" />
        {/* Subtle glass collar band near open neck lip */}
        <path d="M -14.8 6.5 Q 0 9.6 14.8 6.5" fill="none" stroke="#CFEAFF" strokeOpacity="0.5" strokeWidth="1.6" />
        {/* Open mouth outer glass lip */}
        <ellipse cx="0" cy="0" rx="15" ry="3.3" fill="#0B1928" fillOpacity="0.72" stroke="#B8DEFF" strokeOpacity="0.76" strokeWidth="1.5" />
        {/* Open throat inner dark opening */}
        <ellipse cx="0" cy="0.2" rx="10.8" ry="2.0" fill="#03070D" fillOpacity="0.88" />
        {/* Bright front lip highlight */}
        <path
          d="M -14.8 0.2 A 14.8 3.2 0 0 0 14.8 0.2"
          fill="none"
          stroke="#F1F8FF"
          strokeOpacity="0.85"
          strokeWidth="1.15"
        />
        {/* Neck glass shoulder ring highlight */}
        <path d="M -12.5 31 Q 0 34.5 12.5 31" fill="none" stroke="#A7C4D9" strokeOpacity="0.26" strokeWidth="1" />

        {/* Subtle condensation droplets on outer glass */}
        <g>
          {DROPLETS.map(([dx, dy, rx, ry, op], i) => (
            <g key={i} opacity={op}>
              <ellipse cx={dx} cy={dy + 0.6} rx={rx} ry={ry} fill="#040B14" opacity="0.45" />
              <ellipse cx={dx} cy={dy} rx={rx} ry={ry} fill="#C8E6FF" opacity="0.22" stroke="#E5F4FF" strokeOpacity="0.48" strokeWidth="0.45" />
              <circle cx={dx - rx * 0.28} cy={dy - ry * 0.34} r={Math.max(0.35, rx * 0.32)} fill="#FFFFFF" opacity="0.85" />
            </g>
          ))}
        </g>

        {/* Subtle internal rim sheen */}
        <path d={INNER_PATH} fill="none" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="1" />
      </g>
    </g>
  );
}
