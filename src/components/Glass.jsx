import { useId } from 'react';
import Water from './Water.jsx';
import { liquid } from '../game/liquid.js';

export const GLASS_HEIGHT = 122;

// Tapered luxury tumbler around x=0, rim at y=0, solid base bottom at y=122.
const INNER = [
  [-45, 5],
  [45, 5],
  [34, 103],
  [-34, 103],
];

const OUTER_PATH = 'M -50 0 L -38.5 114 C -38 119.5 -34 122 -27 122 H 27 C 34 122 38 119.5 38.5 114 L 50 0';
const INNER_PATH = 'M -45 5 L -34 103 H 34 L 45 5 Z';

export const glassSurface = (fill) => liquid(INNER, fill).y;

export default function Glass({ fill = 0, color, variant, winner, active = false }) {
  const uid = useId().replace(/:/g, '');
  const safeFill = Math.max(0, Math.min(1, fill));
  const resolvedVariant = variant || (color && color.toLowerCase() !== '#3ee6e0' && color.toLowerCase() !== '#258ceb' ? 'silver' : 'blue');
  const isSilver = resolvedVariant === 'silver';
  const accentTint = isSilver ? '#A7C4D9' : '#4FA8FF';

  const wallGrad = `g-wall-${uid}`;
  const edgeGrad = `g-edge-${uid}`;
  const baseGrad = `g-base-${uid}`;
  const stripL = `g-sl-${uid}`;
  const stripR = `g-sr-${uid}`;
  const innerClip = `g-ic-${uid}`;

  return (
    <g className={winner ? (isSilver ? 'winner-glow-silver' : 'winner-glow') : ''}>
      <defs>
        <linearGradient id={wallGrad} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#CBE8FF" stopOpacity="0.28" />
          <stop offset="12%" stopColor="#E6F4FF" stopOpacity="0.12" />
          <stop offset="32%" stopColor="#0C1C2E" stopOpacity="0.06" />
          <stop offset="70%" stopColor="#09131F" stopOpacity="0.1" />
          <stop offset="90%" stopColor="#8AC5F5" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#D6EEFF" stopOpacity="0.34" />
        </linearGradient>

        <linearGradient id={edgeGrad} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#DDF2FF" stopOpacity="0.88" />
          <stop offset="18%" stopColor="#7BB3DE" stopOpacity="0.44" />
          <stop offset="50%" stopColor="#385A75" stopOpacity="0.26" />
          <stop offset="82%" stopColor="#82BBE8" stopOpacity="0.54" />
          <stop offset="100%" stopColor="#EAF6FF" stopOpacity="0.9" />
        </linearGradient>

        <linearGradient id={baseGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accentTint} stopOpacity={0.14 + safeFill * 0.28} />
          <stop offset="40%" stopColor="#0F2236" stopOpacity="0.56" />
          <stop offset="78%" stopColor="#B8DCFA" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#070E16" stopOpacity="0.72" />
        </linearGradient>

        <linearGradient id={stripL} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.52" />
          <stop offset="48%" stopColor="#D6ECFF" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <linearGradient id={stripR} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#BFE3FF" stopOpacity="0" />
          <stop offset="60%" stopColor="#E1F2FF" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#F5FAFF" stopOpacity="0.62" />
        </linearGradient>

        <clipPath id={innerClip}>
          <path d={INNER_PATH} />
        </clipPath>
      </defs>

      {/* Subtle back ellipse rim */}
      <ellipse cx="0" cy="0" rx="50" ry="6.8" fill="#0B1622" fillOpacity="0.28" stroke="#9AC4E3" strokeOpacity="0.32" strokeWidth="1.2" />

      {/* Back glass body sheen */}
      <path d={OUTER_PATH} fill={`url(#${wallGrad})`} />

      {/* Inner vertical facet lines visible through empty glass */}
      <path d="M -26 6 L -20 102 M 0 7 V 102 M 26 6 L 20 102" stroke="#B6D8F2" strokeOpacity="0.09" strokeWidth="1.1" />

      {/* Dynamic water column inside tumbler */}
      <Water body={liquid(INNER, safeFill)} variant={resolvedVariant} active={active} clipPath={`url(#${innerClip})`} />

      {/* Thick solid crystal base */}
      <path
        d="M -35.5 102.5 Q 0 107.5 35.5 102.5 L 38.5 113.5 C 38 119.5 34 122 27 122 H -27 C -34 122 -38 119.5 -38.5 113.5 Z"
        fill={`url(#${baseGrad})`}
      />
      {/* Optical refraction arcs inside thick base */}
      <path
        d="M -32.5 105 Q 0 110.2 32.5 105"
        fill="none"
        stroke={accentTint}
        strokeOpacity={0.3 + safeFill * 0.36}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M -32 115.2 Q 0 119.5 32 115.2"
        fill="none"
        stroke="#DCEEFF"
        strokeOpacity="0.48"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <ellipse cx="0" cy="121.2" rx="31" ry="2.6" fill="none" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="0.8" />

      {/* Front outer glass edge */}
      <path d={OUTER_PATH} fill="none" stroke={`url(#${edgeGrad})`} strokeWidth="1.6" strokeLinejoin="round" />

      {/* Crisp vertical studio softbox reflections (matching tumbler photograph) */}
      <path d="M -42 9 L -32 98 L -26.5 98 L -36 9 Z" fill={`url(#${stripL})`} opacity="0.72" />
      <path d="M -45.5 10 L -35 102" stroke="#F0F8FF" strokeOpacity="0.54" strokeWidth="1.25" strokeLinecap="round" />
      <path d="M 35 10 L 26.5 98 L 31.5 98 L 41 10 Z" fill={`url(#${stripR})`} opacity="0.62" />
      <path d="M 45.5 10 L 35 102" stroke="#E4F4FF" strokeOpacity="0.52" strokeWidth="1.1" strokeLinecap="round" />
      {/* Subtle inner secondary reflection strip */}
      <path d="M -17 14 L -13 96" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 19 14 L 15 96" stroke="#A7D4FA" strokeOpacity="0.16" strokeWidth="1.8" strokeLinecap="round" />

      {/* Realistic double-wall elliptical rim */}
      <ellipse cx="0" cy="0.2" rx="45.6" ry="5.6" fill="none" stroke="#DDF1FF" strokeOpacity="0.26" strokeWidth="1.05" />
      <path
        d="M -50 0 A 50 6.8 0 0 0 50 0"
        fill="none"
        stroke="#EBF6FF"
        strokeOpacity="0.84"
        strokeWidth="1.65"
      />
      <path
        d="M -50 0 A 50 6.8 0 0 1 50 0"
        fill="none"
        stroke="#A7C4D9"
        strokeOpacity="0.46"
        strokeWidth="1.15"
      />
      {/* Bright front rim specular kiss */}
      <path
        d="M -26 5.6 Q 0 7.6 26 5.6"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.72"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </g>
  );
}

// Retained for backwards compatibility if imported elsewhere
export const Shine = () => null;
