import { AnimatePresence, motion } from 'motion/react';

const SPLASHES = [
  { dx: '-9px', dy: '-9px', r: 1.3, delay: '0s' },
  { dx: '8px', dy: '-11px', r: 1.1, delay: '0.12s' },
  { dx: '-4px', dy: '-13px', r: 0.9, delay: '0.24s' },
  { dx: '12px', dy: '-7px', r: 0.9, delay: '0.32s' },
  { dx: '-12px', dy: '-6px', r: 0.8, delay: '0.18s' },
];

export default function WaterStream({ active, from, to }) {
  // Smooth parabolic gravity arc from tilted open bottle lip into glass center
  const ctrlX = from.x + (to.x - from.x) * 0.62;
  const ctrlY = from.y + 4;
  const d = `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;

  return (
    <AnimatePresence>
      {active && (
        <motion.g
          key="stream"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.2 }}
        >
          {/* Soft cool-blue atmospheric glow around stream */}
          <motion.path
            d={d}
            fill="none"
            stroke="#258CEB"
            strokeOpacity="0.32"
            strokeWidth="12"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.16 }}
          />
          {/* Translucent cobalt liquid stream body */}
          <motion.path
            d={d}
            fill="none"
            stroke="#4AA5FF"
            strokeOpacity="0.88"
            strokeWidth="5.6"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.16 }}
          />
          {/* Flowing bright internal highlights */}
          <path
            className="flow"
            d={d}
            fill="none"
            stroke="#D6EEFF"
            strokeOpacity="0.88"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeDasharray="11 17"
          />
          <path
            className="flow-fast"
            d={d}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.65"
            strokeWidth="1.05"
            strokeLinecap="round"
            strokeDasharray="5 23"
          />

          {/* Impact pool flash */}
          <ellipse cx={to.x} cy={to.y} rx="9" ry="2.6" fill="#BBE3FF" opacity="0.68" />

          {/* Concentric expanding ripples on the rising water surface */}
          {[0, 0.26, 0.52].map((delay) => (
            <ellipse
              key={delay}
              className="ripple"
              style={{ animationDelay: `${delay}s` }}
              cx={to.x}
              cy={to.y}
              rx="19"
              ry="3.8"
              fill="none"
              stroke="#BFE3FF"
              strokeWidth="1.15"
            />
          ))}

          {/* Fine splash micro-droplets */}
          {SPLASHES.map((s, i) => (
            <circle
              key={i}
              className="splash-drop"
              cx={to.x}
              cy={to.y - 1}
              r={s.r}
              fill="#D4EEFF"
              style={{ '--dx': s.dx, '--dy': s.dy, animationDelay: s.delay }}
            />
          ))}
        </motion.g>
      )}
    </AnimatePresence>
  );
}
