import { Fragment } from "react";
import { cn } from "@/lib/utils";

/**
 * Minimal, safe Markdown renderer (no HTML injection): headings (##, ###), paragraphs,
 * "-" and "1." lists, "> " quotes, **bold**, _italic_. Used for lectures and AI answers.
 */
function inline(text: string, key: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|_[^_]+_)/g).filter(Boolean);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={`${key}-${i}`}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("_") && p.endsWith("_") && p.length > 2) return <em key={`${key}-${i}`}>{p.slice(1, -1)}</em>;
    return <Fragment key={`${key}-${i}`}>{p}</Fragment>;
  });
}

export function Markdown({ source, className }: { source: string; className?: string }) {
  const lines = source.replace(/\r/g, "").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const k = `b${i}`;
    if (!line.trim()) { i++; continue; }
    if (line.startsWith("### ")) { blocks.push(<h3 key={k}>{inline(line.slice(4), k)}</h3>); i++; continue; }
    if (line.startsWith("## ")) { blocks.push(<h2 key={k}>{inline(line.slice(3), k)}</h2>); i++; continue; }
    if (line.startsWith("# ")) { blocks.push(<h2 key={k}>{inline(line.slice(2), k)}</h2>); i++; continue; }
    if (line.startsWith("> ")) {
      const q: string[] = [];
      while (i < lines.length && lines[i].startsWith("> ")) q.push(lines[i++].slice(2));
      blocks.push(<blockquote key={k}>{inline(q.join(" "), k)}</blockquote>);
      continue;
    }
    if (/^\s*[-*•] /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•] /.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*•] /, ""));
      blocks.push(<ul key={k}>{items.map((it, j) => <li key={j}>{inline(it, `${k}-${j}`)}</li>)}</ul>);
      continue;
    }
    if (/^\s*\d+[.)] /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)] /.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)] /, ""));
      blocks.push(<ol key={k}>{items.map((it, j) => <li key={j}>{inline(it, `${k}-${j}`)}</li>)}</ol>);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3} |> |\s*[-*•] |\s*\d+[.)] )/.test(lines[i])) para.push(lines[i++]);
    blocks.push(<p key={k}>{inline(para.join(" "), k)}</p>);
  }
  return <div className={cn("prose-tl", className)}>{blocks}</div>;
}
