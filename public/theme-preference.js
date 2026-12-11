(() => {
  const root = document.documentElement;
  const cookieName = "portfolio-theme";

  function save(theme) {
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${cookieName}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    root.dataset.theme = theme;
  }

  function commitToggle(toggle) {
    const theme = getComputedStyle(root).colorScheme;
    if (theme !== "light" && theme !== "dark") return;
    save(theme);
    toggle.checked = false;
  }

  document.addEventListener("change", ({ target }) => {
    if (target instanceof HTMLInputElement && target.id === "theme-toggle") commitToggle(target);
  });

  function restorePreference() {
    const toggle = document.getElementById("theme-toggle");
    if (toggle?.checked) {
      commitToggle(toggle);
      return;
    }
    if (root.dataset.theme) return;
    try {
      const saved = localStorage.getItem(cookieName);
      if (saved === "light" || saved === "dark") {
        save(saved);
        localStorage.removeItem(cookieName);
      }
    } catch {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", restorePreference, { once: true });
  } else {
    restorePreference();
  }
})();
