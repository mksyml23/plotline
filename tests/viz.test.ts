import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "../src/lib/i18n";
import { ExponentialExplorer } from "../src/viz/ExponentialExplorer";
import { visuals } from "../src/viz/registry";

const render = (locale: string, c: Parameters<typeof h>[0], props = {}) =>
  renderToStaticMarkup(h(LocaleProvider, { locale, children: h(c, props) }));
const numbers = (html: string) => (html.replace(/<[^>]*?(aria-label="([^"]*)")?[^>]*>/g, " $2 ").match(/\d+/g) ?? []).sort();
const english = /\b(the|step|steps|jar|value|hours|amount|Play|Before|After|Growth|Pin|Compare|rounded)\b/;
const text = (html: string) => html.replace(/<[^>]*?(aria-label="([^"]*)")?[^>]*>/g, " $2 ");

describe("visualizations in both languages", () => {
  const cases = [...Object.entries(visuals).map(([n, c]) => [n, c, {}] as const), ["homepage graph", ExponentialExplorer, { compact: true }] as const];
  for (const [name, c, props] of cases) {
    it(name, () => {
      const en = render("en", c, props);
      const nl = render("nl", c, props);
      expect(english.test(text(en))).toBe(true);
      expect(text(nl).match(english)).toBeNull();
      // Translation must not change any calculated value.
      const plain = (s: string) => s.replace(/(\d),(\d)/g, "$1.$2");
      expect(numbers(plain(nl.replace(/(\d)\.(\d{3})/g, "$1$2")))).toEqual(numbers(plain(en.replace(/(\d),(\d{3})/g, "$1$2"))));
    });
  }
});
