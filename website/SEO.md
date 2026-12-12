# Coordo search setup

Production: https://coordo-cli.vercel.app/. The GitHub Pages site is a mirror; all canonical and sitemap URLs point to production.

## Implemented

- Homepage title, description, canonical, social previews, SoftwareApplication data and readable initial HTML.
- Three static usage guides with unique titles/descriptions, self-canonicals, social metadata and TechArticle data. Their content comes from content/guides.json and is rendered by scripts/build-guides.mjs after Vite builds.
- Homepage and related-guide links make guides discoverable. Guides work without JavaScript; they reuse the production stylesheet.
- Sitemap includes only the four canonical content URLs. Do not invent lastmod dates on each deployment.
- Robots permits crawling and advertises the sitemap.

## Owner verification (not completed)

1. Open https://search.google.com/search-console/ and add a URL-prefix property for https://coordo-cli.vercel.app/ . A Domain property for vercel.app would require DNS access to that domain.
2. Choose HTML tag verification. Supply only the google-site-verification meta tag/value for this property; it is a public verification value, not a password or API token. Add it to website/index.html, deploy, and click Verify in Search Console.
3. Submit https://coordo-cli.vercel.app/sitemap.xml in Sitemaps.
4. Inspect the homepage and each guide with URL Inspection; test the live URL and request indexing where offered.
5. After data accumulates, review non-branded queries, impressions, clicks, CTR and average position by page. Also check indexing exclusions and Google's selected canonical. No search performance baseline exists yet.

## Initial search topics

- Homepage: AI coding agent coordination, shared agent ledger.
- /guides/coordinate-claude-code-and-codex/: using Claude Code and Codex together.
- /guides/multiple-agents-one-tool/: multiple roles/sessions in a single coding tool.
- /guides/how-coordo-lead-works/: Coordo planning, models and verification.

These are content hypotheses, not measured keyword volumes or ranking claims. Improve pages using actual questions and Search Console evidence. Add substantive examples and verified demonstrations; avoid duplicate keyword pages, fabricated testimonials or ratings. Link the site naturally from the project's GitHub and npm profiles. Indexing and rankings are search-engine decisions and are not guaranteed by a sitemap or structured data.

## Release checks

Build with npm run build. Check each guide with JavaScript disabled, all internal links/styles, unique metadata and canonical, JSON-LD parsing, sitemap URL status, mobile overflow and existing homepage interactions. Confirm the production HTML and build assets after deployment.
