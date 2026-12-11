type Contribution = { level: number; count: number | null };

export async function getGitHubContributions(username: string) {
  try {
    const response = await fetch(`https://github.com/users/${encodeURIComponent(username)}/contributions`, {
      headers: { Accept: "text/html", "Accept-Language": "en" },
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;

    const html = await response.text();
    const counts = new Map<string, number>();
    for (const [, id, count] of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions?\b/gi)) {
      counts.set(id, count.toLowerCase() === "no" ? 0 : Number(count.replaceAll(",", "")));
    }

    const days = new Map<string, Contribution>();
    for (const [cell] of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
      const date = cell.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
      const level = cell.match(/\bdata-level="([0-4])"/)?.[1];
      const id = cell.match(/\bid="([^"]+)"/)?.[1];
      if (date && level !== undefined) {
        days.set(date, { level: Number(level), count: id ? counts.get(id) ?? null : null });
      }
    }
    return days.size ? days : null;
  } catch {
    return null;
  }
}
