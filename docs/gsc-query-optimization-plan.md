# Search Console optimisation plan

**Site:** https://accordmedical.co.ke  
**Data:** Google Search Console Performance, 7 days ending 26 Nov 2026 (your screenshot) plus OpenSEO GSC rows for 19–25 Nov 2026 (clicks, impressions, CTR, average position).  
**Status:** Implemented (sections 1–4). Section 5 items were left alone on purpose.

---

## What the week actually shows

Almost every click is a **brand** search. “accord medical supplies ltd” had 9 of ~14 clicks. Product and category searches are getting impressions with **zero clicks**.

That means two different jobs:

1. Stop the wrong Accord pages from stealing brand clicks.
2. Make product and category snippets worth clicking when Google already shows them.

We will **not** chase one-impression junk queries (`yes`, `pharmacy near me`, `director`, `website`, `accord?`, Kyrgyz hematology). They are noise.

---

## 1. Stop brand confusion (highest click risk)

Google is mixing **Accord Medical Supplies Ltd** (this shop) with **Accord Healthcare** (a pharmaceutical company).

| Query | Position | What Google showed | Problem |
|---|---|---|---|
| accord medical supplies ltd | 1.3 | Homepage (8 clicks), also About, Jobs, Contact, Products, Offers, Manufacturers apply, **Account login** | Too many URLs compete for the same brand name |
| accord medical supplies | 1.6 | **Jobs got the only click**; homepage/about/products also ranked | Jobs title looks like the company |
| accord healthcare / accord healthcare kenya / accord healthcare careers | 1.5–8.5 | Homepage and Jobs | People looking for the pharma firm land here |
| accord careers | 2.2 | Jobs | Fine if the snippet says Medical Supplies, not Healthcare |

**I will do**

- Homepage and About titles/descriptions: keep “Accord Medical Supplies Ltd”, add one plain line that we supply hospital equipment in Kenya and **are not Accord Healthcare**.
- Jobs title: `Careers at Accord Medical Supplies Ltd | Kenya` so it does not look like Accord Healthcare careers.
- Confirm account login stays `noindex` so it drops out of brand results.
- Manufacturer apply: `noindex, follow` (it is a form, not a brand page).
- About body: a short “Not Accord Healthcare” box with a link to products and contact.

**I will not do**

- Rename the company or add legal copy you have not approved.
- Block Jobs from Google (it already earns career clicks).

---

## 2. Improve snippets for queries already on page 1 (0 clicks)

These URLs already rank roughly in the top 10. The listing is being seen and skipped. Work is **title, meta description, H1, and the first paragraph**, plus Kenya in the snippet where the searcher is buying here.

| Query | Imp. | Pos. | Page I will edit |
|---|---|---|---|
| thermorolls | 12 | 7.3 | `/product/thermorolls` |
| manikins for medical training / adult manikins | 6+2 | 4.2 / 1.0 | `/category/medical-training-materials` |
| lamuno pro | 5 | 4.8 | `/product/lamuno-pro-immunoassay-analyzer` + existing insight post |
| c arm x ray machine / c arm machine | 4+2 | 3.3 / 10 | `/product/c-arm-x-ray-machine-plx-c7600` |
| implant removal set | 4 | 8.0 | `/product/implant-removal-set` |
| condenser dental | 4 | 7.3 | `/product/dental-condenser` |
| nitrous oxide kenya / nitrous oxide cylinder | 4+2 | 16 / 10.5 | `/product/nitrous-cylinder` |
| mortuary trolley | 3 | 6.0 | `/product/mortuary-dead-body-transfer-trolley-with-shelf` |
| rapid test kits / testing kit | 3+3 | ~10–11 | `/category/rapid-test-kits` |
| radiology supplies | 2 | 7.0 | `/category/imaging` |
| biomedical engineering services | 2 | 1.0 | `/biomedical-engineering-services.html` (snippet only; already #1) |
| cssd equipment | 2 | 1.5 | `/category/cssd` |
| icu machines | 2 | 1.0 | `/category/theatre-intensive-care-unit` |
| danus 10 | 2 | 9.5 | `/product/ultrasound-machine-danus-10` |
| dr x ray machine | 2 | 10.0 | `/product/portable-dr-x-ray-machine` |

**How I will change product titles**

Today many product tabs use the raw product name (`Thermorolls`), which is why CTR is 0 at position 7.

Pattern I will apply (only on the rows above, via code defaults + admin SEO fields where they exist):

- `{Product name} in Kenya | Accord Medical Supplies`
- Description: what it is, who uses it (hospital/lab/theatre), “request a quote” — no invented prices.

Category pages already have `CATEGORY_SEO` in `lib/seo.ts`. I will extend those entries for training manikins, rapid tests, imaging, CSSD, and theatre/ICU so H1 and meta match the queries above.

---

## 3. Fix pages that rank too weak for the demand (page 2+)

Titles alone will not move these. They need a clearer on-page match.

| Query | Imp. | Pos. | Page | Change |
|---|---|---|---|---|
| semi automated clinical chemistry analyzer | 9 | 71 | `/product/automated-biochemistry-semi` | Rename visible H1/title to include “semi-automated clinical chemistry analyser”; first paragraph states Kenya hospital labs |
| clinical chemistry laboratory equipment / clinical chemistry equipment | 8+7 | ~76–80 | `/category/laboratory` | Add “clinical chemistry” into title, lede, and a short chemistry subsection that links the semi-auto and fully auto analysers |
| how to set up an operation theatre / operating theatre setup | 2+1 | 19.5 / 79 | `/post/the-theatre-setup` | Expand the insight with a practical setup list and links to theatre products (no medical advice) |
| homecare furniture | 3 | 8.3 | wrongly showing `/category/furniture` | Point Google at `/category/homecare` with furniture/mobility wording, or add a line on homecare + a link from hospital furniture |
| nitrous oxide kenya | 4 | 16 | nitrous product | Kenya + cylinder/tank wording in title and first line |
| renal doppler ultrasound… | 4 | 9.3 | `/category/imaging` (too generic) | Prefer a specific ultrasound product if we have one; otherwise imaging page H1/lede mentions diagnostic ultrasound in Kenya |

---

## 4. Lightweight internal links (so the right URL is chosen)

Brand query “accord medical supplies” currently clicks through to **Jobs**. I will add, without a redesign:

- Homepage: one sentence under the catalogue pointing to About, Jobs, and Contact with distinct labels (`Careers`, not the company name alone).
- Jobs page: first line “Careers at Accord Medical Supplies Ltd — not Accord Healthcare.”
- Laboratory category: links to chemistry analysers named in Search Console.
- Theatre insight post: links to `/category/theatre-intensive-care-unit`.
- Lamuno product: link to the Lamuno insight post and back.

---

## 5. What I will leave alone

- Homepage layout and the shop grid.
- Kenya Analytics / admin work.
- Queries with 1 impression unless they sit on a page we are already editing.
- Adding prices into titles (`anesthesia machine price in kenya`, `delivery bed price in kenya`) unless you want quote CTAs only — we still will not invent KES figures.
- New landing pages for “top medical equipment suppliers in kenya” this round (1 impression, position ~23). Brand + product CTR comes first.

---

## 6. Files I expect to touch after you approve

- `app/page.tsx` — homepage meta and a short disambiguation line
- `app/about.html/page.tsx` — Not Accord Healthcare box
- `app/jobs/page.tsx` — title/description/lede
- `app/manufacturers/apply/page.tsx` — noindex
- `lib/seo.ts` — category SEO strings; maybe default product title helper
- `app/product/[slug]/page.tsx` — default title pattern when admin SEO title is empty
- `lib/news.ts` and `app/post/[slug]/page.tsx` — theatre setup copy
- Category copy only through `CATEGORY_SEO` (no new routes)
- Product-specific titles: prefer **admin product SEO fields** if those products already have them; otherwise a small map in `lib/seo.ts` for the dozen SKUs in the table so we do not rewrite the whole catalogue

---

## 7. How we will know it worked

Use Search Console Performance, Kenya, 28 days, compared to the previous 28:

- Brand: clicks on `/` and `/about.html` stay at least as high; `/jobs` keeps career queries, not the main brand query.
- Non-brand: CTR on thermorolls, manikins, Lamuno Pro, C-arm, implant set, dental condenser, nitrous, mortuary trolley.
- Laboratory / chemistry analyser queries: position moving up from the 70s is a later check (content match, not overnight).

Indexing fixes from the coverage spreadsheet are separate; this plan is **query CTR and the right landing URL**.

---

## Approval

Reply with one of:

1. **Do all of it**
2. **Brand + snippet work only** (sections 1–2, skip chemistry/theatre expansions)
3. **Change X, skip Y**
