"use client";

import { useState } from "react";
import { exponential } from "@/lib/exponential";
import { formatNumber } from "@/lib/format";
import { Plot } from "./Plot";
import { Slider } from "./Slider";

import { useI18n } from "@/lib/i18n";

export function DoublingTime() {
  const { t, locale } = useI18n();
  const num = (v: number, d?: number) => formatNumber(v, d, locale);
  const fix = (v: number, d: number) => formatNumber(v, d, locale, d);
  const [period, setPeriod] = useState(2);
  const b = 2 ** (1 / period);
  const xMax = period * 4;
  // Four doublings of 10: the y-axis stays put, so only the time scale changes.
  const f = (x: number) => exponential(10, b, x);

  return (
    <div className="explorer">
      <Plot
        xMax={xMax}
        yMax={200}
        xLabel={t("time (hours)")}
        yLabel={t("amount")}
        title={t("An amount of 10 doubling every {p} hours: 20 after {p}, 40 after {q}, 80 after {r}, 160 after {s} hours.", { p: period, q: period * 2, r: period * 3, s: period * 4 })}
      >
        {({ x, y, path }) => (
          <>
            {[1, 2, 3, 4].map((n) => (
              <g key={n}>
                <path className="step" d={`M${x(0)},${y(10 * 2 ** n)}H${x(n * period)}V${y(0)}`} />
                <circle className="probe" cx={x(n * period)} cy={y(10 * 2 ** n)} r={5} />
              </g>
            ))}
            <path className="curve main" d={path(f)} />
          </>
        )}
      </Plot>
      <p className="readout">
        {[0, 1, 2, 3, 4].map((n) => num(10 * 2 ** n)).join(", ")}: {period === 1 ? t("one doubling every hour.") : t("one doubling every {p} hours.", { p: period })}
      </p>
      <div className="controls">
        <Slider label={t("Doubling time")} value={period} min={1} max={6} step={1} display={t("{p} h", { p: period })} onChange={setPeriod} />
      </div>
    </div>
  );
}
