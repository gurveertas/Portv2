import type { ElementType, ReactNode } from "react";

function safeUrl(value: string) {
  try {
    const url = new URL(value);
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function inline(text: string, keyPrefix: string): ReactNode[] {
  const pattern = /(\x60[^\x60]+\x60|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*\n]+\*|_[^_\n]+_|\[[^\]]+\]\([^)]+\)|!\[[^\]]*\]\([^)]+\))/g;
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
    else if (token.startsWith("*") || token.startsWith("_")) nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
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
      output.push(<Tag key={id}>{inline(heading[2], id)}</Tag>);
      index++;
      continue;
    }

    if (isRule(line)) { output.push(<hr key={id} />); index++; continue; }

    if (/^ {0,3}>/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^ {0,3}>/.test(lines[index])) quote.push(lines[index++].replace(/^ {0,3}>\s?/, ""));
      output.push(<blockquote key={id}>{renderMarkdown(quote.join("\n"))}</blockquote>);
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
        items.push(<li key={itemKey}>{inline(item[3], itemKey)}</li>);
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
