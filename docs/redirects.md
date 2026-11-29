# Redirect log

HTTP 301s live in `next.config.mjs`. Do not implement SEO redirects in React Router or `window.location`.

| Date | From | To | Reason |
| --- | --- | --- | --- |
| 2026-11-29 | `/blog` (old dest `/news`) | `/blog` is now the listing | Blog system launched; reverse previous /blog → /news |
| 2026-11-29 | `/news` | `/blog` | Insights listing moved |
| 2026-11-29 | `/post/:slug` | `/blog/:slug` | Insight posts moved to the blog template |
