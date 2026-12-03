import React from 'react';

interface TimerClockProps {
  progress: number; // 0..1
  size?: number;
}

/**
 * Port of NativeTimerProgressClock from NativeHomeScreen.kt.
 * Renders 60 radial clock ticks, filled progress sector, and pointer needle.
 */
export const TimerClock: React.FC<TimerClockProps> = ({ progress, size = 216 }) => {
  const clamped = Math.max(0, Math.min(1, progress));
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 6;
  const innerRadius = radius * 0.75;

  const ticks = Array.from({ length: 60 }, (_, index) => {
    const angle = ((index * 6 - 90) * Math.PI) / 180;
    const isMajor = index % 5 === 0;
    const notchLength = isMajor ? radius * 0.1 : radius * 0.035;
    const x1 = cx + Math.cos(angle) * (radius - notchLength);
    const y1 = cy + Math.sin(angle) * (radius - notchLength);
    const x2 = cx + Math.cos(angle) * radius;
    const y2 = cy + Math.sin(angle) * radius;
    return { index, isMajor, x1, y1, x2, y2 };
  });

  // Arc path from -90 deg clockwise by 360 * clamped
  const sweepDeg = 360 * clamped;
  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + (sweepDeg * Math.PI) / 180;
  const endX = cx + Math.cos(endAngle) * innerRadius;
  const endY = cy + Math.sin(endAngle) * innerRadius;
  const largeArcFlag = sweepDeg > 180 ? 1 : 0;

  const arcPath =
    clamped >= 0.999
      ? ''
      : clamped <= 0.001
      ? ''
      : `M ${cx} ${cy} L ${cx} ${cy - innerRadius} A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 1 ${endX} ${endY} Z`;

  const pointerEndX = cx + Math.cos(endAngle) * radius;
  const pointerEndY = cy + Math.sin(endAngle) * radius;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="block mx-auto select-none"
      role="img"
      aria-label={`Focus timer ${Math.round(clamped * 100)}%`}
    >
      {ticks.map((t) => (
        <line
          key={t.index}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke="#B69AFF"
          strokeOpacity={t.isMajor ? 0.85 : 0.3}
          strokeWidth={t.isMajor ? 2.5 : 1.25}
          strokeLinecap="round"
        />
      ))}

      <circle cx={cx} cy={cy} r={innerRadius} fill="#B69AFF" fillOpacity={0.08} />

      {clamped >= 0.999 ? (
        <circle cx={cx} cy={cy} r={innerRadius} fill="#B69AFF" fillOpacity={0.85} />
      ) : arcPath ? (
        <path d={arcPath} fill="#B69AFF" fillOpacity={0.85} />
      ) : null}

      <line
        x1={cx}
        y1={cy}
        x2={pointerEndX}
        y2={pointerEndY}
        stroke="#F27885"
        strokeWidth={4}
        strokeLinecap="round"
      />

      <circle cx={cx} cy={cy} r={radius * 0.14} fill="#17171F" />
      <circle cx={cx} cy={cy} r={radius * 0.08} fill="#B69AFF" />
    </svg>
  );
};
