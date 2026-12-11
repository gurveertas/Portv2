export function parseDemoVideo(value: string | null | undefined) {
  if (!value) return null;
  const url = URL.parse(value);
  if (!url || url.protocol !== "https:" || url.username || url.password) return null;

  const [, route, pathId] = url.pathname.split("/");
  let youtubeId: string | null | undefined;
  if (url.hostname === "youtu.be") {
    youtubeId = route;
  } else if (["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"].includes(url.hostname)) {
    youtubeId = route === "watch" ? url.searchParams.get("v") : /^(embed|shorts|live)$/.test(route) ? pathId : null;
  } else if (/\.(mp4|webm)$/i.test(url.pathname)) {
    return { type: "file", url: url.href, src: url.href } as const;
  }

  if (!youtubeId || !/^[\w-]{11}$/.test(youtubeId)) return null;
  return {
    type: "youtube",
    url: url.href,
    thumbnail: `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`,
  } as const;
}
