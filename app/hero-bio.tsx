"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";

export default function HeroBio({ bio }: { bio: string }) {
  const paragraph = useRef<HTMLParagraphElement>(null);
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  useLayoutEffect(() => {
    const text = paragraph.current;
    if (!text) return;
    if (expanded) {
      delete text.dataset.compact;
      return;
    }

    function fit() {
      if (!text) return;
      delete text.dataset.compact;
      if (text.scrollHeight > text.clientHeight + 1) text.dataset.compact = "";
      setHasMore(text.scrollHeight > text.clientHeight + 1);
    }

    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [bio, expanded]);

  return (
    <div className="hero-bio">
      <p id={id} ref={paragraph} data-collapsed={expanded ? undefined : ""}>{bio}</p>
      {(hasMore || expanded) && <button type="button" aria-expanded={expanded} aria-controls={id}
        onClick={() => setExpanded(!expanded)}>
        {expanded ? "Read less" : "Read more"}
      </button>}
    </div>
  );
}
