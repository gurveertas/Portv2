# Dynamic portfolio

A Next.js App Router portfolio with a monochrome light and dark theme and a PostgreSQL content editor powered by Prisma.

## Run locally

Use Node.js 24 LTS or newer.

```sh
npm install
npm run dev
```

Visit [localhost:3000](http://localhost:3000). With no database URL, the homepage renders sample content.

## Connect PostgreSQL and edit content

1. Copy `.env.example` to `.env` and set `DATABASE_URL` to your PostgreSQL connection string.
2. Set any nonempty key of up to 1024 characters as `ADMIN_ACCESS_KEY` in `.env`. A randomly generated key is recommended. Keep it private.

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

3. Run `npm run db:deploy` and start or restart the dev server.
4. Visit [localhost:3000/admin](http://localhost:3000/admin) and sign in with the key. Edit the profile and add experience, projects, and tech stack entries. Lower display-order numbers appear first.

The starter content is a preview. After you connect a new database, the public site uses your database content. The editor uses a signed session cookie that expires after eight hours. Use HTTPS in production.

## Interaction

Set `GITHUB_USERNAME` in `.env` and restart the server to show the past year of activity from that account’s public GitHub contribution calendar. The portfolio caches the data for 10 minutes. With no username configured, development shows sample activity and production omits the calendar.

The hero name slides in from the right. Click or focus and activate a letter to toggle its dashed outline. The experience section pins while vertical scrolling moves overflowing cards from right to left. Scrolling back reverses the movement. Reduced-motion mode shows experience cards in a grid, and short viewports keep a manually scrollable row.

`npm run typecheck` checks TypeScript. `npm run build` builds the production app.

