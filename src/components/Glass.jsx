import Water from './Water.jsx';
import { liquid } from '../game/liquid.js';

// Drawn around x=0, rim at y=0, base at y=130.
const INNER = [[-47, 4], [47, 4], [36, 122], [-36, 122]];

export const glassSurface = (fill) => liquid(INNER, fill).y;

export default function Glass({ fill, color = '#3ee6e0', winner }) {
  return (
    <g className={winner ? 'winner' : ''}>
      <ellipse cx="0" cy="132" rx="52" ry="6" fill="#000" opacity="0.3" />
      <Water body={liquid(INNER, fill)} color={color} />
      <path d="M-52 0 L-40 124 Q-39 130 -31 130 H31 Q39 130 40 124 L52 0" fill="url(#shine)" stroke="#cdefff" strokeOpacity="0.7" strokeWidth="2.5" />
      <ellipse cx="0" cy="0" rx="52" ry="5" fill="none" stroke="#cdefff" strokeOpacity="0.6" strokeWidth="2" />
      <path d="M-38 14 L-29 108" stroke="#fff" strokeOpacity="0.3" strokeWidth="6" strokeLinecap="round" />
    </g>
  );
}

export const Shine = () => (
  <linearGradient id="shine">
    <stop offset="0" stopColor="#fff" stopOpacity="0.18" /><stop offset="0.35" stopColor="#fff" stopOpacity="0.02" />
    <stop offset="1" stopColor="#8fd8ff" stopOpacity="0.14" />
  </linearGradient>
);
