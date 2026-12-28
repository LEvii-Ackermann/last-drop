import Water from './Water.jsx';
import { liquid } from '../game/liquid.js';

// Local coordinates: the mouth is at 0,0 and is the pivot.
const INNER = [[-12, 0], [12, 0], [12, 30], [40, 62], [40, 190], [32, 200], [-32, 200], [-40, 190], [-40, 62], [-12, 30]];

export default function Bottle({ x, y, angle, fill }) {
  const rad = (angle * Math.PI) / 180;
  const world = INNER.map(([px, py]) => [x + px * Math.cos(rad) - py * Math.sin(rad), y + px * Math.sin(rad) + py * Math.cos(rad)]);
  const place = `translate(${x} ${y}) rotate(${angle})`;
  return (
    <g>
      <Water body={liquid(world, fill)} color="#35cfee" />
      <g transform={place}>
        <path d={`M${INNER.join('L')}Z`} fill="url(#shine)" stroke="#cdefff" strokeOpacity="0.7" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="-15" y="-4" width="30" height="8" rx="3" fill="#8fd8ff" opacity="0.7" />
        <path d="M-29 72 V180" stroke="#fff" strokeOpacity="0.3" strokeWidth="7" strokeLinecap="round" />
        <path d="M-39 105 H39 M-39 112 H39" stroke="#cdefff" strokeOpacity="0.15" strokeWidth="2" />
      </g>
    </g>
  );
}
