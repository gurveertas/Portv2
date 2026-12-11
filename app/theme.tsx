export function ThemeButton() {
  return (
    <label className="theme-button">
      <input id="theme-toggle" type="checkbox" autoComplete="off" aria-label="Switch color theme" />
      <svg className="theme-moon" width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.8 14.3A8.8 8.8 0 0 1 9.7 3.2a9 9 0 1 0 11.1 11.1Z" />
      </svg>
      <svg className="theme-sun" width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4" />
      </svg>
    </label>
  );
}
