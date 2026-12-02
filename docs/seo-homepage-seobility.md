# Homepage Seobility report — what is worth changing

Prepared: 2 December 2026  
URL checked: `https://accordmedical.co.ke/`  
Source: Seobility on-page checker (score 77%)

This note is an investigation only. **Do not implement until marketing / SEO agrees the trade-offs.**

---

## Verdict in one screen

| Seobility item | Real issue? | Worth doing? | Why |
| --- | --- | --- | --- |
| Too many internal links (623) | **Yes** | **Yes — highest value** | Homepage HTML lists every product in the category sidebar (and again in header/mobile mega menus). That is crawl noise, not a useful homepage. |
| Duplicate / empty link text | Side-effect of the above + icon links | Do with the link cleanup | Repeated “View”, “Request Quote”, “Products”. One icon-only header social/logo link. |
| Title 605px vs 580px cap | Cosmetic | **Maybe — tiny change** | Title is slightly over Seobility’s pixel cap. Google still shows it. Shortening must not drop brand or “Kenya”. |
| H1 words not in body | Weak signal | **Maybe — one sentence** | H1 is “Medical Equipment Supplier in Kenya”. Body says equipment + Kenya, but not the word **supplier**. Easy, low risk. |
| Too many JS files (9) | Normal Next.js | **No** | Framework chunks + analytics. Cutting files would mean dropping features or a rewrite. |
| Response time 0.93s vs 0.4s | Partly real | **Later, not for this report** | Homepage is `force-dynamic` and waits on catalogue MySQL. Caching helps; live offers/prices must stay correct. |
| `Server` HTTP header | Hosting, not the app | **No (app)** | Next already hides `X-Powered-By`. The web server name is nginx/Caddy/hosting. Hide it in the VPS config if wanted. |
| Backlinks / referring domains | Off-site | **No (code)** | Cannot be fixed in React. Needs PR, directories, and third-party pages. |
| Full-site audit upsell | Product pitch | Ignore | Seobility selling Premium. |

Google Search Console and buyer CTR matter more than this tool’s 77%. Do not chase every Seobility row.

---

## 1. Internal links (623) — the only structural problem

### What the tool saw

Seobility flags **>100–150 internal links** as “too many”. The homepage HTML currently contains on the order of **hundreds of product URLs**.

### Where they come from (code)

1. **`ShopShell` + `CategorySidebar` on the homepage** (`app/page.tsx` wraps the home shop in `ShopShell`).  
   The sidebar renders **every product name as a `<Link>`** inside each category panel. Collapsed panels are still in the HTML. If the catalogue has ~500 SKUs, that alone is most of the 623 links.

2. **Header mega menu** (`components/site-header-nav.tsx`): each category + up to 5 product links + “View all”. That HTML is on every page, including home.

3. **Mobile drawer** repeats category/product links.

4. **Product cards** on home: image/title link + “View” (two links to the same product). Offers grid can add more.

5. Header, footer, socials, category chips — a few dozen, which is normal.

Duplicate anchors (“View”, “Products”, “Request Quote”) and “1 link without anchor text” (icon-only social or logo) are side-effects of this density, not a separate SEO crisis.

### If we reduce homepage product links

**Would help**

- Cleaner homepage for crawlers: equity goes to `/products`, `/category/…`, featured SKUs, Contact, Blog.
- Smaller HTML (report: ~300 KB). Faster TTFB/LCP a little.
- Seobility “Links 25%” would rise a lot because that score is almost entirely this metric.

**Would hurt / change**

- Crawlers would discover long-tail products from **category and product pages**, not from the homepage dump. That is how Google expects a catalogue to work. Indexing of deep SKUs should stay fine if `/products`, categories, and `sitemap.xml` stay complete.
- Users who used the **left sidebar on the homepage** to jump to a named SKU would open a category (or use search) instead.
- If we **lazy-render** sidebar product lists only after click, UX can stay similar, but those URLs disappear from first HTML (good for this audit, slightly fewer raw `<a>` for bots on `/`).

**Recommended shape (when approved)**

- Homepage: **do not mount the full product list in the sidebar.** Categories only (or omit `ShopShell` on `/` and keep `HomeCategoryMenu`).
- Keep the full sidebar on `/products` and `/category/…` where it belongs.
- Header mega: keep **categories + “View all”**; drop or cut the 5 product teasers if we still sit over ~150 links.
- Product cards: one link per card (wrap the whole card), drop the extra “View” `<a>`.
- Icon links: keep `aria-label` (already there). Optional visible text is accessibility, not ranking.

**Do not** nofollow internal product links or hide them with `display:none` while leaving them in HTML — crawlers still count them, and hiding looks like a hack.

---

## 2. Title slightly over 580 pixels — optional

Current:

`Accord Medical Supplies Ltd | Medical Equipment Supplier in Kenya`

Seobility measures **pixels**, not characters. 605 vs 580 is a few characters. Google may truncate with an ellipsis in some SERPs.

**If we shorten**

Examples that stay on-brand:

- `Accord Medical Supplies | Medical Equipment Supplier in Kenya`
- `Accord Medical Supplies Ltd | Equipment Supplier in Kenya`

**Implications**

- Pixel check would pass.
- Must keep **Accord Medical Supplies** (brand / disambiguation vs Accord Healthcare) and **Kenya**.
- Changing the default title also changes the homepage Google snippet. Recheck Search Console CTR after 2–4 weeks.
- Open Graph / social titles follow the same string unless we split `title` vs `og:title`.

**Worth it:** only if we want a cleaner snippet. Not a ranking lever.

---

## 3. H1 vs body text — optional one sentence

H1: **Medical Equipment Supplier in Kenya**  
Hero body talks about hospital/lab/theatre equipment and Kenya, not the word **supplier**.

Seobility wants H1 tokens to reappear in body copy. Google is less mechanical, but one matching sentence is cheap and honest.

**If we add** something like: “Accord Medical Supplies Ltd is a medical equipment supplier in Kenya.”

**Implications**

- Satisfies the checker; slightly stronger keyword alignment with the title.
- Must stay grammatical and not stuff “supplier” repeatedly.
- Does not replace the 623-link issue.

---

## 4. JavaScript file count (9) — not worth a project

Typical Next.js homepage: runtime, framework, page chunk, vendors, plus Vercel Analytics and Metricool.

**If we cut files**

- Removing Analytics/Metricool: fewer JS files, less third-party, worse marketing measurement.
- Combining chunks: Next already splits for caching; bundling everything into one file often **hurts** repeat visits.
- SPA rewrite or dropping React: out of scope.

**Worth it:** no, except the image/cache work already done separately (Lighthouse), not Seobility’s file count.

---

## 5. Response time 0.93s — real, but a different project

Homepage is `export const dynamic = 'force-dynamic'` and loads the live catalogue from MySQL on every request.

**If we cache the homepage (e.g. 30–120s revalidate)**

- TTFB can drop toward the 0.4s guideline on a warm cache.
- Offers, stock, and “on offer” blocks could be up to that many seconds stale.
- Admin price/offer edits would not appear instantly on `/`.

**Worth it later**, as a performance ticket with an explicit cache TTL. Do not treat it as an on-page SEO emergency.

HTML size ~300 KB is mostly the link dump in (1). Shrinking links shrinks the document without a cache project.

---

## 6. Server header “web server version”

The app already disables `X-Powered-By`. A `Server: nginx/…` (or similar) header comes from the **VPS reverse proxy**.

**If we hide it:** one line in nginx/Caddy. Tiny security-through-obscurity. **No SEO ranking effect.** Optional ops change, not a Next.js change.

---

## 7. External factors (backlinks 15%)

Seobility: few referring domains. That is **off-site**. Code cannot mint quality backlinks.

Useful later (not this ticket): Google Business Profile, supplier/association pages, hospital project write-ups that third parties cite, disambiguation pages so “Accord Medical Supplies Ltd” is not confused with Accord Healthcare.

---

## 8. What we should not do

- Do not buy Seobility Premium to “fix” this URL.
- Do not keyword-stuff the homepage to force H1 words into every paragraph.
- Do not add `hreflang` (single language, Kenya site).
- Do not add `rel=next/prev` (homepage is not paginated).
- Do not strip the header/footer nav to game link count.
- Do not noindex `/` or block `/product/` in robots to reduce links.

---

## Suggested order if we implement later

1. **Homepage link graph** (sidebar categories-only; one link per product card; maybe trim mega product teasers). Re-run Seobility and crawl with `curl`/view-source to count `<a href="/product/`.
2. **Optional:** one body sentence that includes “medical equipment supplier in Kenya”.
3. **Optional:** shorten homepage `<title>` by ~3–8 characters; watch GSC CTR.
4. **Later:** homepage caching TTL, agreed with sales (offers freshness).
5. **Ops:** hide `Server` header if desired.

Nothing in 2–5 unblocks rankings the way (1) cleans crawl budget on the money page.
