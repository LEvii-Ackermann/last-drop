import { AnimatePresence, motion } from 'motion/react';

export default function WaterStream({ active, from, to }) {
  const d = `M${from.x} ${from.y} Q${to.x + 2} ${from.y + 2} ${to.x} ${to.y}`;
  return (
    <AnimatePresence>
      {active && (
        <motion.g key="stream" exit={{ opacity: 0, y: 14 }} transition={{ duration: 0.22 }}>
          <motion.path d={d} fill="none" stroke="#5be4f5" strokeWidth="7" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.18 }} />
          <path className="flow" d={d} fill="none" stroke="#e8feff" strokeWidth="2" strokeDasharray="12 16" />
          {[0, 0.3].map((delay) => (
            <ellipse key={delay} className="ripple" style={{ animationDelay: `${delay}s` }} cx={to.x} cy={to.y} rx="18" ry="4" fill="none" stroke="#e8feff" />
          ))}
        </motion.g>
      )}
    </AnimatePresence>
  );
}
