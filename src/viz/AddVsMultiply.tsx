"use client";

import { useEffect, useState } from "react";
import { approx, formatNumber } from "@/lib/format";

import { useI18n } from "@/lib/i18n";

const WEEKS = 8;
const added = (w: number) => 20 + 10 * w;
const multiplied = (w: number) => 20 * 1.5 ** w;

export function AddVsMultiply() {
  const { t, locale } = useI18n();
  const num = (v: number, d?: number) => formatNumber(v, d, locale);
  const fix = (v: number, d: number) => formatNumber(v, d, locale, d);
  const [week, setWeek] = useState(1);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (week >= WEEKS) setPlaying(false);
      else setWeek(week + 1);
    }, 700);
    return () => clearTimeout(timer);
  }, [playing, week]);

  const max = multiplied(WEEKS);
  const jars = [
    { name: t("Jar A: add €10"), cls: "compare", f: added },
    { name: t("Jar B: multiply by 1.5"), cls: "main", f: multiplied },
  ];

  return (
    <div className="jars">
      <div className="bars" role="img" aria-label={t("Week {week}: jar A has €{a}, jar B has €{b}.", { week, a: num(added(week)), b: num(multiplied(week)) })}>
        {Array.from({ length: WEEKS + 1 }, (_, w) => (
          <div className="bar-group" key={w}>
            <div className="pair">
              {jars.map((j) => (
                <span key={j.cls} className={`bar ${j.cls}`} style={{ height: `${w <= week ? (j.f(w) / max) * 100 : 0}%` }} />
              ))}
            </div>
            <span className="bar-label">{w}</span>
          </div>
        ))}
      </div>
      <p className="axis-caption">{t("Week")}</p>

      <dl className="jar-values" aria-live="polite">
        {jars.map((j) => (
          <div key={j.cls} className={j.cls}>
            <dt>{j.name}</dt>
            <dd>
              {approx(j.f(week))}€{num(j.f(week))}
            </dd>
            <dd className="gain">{week > 0 ? t("up {amount} this week", { amount: `${approx(j.f(week) - j.f(week - 1))}€${num(j.f(week) - j.f(week - 1))}` }) : t("the start")}</dd>
          </div>
        ))}
      </dl>

      <div className="toggles">
        <button type="button" onClick={() => setWeek(Math.max(0, week - 1))} disabled={week === 0 || playing}>
          {t("Back a week")}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!playing && week >= WEEKS) setWeek(0);
            setPlaying(!playing);
          }}
        >
          {playing ? t("Pause") : week >= WEEKS ? t("Replay") : t("Play")}
        </button>
        <button type="button" onClick={() => setWeek(Math.min(WEEKS, week + 1))} disabled={week === WEEKS || playing}>
          {t("Next week")}
        </button>
      </div>
    </div>
  );
}
