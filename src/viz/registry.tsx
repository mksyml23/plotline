"use client";

import type { ComponentType } from "react";
import type { VisualSpec } from "@/content/types";
import { AddVsMultiply } from "./AddVsMultiply";
import { DoublingTime } from "./DoublingTime";
import { ExponentialExplorer } from "./ExponentialExplorer";
import { GrowthFactor } from "./GrowthFactor";

import { useI18n } from "@/lib/i18n";

export interface VisualProps {
  /** Lets a visual report its current settings, e.g. so the tutor can refer to them. */
  onState?: (state: Record<string, number>) => void;
}

/**
 * The extension point for new subjects: add a component (physics simulation,
 * molecule diagram, supply/demand model) and refer to its key from lesson content.
 */
export const visuals: Record<string, ComponentType<VisualProps>> = {
  "add-vs-multiply": AddVsMultiply,
  "growth-factor": GrowthFactor,
  "exponential-explorer": ExponentialExplorer,
  "doubling-time": DoublingTime,
};

export function Visual({ spec, onState }: { spec: VisualSpec } & VisualProps) {
  const { t } = useI18n();
  const Component = visuals[spec.type];
  if (!Component) return <p role="alert">{t("This visual ({type}) is not available.", { type: spec.type })}</p>;
  return (
    <figure className="visual">
      <Component onState={onState} />
      {spec.caption && <figcaption>{spec.caption}</figcaption>}
    </figure>
  );
}
