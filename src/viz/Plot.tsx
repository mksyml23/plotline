"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";

export interface Scales {
  x: (v: number) => number;
  y: (v: number) => number;
  /** SVG path for a function sampled across the x domain. */
  path: (f: (x: number) => number) => string;
}

interface PlotProps {
  xMax: number;
  yMax: number;
  xLabel: string;
  yLabel: string;
  title: string;
  height?: number;
  onPick?: (x: number) => void;
  children: (s: Scales) => ReactNode;
}

/** Responsive Cartesian plane (first quadrant). Subject-specific visuals draw inside it. */
export function Plot({ xMax, yMax, xLabel, yLabel, title, height, onPick, children }: PlotProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);
  const clip = useId();
  const { locale } = useI18n();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const h = height ?? Math.round(Math.min(400, Math.max(250, width * 0.66)));
  const m = { top: 26, right: 14, bottom: 40, left: 52 };
  const iw = width - m.left - m.right;
  const ih = h - m.top - m.bottom;
  const x = (v: number) => m.left + (v / xMax) * iw;
  const y = (v: number) => m.top + ih - (v / yMax) * ih;
  const path = (f: (v: number) => number) =>
    Array.from({ length: 201 }, (_, i) => {
      const v = (i / 200) * xMax;
      // Cap far-off values so SVG coordinates stay sane; the clip path hides them.
      return `${i ? "L" : "M"}${x(v).toFixed(2)},${y(Math.min(f(v), yMax * 3)).toFixed(2)}`;
    }).join("");

  const xStep = xMax <= 6 ? 1 : width < 420 || xMax > 12 ? 2 : 1;
  const xTicks = Array.from({ length: Math.floor(xMax / xStep) + 1 }, (_, i) => i * xStep);
  const yTicks = Array.from({ length: 6 }, (_, i) => (i * yMax) / 5);
  const tick = (v: number) =>
    v >= 10000 ? new Intl.NumberFormat(locale === "nl" ? "nl-NL" : "en-US", { notation: "compact" }).format(v) : formatNumber(v, 2, locale);

  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!onPick) return;
    const box = e.currentTarget.getBoundingClientRect();
    onPick(Math.min(xMax, Math.max(0, ((e.clientX - box.left - m.left) / iw) * xMax)));
  };

  return (
    <div ref={ref} className="plot">
      <svg
        width={width}
        height={h}
        role="img"
        aria-label={title}
        onPointerDown={pick}
        onPointerMove={(e) => (e.buttons > 0 || e.pointerType === "mouse") && pick(e)}
        style={onPick ? { cursor: "crosshair", touchAction: "pan-y" } : undefined}
      >
        <clipPath id={clip}>
          <rect x={m.left} y={m.top} width={iw} height={ih} />
        </clipPath>
        {xTicks.map((t) => (
          <g key={`x${t}`}>
            <line className="grid" x1={x(t)} x2={x(t)} y1={m.top} y2={m.top + ih} />
            <text className="tick" x={x(t)} y={m.top + ih + 17} textAnchor="middle">
              {t}
            </text>
          </g>
        ))}
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line className="grid" x1={m.left} x2={m.left + iw} y1={y(t)} y2={y(t)} />
            <text className="tick" x={m.left - 8} y={y(t) + 4} textAnchor="end">
              {tick(t)}
            </text>
          </g>
        ))}
        <line className="axis" x1={m.left} x2={m.left + iw} y1={y(0)} y2={y(0)} />
        <line className="axis" x1={x(0)} x2={x(0)} y1={m.top} y2={m.top + ih} />
        <text className="axis-label" x={m.left + iw} y={h - 6} textAnchor="end">
          {xLabel}
        </text>
        <text className="axis-label" x={8} y={14}>
          {yLabel}
        </text>
        <g clipPath={`url(#${clip})`}>{children({ x, y, path })}</g>
      </svg>
    </div>
  );
}
