"use client";

import { useEffect, useState } from "react";
import { doublingTime, exponential, halvingTime, niceCeil, percentFromGrowthFactor } from "@/lib/exponential";
import { approx, formatNumber, readableDecimals, roundTo } from "@/lib/format";
import { Plot } from "./Plot";
import { Slider } from "./Slider";
import type { VisualProps } from "./registry";

import { useI18n } from "@/lib/i18n";

const X_MAX = 10;

export function ExponentialExplorer({ onState, compact = false }: VisualProps & { compact?: boolean }) {
  const { t, locale } = useI18n();
  const num = (v: number, d?: number) => formatNumber(v, d, locale);
  const fix = (v: number, d: number) => formatNumber(v, d, locale, d);
  const stepsText = (n: number) => {
    const count = `${approx(n, 2)}${num(n, 2)}`;
    return n === 1 ? t("{n} step", { n: count }) : t("{n} steps", { n: count });
  };
  const [a, setA] = useState(100);
  const [b, setB] = useState(compact ? 1.3 : 1.25);
  const [at, setAt] = useState(compact ? 6 : 4);
  const [pinned, setPinned] = useState<{ a: number; b: number } | null>(null);
  const [lockedMax, setLockedMax] = useState<number | null>(null);
  const [linear, setLinear] = useState(false);

  const fit = niceCeil(Math.max(exponential(a, b, 0), exponential(a, b, X_MAX)) * 1.05);
  const yMax = lockedMax ?? fit;
  const y0 = exponential(a, b, at);
  const y1 = exponential(a, b, at + 1);
  const percent = roundTo(percentFromGrowthFactor(b), 0);
  const d0 = readableDecimals(y0);
  const d1 = readableDecimals(y1);
  const change = a * (b - 1);
  const double = doublingTime(b);
  const half = halvingTime(b);

  useEffect(() => onState?.({ a, b }), [a, b, onState]);
  const update = (nextA: number, nextB: number) => {
    setA(nextA);
    setB(nextB);
  };
  const move = (v: number) => setAt(Math.min(X_MAX - 1, roundTo(v, 1)));

  const trend =
    b > 1 ? t("grows by {n}% each step", { n: percent }) : b < 1 ? t("shrinks by {n}% each step", { n: -percent }) : t("stays the same");

  return (
    <div className={compact ? "explorer compact" : "explorer"}>
      <p className="equation" aria-live="polite">
        <var>y</var> = <span className="chip a">{a}</span> · <span className="chip b">{fix(b, 2)}</span>
        <sup>
          <var>x</var>
        </sup>
        <span className="trend">{trend}</span>
      </p>

      <Plot
        xMax={X_MAX}
        yMax={yMax}
        xLabel={t("x (steps)")}
        yLabel="y"
        height={compact ? 270 : undefined}
        title={t("Graph of y = {a} × {b} to the power x, for x from 0 to {max}. The value {trend}.", { a, b: fix(b, 2), max: X_MAX, trend })}
        onPick={move}
      >
        {({ x, y, path }) => (
          <>
            {pinned && <path className="curve ghost" d={path((v) => exponential(pinned.a, pinned.b, v))} />}
            {linear && <path className="curve compare" d={path((v) => a + a * (b - 1) * v)} />}
            <path className="curve main" d={path((v) => exponential(a, b, v))} />
            <circle className="start" cx={x(0)} cy={y(a)} r={5} />
            <path className="step" d={`M${x(at)},${y(y0)}H${x(at + 1)}V${y(y1)}`} />
            <circle className="probe" cx={x(at)} cy={y(y0)} r={6} />
            <circle className="probe" cx={x(at + 1)} cy={y(y1)} r={6} />
          </>
        )}
      </Plot>

      <p className="readout">
        {t("One step from x = {from} to x = {to}:", { from: num(at), to: num(at + 1, 1) })}{" "}
        <strong>
          {approx(y0, d0)}
          {num(y0, d0)}
        </strong>{" "}
        × {fix(b, 2)} {approx(y0, d0) || approx(y1, d1) ? "≈" : "="}{" "}
        <strong>{num(y1, d1)}</strong>
      </p>

      <div className="controls">
        {!compact && (
          <Slider label={t("Starting value a")} value={a} min={10} max={200} step={5} onChange={(v) => update(v, b)} />
        )}
        <Slider
          label={t("Growth factor b")}
          value={b}
          min={0.5}
          max={2}
          step={0.01}
          display={fix(b, 2)}
          onChange={(v) => update(a, v)}
        />
        <Slider
          label={t("Step shown, from x")}
          value={at}
          min={0}
          max={X_MAX - 1}
          step={0.1}
          display={fix(at, 1)}
          onChange={move}
        />
      </div>

      {!compact && (
        <>
          <div className="toggles">
            <button type="button" aria-pressed={pinned !== null} onClick={() => setPinned(pinned ? null : { a, b })}>
              {pinned ? t("Remove pinned curve") : t("Pin this curve")}
            </button>
            <button
              type="button"
              aria-pressed={lockedMax !== null}
              onClick={() => setLockedMax(lockedMax === null ? fit : null)}
            >
              {t("Hold the y-axis still")}
            </button>
            <button type="button" aria-pressed={linear} onClick={() => setLinear(!linear)}>
              {t("Compare with linear")}
            </button>
          </div>
          {(pinned || linear) && (
            <ul className="legend">
              <li className="main">
                y = {a} · {fix(b, 2)}ˣ
              </li>
              {pinned && (
                <li className="ghost">
                  {t("Pinned:")} y = {pinned.a} · {fix(pinned.b, 2)}ˣ
                </li>
              )}
              {linear && (
                <li className="compare">
                  {change < 0 ? t("Linear: subtracts {n} each step (the same as the first exponential step)", { n: num(Math.abs(change)) }) : t("Linear: adds {n} each step (the same as the first exponential step)", { n: num(Math.abs(change)) })}
                </li>
              )}
            </ul>
          )}

          <p className="fact">
            {double !== null && t("Doubles every {time}.", { time: stepsText(double) })}
            {half !== null && t("Halves every {time}.", { time: stepsText(half) })}
            {double === null && half === null && t("With b = 1 the value never changes.")}
          </p>

          <div className="table-scroll">
            <table className="values">
              <caption className="sr-only">{t("Values of y for x from 0 to 6")}</caption>
              <tbody>
                <tr>
                  <th scope="row">x</th>
                  {[0, 1, 2, 3, 4, 5, 6].map((v) => (
                    <td key={v}>{v}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">y</th>
                  {[0, 1, 2, 3, 4, 5, 6].map((v) => (
                    <td key={v}>{num(exponential(a, b, v), readableDecimals(exponential(a, b, v)))}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="note">{t("Table values are rounded.")}</p>
        </>
      )}
    </div>
  );
}
