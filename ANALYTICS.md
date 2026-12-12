# Crash Adams brand-kit analytics
The site reads the last upstream-verified, publicly approved snapshot bundled into its assets. There is no per-visitor SheetDB or social provider request. A failed or malformed refresh leaves production unchanged. Only put data approved for public redistribution in the snapshot. Missing fields remain unavailable and the aggregate is suppressed unless every included account has coverage dated the same day. The historical 10.0B editorial statement is unchanged.

Initial verified scope: public @CrashAdams YouTube subscriber count displayed as 13.9M on December 12, 2026. The site does not substitute public lifetime views for date-window insights. For other accounts/metrics, add a reviewed public-only platform row with provenance and the exact date/period from authorized account exports; never commit raw exports or credentials.

## Enable weekly YouTube refresh
1. In a Crash Adams-owned Google Cloud project, enable YouTube Data API v3 and restrict a new API key to that API. Store the key as GitHub Actions repository secret `YOUTUBE_DATA_API_KEY`, not a Vite variable.
2. Create or reuse the existing Brand Kit Vercel project's production `main` Deploy Hook. Store that secret URL as GitHub Actions secret `ANALYTICS_DEPLOY_HOOK`, never as a public link. It provides an explicit same-project deployment path for validated bot writes. Leave repository and Vercel auth, domain, billing and branch settings unchanged; if branch policy rejects bot commits, stop and use the owner's normal review route rather than bypassing it.
3. Enable only once both are set using repository variable `ENABLE_ANALYTICS_REFRESH=true`. Run a manual workflow proof run via the approved account and verify the public page reports the saved date and count. An unset variable causes no data request or deployment. Refresh is scheduled Monday at 17:23 UTC when enabled. This updates YouTube subscribers only. Meta, TikTok, Snap and private analytics need separately authorized sources and scope.

Checks: `node --test tests/analytics-snapshot.test.mjs`, `npm run lint`, `npm run build`.
