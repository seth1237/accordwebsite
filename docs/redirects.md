# Redirect log

HTTP 301s live in `next.config.mjs`. Do not implement SEO redirects in React Router or `window.location`.

| Date | From | To | Reason |
| --- | --- | --- | --- |
| 2026-11-29 | `/blog` (old dest `/news`) | `/blog` is now the listing | Blog system launched; reverse previous /blog → /news |
| 2026-11-29 | `/news` | `/blog` | Insights listing moved |
| 2026-11-29 | `/post/:slug` | `/blog/:slug` | Insight posts moved to the blog template |
| 2026-12-07 | `/product/color-doppler-ultrasound-machine-renal-carotid-arterial` | `/product/ultrasound-machine-qbit-7` | GSC slug 404; QBit 7 is the listed color Doppler |
| 2026-12-07 | `/product/operating-theatre-setup-installation-kenya` | `/blog/the-theatre-setup` | Setup/installation is a guide, not a SKU |
| 2026-12-07 | `/product/cornley-electrolyte-analyzer` | `/product/electrolyte-analyzer-aft-800` | Cornley AFT-800 live slug |
| 2026-12-07 | `/product/autoclave-40-litre` | `/product/autoclaves-18l-24l-35l-50l-75l-100l-150l` | 40L searches map to 18–150L range |
| 2026-12-07 | `/product/cpap-machine-accessories-masks-tubing-humidifier` | `/product/cpap-machine` | Accessories quoted with the CPAP machine |
| 2026-12-07 | `/product/c-peptide-immunoassay-reagent` | `/category/immunoassay-reagents` | No standalone C-peptide SKU |
| 2026-12-07 | `/product/enzymatic-instrument-detergent` | `/category/cssd` | No standalone detergent SKU |
| 2026-12-07 | `/product/aed-trainer` | `/product/basic-life-support-training-manikin-cpr-aed` | AED trainer ships with BLS manikin |
