"use client";

import { useEffect, useState } from "react";
import Snowfall from "react-snowfall";

export default function PortfolioSnowfall() {
  const [color, setColor] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const toggle = document.getElementById("theme-toggle");

    function syncSnowfall() {
      if (motion.matches) {
        setColor(null);
        return;
      }
      const dark = getComputedStyle(root).colorScheme === "dark";
      setColor(dark ? "rgba(255, 255, 255, 0.8)" : "rgba(230, 110, 155, 0.8)");
    }

    const observer = new MutationObserver(syncSnowfall);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    scheme.addEventListener("change", syncSnowfall);
    motion.addEventListener("change", syncSnowfall);
    toggle?.addEventListener("change", syncSnowfall);
    syncSnowfall();

    return () => {
      observer.disconnect();
      scheme.removeEventListener("change", syncSnowfall);
      motion.removeEventListener("change", syncSnowfall);
      toggle?.removeEventListener("change", syncSnowfall);
    };
  }, []);

  return color && (
    <div className="portfolio-snowfall" aria-hidden="true">
      <Snowfall color={color} snowflakeCount={150} radius={[0.5, 2.25]} speed={[0.35, 1.4]} />
    </div>
  );
}
