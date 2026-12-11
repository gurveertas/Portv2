import { getGitHubContributions } from "../lib/github";
import GitHubPanels from "./github-panels";

const oneDay = 86_400_000;
const daysShown = 365;
const displayDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const displayMonth = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });

type Day = { date: string; level: number | null; count: number | null };

function Squares({ days }: { days: Day[] }) {
  return days.map(({ date, level, count }) => {
    const detail = count !== null ? `${count} ${count === 1 ? "contribution" : "contributions"}`
      : level !== null ? `Contribution level ${level} of 4` : "Activity unavailable";
    const label = `${displayDate.format(new Date(date))}, ${detail}`;
    return <span key={date} className="github-square" data-level={level ?? "unknown"}
      role="img" aria-label={label} title={label} />;
  });
}

export default async function GitHubTracker() {
  const username = process.env.GITHUB_USERNAME?.trim() ?? "";
  const configured = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username);
  const preview = !configured && process.env.NODE_ENV === "development";
  if (!configured && !preview) return null;

  const contributions = preview ? undefined : await getGitHubContributions(username);
  const today = Math.floor(Date.now() / oneDay) * oneDay;
  const start = today - (daysShown - 1) * oneDay;
  const leadingDays = new Date(start).getUTCDay();
  const monthLabels = new Map<number, string>();
  const days = Array.from({ length: daysShown }, (_, index): Day => {
    const day = new Date(start + index * oneDay);
    const date = day.toISOString().slice(0, 10);
    if (day.getUTCDate() === 1) {
      monthLabels.set(Math.floor((leadingDays + index) / 7) + 1, displayMonth.format(day));
    }

    if (preview) {
      const count = (index * 19 + Math.floor(index / 7) * 13) % 11 % 5;
      return { date, level: count, count };
    }
    const activity = contributions?.get(date);
    return { date, level: activity?.level ?? null, count: activity?.count ?? null };
  });
  const midpoint = 7 * Math.floor(Math.ceil((daysShown + leadingDays) / 7) / 2) - leadingDays;

  return (
    <section id="github" className="block wrap github-tracker" aria-labelledby="github-heading">
      <h2 id="github-heading">GitHub activity</h2>
      {preview ? <p>Sample activity</p> : <a href={`https://github.com/${username}`}>@{username} ↗</a>}
      {contributions === null ? <p>GitHub activity is temporarily unavailable.</p> : (
        <div className="github-calendar" role="group" aria-label="GitHub contributions by day">
          <p>{displayDate.format(new Date(start))} – {displayDate.format(new Date(today))}</p>
          <GitHubPanels
            months={Array.from(monthLabels, ([column, month]) => (
              <span key={column} style={{ gridColumn: column }}>{month}</span>
            ))}
            left={<>
              {Array.from({ length: leadingDays }, (_, index) => <span key={index} aria-hidden="true" />)}
              <Squares days={days.slice(0, midpoint)} />
            </>}
            right={<Squares days={days.slice(midpoint)} />}
          />
          <div className="github-calendar-footer">
            <a href="https://docs.github.com/en/account-and-profile/reference/profile-contributions-reference">
              How GitHub counts contributions
            </a>
            <div className="github-legend" aria-hidden="true">
              Less
              {[0, 1, 2, 3, 4].map((level) => <span key={level} className="github-square" data-level={level} />)}
              More
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
