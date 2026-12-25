"use client";

import { useState } from "react";
import { growthFactorFromPercent } from "@/lib/exponential";
import { Slider } from "./Slider";

import { formatNumber } from "@/lib/format";
import { useI18n } from "@/lib/i18n";

export function GrowthFactor() {
  const { t, locale } = useI18n();
  const num = (v: number, d?: number) => formatNumber(v, d, locale);
  const fix = (v: number, d: number) => formatNumber(v, d, locale, d);
  const [p, setP] = useState(20);
  const b = growthFactorFromPercent(p);
  const width = (share: number) => `${(share / 200) * 100}%`;

  return (
    <div className="factor">
      <div className="factor-row">
        <span>{t("Before")}</span>
        <div className="track">
          <span className="fill base" style={{ width: width(100) }} />
        </div>
        <span className="amount">100%</span>
      </div>
      <div className="factor-row">
        <span>{t("After")}</span>
        <div className="track">
          <span className="fill main" style={{ width: width(100 + p) }} />
        </div>
        <span className="amount">{100 + p}%</span>
      </div>
      <Slider
        label={t("Change per step")}
        value={p}
        min={-90}
        max={100}
        step={1}
        display={`${p > 0 ? "+" : ""}${p}%`}
        onChange={setP}
      />
      <p className="readout" aria-live="polite">
        {t("Growth factor")} <strong>b = {fix(b, 2)}</strong>.{" "}
        {p > 0 ? t("Above 1, so the value grows.") : p < 0 ? t("Between 0 and 1, so the value shrinks.") : t("Exactly 1, so nothing changes.")}
      </p>
    </div>
  );
}
