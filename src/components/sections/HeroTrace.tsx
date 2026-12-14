import type { CSSProperties } from "react";

// The one decorative element on the home page: a circuit-trace drawing taken from the Vexora mark, whose trace ends in a ring and
// a square. It draws itself once when the page opens, then a single gold signal runs along the main trace and lights its ring.
// Pure SVG and CSS (the rules are in index.css): no canvas and no script. With reduced motion it shows the finished drawing.
interface Trace {
  readonly d: string;
  readonly endX: number;
  readonly endY: number;
  /** Which way the last segment runs, so the terminal sits at the end of the line rather than across it. */
  readonly dir: "right" | "up";
  readonly terminal: "ring" | "square";
}

// Drawn for the lower right of the hero, so the lines stay below and to the right of the headline instead of crossing it.
const TRACES: readonly Trace[] = [
  { d: "M0 430 H200 l40 -40 H370 l40 -40 V250 l40 -40 V130 l30 -30 H500", endX: 500, endY: 100, dir: "right", terminal: "ring" },
  { d: "M0 505 H290 l40 -40 H510 V320", endX: 510, endY: 320, dir: "up", terminal: "square" },
  { d: "M0 345 H140 l30 -30 H300", endX: 300, endY: 315, dir: "right", terminal: "ring" },
  { d: "M0 40 H250 l30 30 H400", endX: 400, endY: 70, dir: "right", terminal: "square" },
];

// The first trace carries the signal.
const MAIN = 0;
const RING_RADIUS = 8;
const SQUARE_SIDE = 12;

function Terminal({ trace, main }: { readonly trace: Trace; readonly main: boolean }) {
  if (trace.terminal === "ring") {
    const cx = trace.dir === "right" ? trace.endX + RING_RADIUS : trace.endX;
    const cy = trace.dir === "right" ? trace.endY : trace.endY - RING_RADIUS;
    return <circle className={main ? "trace-end trace-end-main" : "trace-end"} cx={cx} cy={cy} r={RING_RADIUS} />;
  }
  const x = trace.dir === "right" ? trace.endX : trace.endX - SQUARE_SIDE / 2;
  const y = trace.dir === "right" ? trace.endY - SQUARE_SIDE / 2 : trace.endY - SQUARE_SIDE;
  return <rect className="trace-end" x={x} y={y} width={SQUARE_SIDE} height={SQUARE_SIDE} rx={1.5} />;
}

export default function HeroTrace({ className }: { readonly className?: string }) {
  const main = TRACES[MAIN];

  return (
    <svg viewBox="0 0 620 560" aria-hidden="true" focusable="false" className={className}>
      {TRACES.map((trace, index) => (
        <g key={trace.d} style={{ "--i": index } as CSSProperties}>
          <path className="trace-line" d={trace.d} pathLength={1} />
          <Terminal trace={trace} main={index === MAIN} />
        </g>
      ))}
      {main ? (
        <>
          <path className="trace-signal" d={main.d} pathLength={1000} />
          <circle className="trace-pulse" cx={main.endX + RING_RADIUS} cy={main.endY} r={RING_RADIUS} />
        </>
      ) : null}
    </svg>
  );
}
