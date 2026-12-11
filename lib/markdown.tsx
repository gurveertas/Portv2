import type { ElementType, ReactNode } from "react";

function safeUrl(value: string) {
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function inline(text: string, keyPrefix: string): ReactNode[] {
  const pattern = /(\x60[^\x60]+\x60|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|==[^=\n]+==|\*[^*\n]+\*|_[^_\n]+_|\[\[[^\]]+\]\]|!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\))/g;
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    const token = match[0];
    const key = keyPrefix + "-" + index++;
    if (token.charCodeAt(0) === 96) nodes.push(<code key={key}>{token.slice(1, -1)}</code>);
    else if (token.startsWith("**") || token.startsWith("__")) nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith("~~")) nodes.push(<del key={key}>{token.slice(2, -2)}</del>);
    else if (token.startsWith("==")) nodes.push(<mark key={key}>{token.slice(2, -2)}</mark>);
    else if (token.startsWith("*") || token.startsWith("_")) nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    else if (token.startsWith("[[")) {
      const [target, alias] = token.slice(2, -2).split("|");
      const label = alias?.trim() || target.trim();
      const href = "/blogs/" + slugify(target.trim());
      nodes.push(<a key={key} className="markdown-wikilink" href={href} title={`Open ${target.trim()}`}>{label}</a>);
    }
    else {
      const image = token.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (image) {
        const src = safeUrl(image[2]);
        nodes.push(src ? <img key={key} src={src} alt={image[1]} loading="lazy" /> : image[1]);
      } else if (link) {
        const href = safeUrl(link[2]);
        nodes.push(href ? <a key={key} href={href} rel="noreferrer">{link[1]}</a> : link[1]);
      }
    }
    cursor = pattern.lastIndex;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

function isRule(line: string) {
  return /^ {0,3}(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/.test(line);
}

export function renderMarkdown(markdown: string): ReactNode[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const output: ReactNode[] = [];
  let index = 0;
  let key = 0;

  while (index < lines.length) {
    const line = lines[index];
    const id = "md-" + key++;
    if (!line.trim()) { index++; continue; }

    const trimmed = line.trimStart();
    const fenceChar = trimmed[0];
    const isFence = (fenceChar === String.fromCharCode(96) || fenceChar === "~") && trimmed.startsWith(fenceChar.repeat(3));
    if (isFence) {
      const language = trimmed.slice(3).trim().split(/\s+/)[0];
      const code: string[] = [];
      index++;
      while (index < lines.length) {
        const close = lines[index].trimStart();
        if (close.startsWith(fenceChar.repeat(3))) break;
        code.push(lines[index++]);
      }
      if (index < lines.length) index++;
      output.push(<pre key={id}><code data-language={language || undefined}>{code.join("\n")}</code></pre>);
      continue;
    }

    const heading = line.match(/^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const Tag = ("h" + heading[1].length) as ElementType;
      const headingText = heading[2].replace(/!?(\[[^\]]*\])\([^)]+\)/g, "$1").replace(/[\*_~`]/g, "");
      output.push(<Tag key={id} id={slugify(headingText)}>{inline(heading[2], id)}</Tag>);
      index++;
      continue;
    }

    if (isRule(line)) { output.push(<hr key={id} />); index++; continue; }

    if (/^ {0,3}>/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^ {0,3}>/.test(lines[index])) quote.push(lines[index++].replace(/^ {0,3}>\s?/, ""));
      const callout = quote[0]?.match(/^\[!([\w-]+)\]([+-])?(?:\s+(.*))?$/);
      if (callout) {
        const type = callout[1].toLowerCase();
        const title = callout[3] || callout[1].replace(/-/g, " ");
        const body = quote.length > 1 ? renderMarkdown(quote.slice(1).join("\n")) : null;
        output.push(callout[2]
          ? <details key={id} className="markdown-callout" data-callout={type} open={callout[2] === "+"}>
              <summary className="markdown-callout-title">{title}</summary>{body}
            </details>
          : <blockquote key={id} className="markdown-callout" data-callout={type}>
              <strong className="markdown-callout-title">{title}</strong>{body}
            </blockquote>);
      } else output.push(<blockquote key={id}>{renderMarkdown(quote.join("\n"))}</blockquote>);
      continue;
    }

    if (line.includes("|") && index + 1 < lines.length && /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[index + 1])) {
      const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
      const headers = cells(line);
      const alignments = cells(lines[index + 1]).map((cell) => cell.startsWith(":") ? (cell.endsWith(":") ? "center" : "left") : cell.endsWith(":") ? "right" : undefined);
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length && lines[index].includes("|") && lines[index].trim()) rows.push(cells(lines[index++]));
      output.push(<div className="markdown-table-scroll" key={id}><table><thead><tr>{headers.map((header, cell) => <th key={`${id}-h-${cell}`} style={{ textAlign: alignments[cell] }}>{inline(header, `${id}-h-${cell}`)}</th>)}</tr></thead>
        <tbody>{rows.map((row, rowIndex) => <tr key={`${id}-r-${rowIndex}`}>{headers.map((_, cell) => <td key={`${id}-${rowIndex}-${cell}`} style={{ textAlign: alignments[cell] }}>{inline(row[cell] ?? "", `${id}-${rowIndex}-${cell}`)}</td>)}</tr>)}</tbody></table></div>);
      continue;
    }

    const list = line.match(/^(\s*)([-+*]|\d+[.)])\s+(.+)$/);
    if (list) {
      const ordered = /^\d/.test(list[2]);
      const items: ReactNode[] = [];
      while (index < lines.length) {
        const item = lines[index].match(/^(\s*)([-+*]|\d+[.)])\s+(.+)$/);
        if (!item || /^\d/.test(item[2]) !== ordered) break;
        const itemKey = id + "-" + items.length;
        const task = !ordered && item[3].match(/^\[([ xX])\]\s+(.*)$/);
        items.push(<li key={itemKey} className={task ? "markdown-task" : undefined}>
          {task && <input type="checkbox" checked={task[1].toLowerCase() === "x"} disabled readOnly aria-label={task[1].toLowerCase() === "x" ? "Completed task" : "Incomplete task"} />}
          {inline(task ? task[2] : item[3], itemKey)}
        </li>);
        index++;
      }
      output.push(ordered ? <ol key={id}>{items}</ol> : <ul key={id}>{items}</ul>);
      continue;
    }

    const paragraph = [line];
    index++;
    while (index < lines.length && lines[index].trim() && !/^ {0,3}(?:#{1,6}\s|>|[-+*]\s|\d+[.)]\s)/.test(lines[index]) && !isRule(lines[index])) {
      paragraph.push(lines[index++]);
    }
    output.push(<p key={id}>{paragraph.map((part, lineIndex) => <span key={id + "-line-" + lineIndex}>{lineIndex > 0 && <br />}{inline(part, id + "-" + lineIndex)}</span>)}</p>);
  }
  return output;
}

export function slugify(value: string) {
  return value.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 160);
}
