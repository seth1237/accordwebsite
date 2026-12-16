# SEO click-gap plan — what is crucial (Dec 2026)

Prepared: 14 December 2026  
Site: https://accordmedical.co.ke  
Source: Search Console narrative for 6–12 Dec 2026 (brand CTR strong; category queries seen, not clicked)  
Status: **Documentation only — do not implement until approved**

---

## Verdict

The diagnosis is right: **impressions without clicks** on commercial category queries, while brand (`accord medical supplies ltd`) converts. That is mostly a **snippet + above-the-fold intent** problem, not a “write more blogs” problem.

Much of Week-1 title work from the earlier Nov plan is **already live** for laboratory / chemistry. Chasing another full rewrite of those titles alone will not close the gap. What is still missing on category pages is what buyers need to click and convert: **Kenya + quote language in the visible first screen, price-intent honesty, WhatsApp/phone CTA, and FAQs**.

| Theme from the plan | Crucial now? | Why |
| --- | --- | --- |
| Rewrite titles/meta for pages already getting impressions | **Yes — selective** | Lab titles already say “Clinical Chemistry… in Kenya”. Tighten meta + H1 for **price / quote / supplier** language; fix **cold-chain**, **dental**, **nitrous**, mortuary trolley snippets next. |
| Above-fold CTA + “request a quote for pricing” | **Yes — highest UI value** | Category template has H1 + lede + optional aside only. No WhatsApp/phone CTA. SERP clickers land on a thin catalogue header. |
| FAQ + FAQ schema on top categories | **Yes** | Blog already has FAQ schema. Categories do not. Matches zero-click / PAA style queries without inventing KES prices. |
| One clinical-chemistry hub + product → hub links | **Yes — light** | Hub = `/category/laboratory` (already). Reinforce product snippets linking back with “clinical chemistry analyser in Kenya”. Avoid new fake categories. |
| New `/category/doppler-ultrasound` hub | **No — not yet** | Imaging already explains renal/carotid/arterial Doppler and links QBit 7. A new category needs catalogue structure; first fix imaging title/H1/FAQ. |
| New mortuary hub page | **No — reuse cold-chain** | Live `/category/cold-chain` already lists mortuary cold rooms and trolleys, but the **SEO title still says “Medical Cold Chain \| Fridges & Freezers”** — that is the mismatch with mortuary queries. |
| New dental instruments hub | **No — reuse dental** | `/category/dental` already holds condensers, cowhorn, burnishers, forceps. Title/H1 still sell chairs & X-ray only. Rewrite that page, do not invent a second category. |
| Title format with “Price, Suppliers & Delivery” | **No as written** | Quote-based catalogue. Putting “Price” in the title without numbers invites bounce and looks like bait. Prefer “Request a quote” / “pricing on request”. |
| Blog posts for clinical chemistry | **Skip** | Agree with the plan. You already get impressions. |
| Chase Accord Healthcare / pharmaceuticals | **Skip** | Brand disambiguation already on site; do not target those queries. |
| Noindex junk one-impression queries (`yes`, `so`) | **Low** | Noise. Only noindex if a real thin URL is confirmed (login already noindex). |
| Image alt “Product in Kenya - Accord…” | **Later** | Useful for model queries (Danus 10, QBit 7, Zybio). Not the Dec CTR lever. |

---

## What is already true on the live site

Checked against production and `lib/seo.ts` / category template:

1. **`/category/laboratory`**  
   - Title: `Clinical Chemistry Laboratory Equipment in Kenya`  
   - H1: `Clinical chemistry laboratory equipment` (missing “in Kenya” in H1)  
   - Extra block already links semi-auto / fully auto / dry chemistry  
   - **Missing:** quote/price sentence, WhatsApp CTA, FAQ, phone in first viewport  

2. **Chemistry product snippets** (e.g. semi-automated) already use Kenya titles and link back to laboratory. Cannibalization is partly handled.

3. **Imaging** already has a Doppler aside pointing at QBit 7 for renal/carotid/arterial colour Doppler. No separate Doppler SKU (correct).

4. **Cold-chain category** contains mortuary cold room / trolley products, but SEO still reads as general medical fridges — bad match for `mortuary cold room` / `mortuary fridge price`.

5. **Dental category** contains instrument SKUs, but SEO sells chairs & X-ray — bad match for `condenser dental`, `dental cowhorn`, etc.

6. **Category pages** (`app/category/[...slug]/page.tsx`) have **no FAQ component and no CTA row**. Blog pages do.

7. **Prices** stay quote-based. Do not invent KES figures in titles or FAQs.

---

## Crucial work (ordered)

### A. Category page template (one change, many pages)

Add to the category layout (after H1/lede, before the product grid):

1. One line on pricing: *Price depends on model and configuration — request a quote for current pricing in Kenya.*  
2. CTA group: WhatsApp quote + phone (reuse existing company WhatsApp / tel).  
3. Optional FAQ block + FAQPage JSON-LD driven from `CATEGORY_SEO` (same pattern as blog).

**Implication:** Every category with a `CATEGORY_SEO` entry benefits. No new URLs. Biggest CTR-to-conversion bridge after the click.

### B. Rewrite five SEO clusters (copy in `lib/seo.ts` + a few product snippets)

Do **not** invent new routes unless the catalogue gains a real category.

| Priority | Live URL | Crucial change |
| --- | --- | --- |
| 1 | `/category/laboratory` | H1 → include “in Kenya”; meta → quote + Nairobi/countrywide + semi/fully automated; add 4 FAQs (price on request, semi vs fully, reagents, who uses them). |
| 2 | Chemistry analyser products | Keep specific H1s; ensure meta mentions Kenya + request a quote; keep hub links to laboratory with commercial anchors. |
| 3 | `/category/imaging` + QBit 7 | Title/H1 lean into “Doppler ultrasound… in Kenya”; FAQ for “how much / what for”; do **not** create `/category/doppler-ultrasound` yet. |
| 4 | `/category/cold-chain` | Reposition as mortuary + medical cold storage in Kenya (cold rooms, fridges, trolleys). Match mortuary queries without a new hub. Update mortuary trolley product snippet if needed. |
| 5 | `/category/dental` | Reposition as dental instruments **and** clinic equipment in Kenya (condenser, forceps, elevators + chairs/X-ray). |
| 6 | `/product/nitrous-cylinder` | Already has a Kenya snippet — refresh meta for supplier/quote language if CTR still 0. |

**Title pattern we should use (quote-safe):**

`[Thing] in Kenya | [Variant or use] | Accord Medical`

Avoid: `… | Price, Suppliers & Delivery …` unless prices are actually shown.

**Meta pattern:**

`[Thing] in Kenya from Accord Medical Supplies Ltd. [Variant 1], [Variant 2]. Request a quote — Nairobi warehouse and countrywide delivery. Call +254 729 115000.`

### C. Cannibalization (light, no new architecture)

- **Clinical chemistry:** Primary hub = `/category/laboratory`. Product pages keep model-specific H1s; all link to the hub. Spelling variants (analyzer/analyser) stay in body/FAQ, not as separate landing pages.  
- **Doppler:** Hub = `/category/imaging` until there is a real Doppler-only category in MySQL. Product = QBit 7 for color Doppler.  
- Nested category URLs already redirect to a single slug in `proxy.ts` / category page — keep that; no extra canonical project unless GSC shows duplicates.

### D. Explicitly defer

| Idea | When |
| --- | --- |
| New Doppler / mortuary / dental hub URLs | Only if sales needs a separate nav category and products are re-tagged in the catalogue |
| 300–500 words of “unique intro” per hub | After A+B; short lede + FAQ is enough for week 1 |
| Blog content for chemistry / Doppler | Not while impressions already exist |
| Image alt mass rewrite | After CTR moves; target Danus / QBit / Zybio product images first |
| Noindex of random 1-impression queries | Ignore unless a thin indexed URL is identified |
| Targeting Accord Healthcare / pharma | Never |

---

## Success check (2–4 weeks after deploy)

In Search Console (queries + pages):

1. CTR on `clinical chemistry laboratory equipment` / `clinical chemistry equipment` (and close variants) moves off 0% if positions stay roughly stable.  
2. Impressions may stay flat or dip briefly while snippets change — watch **clicks**, not only impressions.  
3. Brand query CTR should stay healthy; do not dilute homepage title with category keywords.  
4. If chemistry stays position 8–15 with still-zero CTR after title/CTA/FAQ, then add internal links from homepage topics / blog — not a new post farm.

---

## Suggested implementation sequence (when approved)

1. Category template: pricing line + WhatsApp/phone CTA.  
2. `CATEGORY_SEO` rewrites: laboratory, cold-chain (mortuary), dental, imaging (+ FAQs).  
3. Product snippet polish: chemistry pair, QBit 7, nitrous, mortuary trolley; hub backlinks.  
4. FAQ schema on categories.  
5. Re-check GSC; only then consider new category hubs or longer copy.

Nothing in steps 1–4 requires new catalogue categories or invented prices.
