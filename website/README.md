# Coordo landing page

React, Tailwind CSS, Lucide, and Motion. The page uses sample data for its interactive demonstrations. It never connects to a ledger or database.

```sh
cd website
npm ci
npm run dev
```

Build with `npm run build`; preview with `npm run preview`. Static output is in `website/dist`. Production is the Vercel project `coordo` (https://coordo-cli.vercel.app/), connected to this repo with root directory `website`; every push to `main` that touches `website/` deploys. `.github/workflows/pages.yml` also publishes a mirror to GitHub Pages. Any other static host works too: root directory `website`, build command `npm run build`, output directory `dist`.

The atmosphere toggle persists locally. Task progression, team composition, storage selection, and the install dialog work without an agent CLI. Agent execution requires the separately installed Coordo CLI and configured tools.
