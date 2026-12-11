"use client";

import { useEffect, useRef, useState } from "react";

export default function DemoLoop({ src, title }: { src: string; title: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const manualPlayback = useRef<boolean | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const clip = video.current;
    if (!clip) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;

    function syncPlayback() {
      if (!clip) return;
      if (visible && (manualPlayback.current ?? !motion.matches)) {
        void clip.play().catch(() => {});
      } else {
        clip.pause();
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });

    observer.observe(clip);
    motion.addEventListener("change", syncPlayback);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", syncPlayback);
      clip.pause();
    };
  }, [src]);

  function togglePlayback() {
    const clip = video.current;
    if (!clip) return;
    manualPlayback.current = clip.paused;
    if (clip.paused) void clip.play().catch(() => {});
    else clip.pause();
  }

  return (
    <button className="project-demo" type="button" onClick={togglePlayback}
      aria-label={`${playing ? "Pause" : "Play"} ${title} demo`}>
      <video ref={video} src={src} muted loop playsInline preload="none" aria-hidden="true"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <span className="project-demo-control" aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
    </button>
  );
}
