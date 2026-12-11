export const socialPlatforms = [
  { key: "linkedin", label: "LinkedIn", domains: ["linkedin.com", "lnkd.in"] },
  { key: "github", label: "GitHub", domains: ["github.com"] },
  { key: "instagram", label: "Instagram", domains: ["instagram.com"] },
  { key: "youtube", label: "YouTube", domains: ["youtube.com", "youtu.be"] },
  { key: "whatsapp", label: "WhatsApp", domains: ["wa.me", "whatsapp.com"] },
] as const;

type Platform = (typeof socialPlatforms)[number];

export function parseSocialLink(platform: Platform, value: string) {
  if (platform.key === "whatsapp" && /^\+[\d\s().-]+$/.test(value)) {
    const phone = value.replace(/\D/g, "");
    if (/^[1-9]\d{6,14}$/.test(phone)) return `https://wa.me/${phone}`;
  }

  const url = URL.parse(value);
  if (!url || url.protocol !== "https:" || url.username || url.password || url.port ||
      !platform.domains.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`))) return null;
  return url.href;
}

export function socialLinksForProfile(value: unknown) {
  const stored = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
  const github = process.env.GITHUB_USERNAME?.trim() ?? "";
  const defaultGitHub = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(github) ? `https://github.com/${github}` : "";

  return socialPlatforms.map((platform) => {
    const configured = stored?.[platform.key];
    const candidate = typeof configured === "string" ? configured
      : !stored && platform.key === "github" ? defaultGitHub : "";
    return { ...platform, href: parseSocialLink(platform, candidate) ?? "" };
  });
}
