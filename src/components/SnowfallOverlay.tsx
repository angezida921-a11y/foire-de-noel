const FLAKES = [
  { left: '4%', size: 5, duration: '13s', delay: '-2s', opacity: 0.55 },
  { left: '11%', size: 4, duration: '16s', delay: '-7s', opacity: 0.4 },
  { left: '19%', size: 6, duration: '14s', delay: '-4s', opacity: 0.5 },
  { left: '28%', size: 4, duration: '18s', delay: '-9s', opacity: 0.35 },
  { left: '36%', size: 5, duration: '15s', delay: '-1s', opacity: 0.5 },
  { left: '45%', size: 7, duration: '17s', delay: '-11s', opacity: 0.45 },
  { left: '54%', size: 4, duration: '12s', delay: '-5s', opacity: 0.5 },
  { left: '63%', size: 6, duration: '16s', delay: '-8s', opacity: 0.45 },
  { left: '72%', size: 5, duration: '14s', delay: '-3s', opacity: 0.55 },
  { left: '81%', size: 4, duration: '19s', delay: '-12s', opacity: 0.4 },
  { left: '89%', size: 6, duration: '15s', delay: '-6s', opacity: 0.5 },
  { left: '95%', size: 4, duration: '13s', delay: '-10s', opacity: 0.45 },
];

export function SnowfallOverlay() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
    >
      {FLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="snowflake-particle absolute top-0 rounded-full bg-amber-100 shadow-[0_0_6px_rgba(255,255,255,0.9)] border border-stone-300/40"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            opacity: flake.opacity,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
          }}
        />
      ))}
    </div>
  );
}
