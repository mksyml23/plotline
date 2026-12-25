import { Fragment, type ReactNode } from "react";

/**
 * A deliberately small formatter: paragraphs, "- " lists, **bold** and $maths$.
 * Everything is rendered as React text nodes, so tutor output cannot inject HTML.
 */

const COMMANDS: Record<string, string> = {
  "\\times": "×",
  "\\cdot": "·",
  "\\ln": "ln ",
  "\\approx": "≈",
  "\\div": "÷",
};

function group(src: string, start: number): [string, number] {
  if (src[start] !== "{") return [src[start] ?? "", start + 1];
  let depth = 0;
  for (let i = start; i < src.length; i++) {
    if (src[i] === "{") depth++;
    if (src[i] === "}" && --depth === 0) return [src.slice(start + 1, i), i + 1];
  }
  return [src.slice(start + 1), src.length];
}

function math(source: string): ReactNode[] {
  const src = source.replace(/\\(times|cdot|ln|approx|div)/g, (m) => COMMANDS[m]);
  const out: ReactNode[] = [];
  let i = 0;
  while (i < src.length) {
    const key = out.length;
    if (src.startsWith("\\frac{", i)) {
      const [num, afterNum] = group(src, i + 5);
      const [den, end] = group(src, afterNum);
      out.push(
        <span className="frac" key={key}>
          <span>{math(num)}</span>
          <span className="sr-only"> divided by </span>
          <span>{math(den)}</span>
        </span>,
      );
      i = end;
    } else if (src[i] === "^" || src[i] === "_") {
      // Bare exponents take the whole number: 2^10, not 2^1 followed by 0.
      const bare = src[i + 1] !== "{" ? /^\d+/.exec(src.slice(i + 1))?.[0] : undefined;
      const [inner, end] = bare ? [bare, i + 1 + bare.length] : group(src, i + 1);
      const Tag = src[i] === "^" ? "sup" : "sub";
      out.push(<Tag key={key}>{math(inner)}</Tag>);
      i = end;
    } else {
      const word = /^[a-zA-Z]+/.exec(src.slice(i))?.[0];
      if (word) {
        out.push(word.length === 1 ? <var key={key}>{word}</var> : <Fragment key={key}>{word}</Fragment>);
        i += word.length;
      } else {
        const rest = /^[^a-zA-Z^_\\]+/.exec(src.slice(i))?.[0] ?? src[i];
        out.push(<Fragment key={key}>{rest}</Fragment>);
        i += rest.length;
      }
    }
  }
  return out;
}

export function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\$[^\s$](?:[^$\n]*[^\s$])?\$)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={i}>{inline(part.slice(2, -2))}</strong>;
    }
    if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
      return (
        <span className="math" key={i}>
          {math(part.slice(1, -1))}
        </span>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n{2,}/).map((block, i) => {
        const lines = block.split("\n");
        if (lines.every((l) => /^\s*[-•] /.test(l))) {
          return (
            <ul key={i}>
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\s*[-•] /, ""))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {inline(l.replace(/^#{1,4} /, ""))}
              </Fragment>
            ))}
          </p>
        );
      })}
    </>
  );
}
