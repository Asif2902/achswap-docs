---
id: brand
slug: /brand
title: Brand guidelines
sidebar_label: Brand guidelines
description: "Official AchSwap logos, icons, color palette, typography, clear-space rules, and downloadable source assets for partners, integrators, and press."
---

import { BrandLogoGrid, BrandIconGrid, BrandColorPalette, BrandClearSpace } from '@site/src/components/BrandKit';

# Brand guidelines

Use these guidelines when referring to **AchSwap** in wallets, aggregators, ecosystem directories, partner integrations, presentations, or press coverage.

- **Public guidelines:** `docs.achswap.app/brand`
- **Source assets repository:** **[github.com/Achswap/brand-kit](https://github.com/Achswap/brand-kit)**
- **Co-marketing & approvals:** [support@achswap.app](mailto:support@achswap.app)

## Name and spelling

Always write **AchSwap** as a single word with a capital **A** and a capital **S**.

| Correct | Avoid |
| --- | --- |
| **AchSwap** | `Achswap`, `ACHSWAP`, `achswap`, `Ach Swap`, `Ach-Swap` |
| **AchSwap V2 / V3** | `AchSwap v2`, `ACHSWAP V3` |
| **AchSwap Developer API** | `Ach API`, `Achswap API` |

In code, URLs, and handles, use the exact platform form (`trade.achswap.app`, `docs.achswap.app`, `@AchProtocol`, `github.com/Achswap`).

## Logos

AchSwap provides two official marks:

- **Horizontal lockup** — preferred whenever space allows (headers, partner slides, documentation, press graphics).
- **Symbol mark** — use in compact spaces, navigation bars, token/protocol lists, or where the name "AchSwap" already appears next to the icon.

Prefer **SVG** on the web and in design tools where `Inter` is available. Use the **1800 × 560 PNG** lockups in slide decks, PDFs, or environments where custom web fonts cannot be loaded. Pre-backed lockup banners (`blue-on-white`, `white-on-blue`, `white-on-dark`) are also included in [github.com/Achswap/brand-kit](https://github.com/Achswap/brand-kit/tree/main/logos/lockup).

<BrandLogoGrid />

## Listing and app icons

Listing icons are supplied as **unrounded square tiles** (`256`, `512`, `1024`, and `1536 px` PNG) so wallets, exchanges, analytics directories (DeFiLlama, CoinGecko, CoinMarketCap), and social platforms can apply their own corner radius or circular mask cleanly without double-rounding.

<BrandIconGrid />

## Clear space and minimum size

Maintain clear space equal to at least **0.5× the symbol height** on all four sides of the mark. Never place text, borders, partner logos, or UI controls inside this zone.

<BrandClearSpace />

| Asset | Minimum digital size | Notes |
| --- | --- | --- |
| **Horizontal lockup** | `100 px` wide (`28 px` tall) | Switch to the standalone symbol below `100 px`. |
| **Symbol mark** | `24 px` tall | Keep centered inside square containers. |
| **Listing icon tile** | `32 × 32 px` | Use the `512 × 512` or `1024 × 1024` PNG source and scale down cleanly. |

## Color palette

Click any swatch below to copy its HEX code. Full machine-readable tokens are available in [`tokens/tokens.css`](https://github.com/Achswap/brand-kit/blob/main/tokens/tokens.css) and [`tokens/tokens.json`](https://github.com/Achswap/brand-kit/blob/main/tokens/tokens.json).

<BrandColorPalette />

### Contrast rules

- **Light surfaces (`#FFFFFF`):** Use **AchSwap Blue (`#003579`)** for the logo, buttons, and links (`11.8:1` AAA contrast).
- **Dark surfaces (`#0D1117` / `#161B22`):** Use **White (`#FFFFFF`)** for the logo and primary text (`18.9:1` AAA) and **Blue Light Accent (`#6BA3E8`)** for interactive links (`7.2:1` AAA). Never place `#003579` marks or small text directly on dark surfaces (`1.6:1` contrast).
- **Brand Blue surfaces (`#003579`):** Use **White (`#FFFFFF`)** exclusively for marks and text.

## Typography

| Role | Typeface | Weights | Usage |
| --- | --- | --- | --- |
| **Primary UI & display** | **Inter** | `400`, `500`, `600`, `700` | Body copy (`400`), labels (`500`), controls & subheadings (`600`), headings (`700`). |
| **Monospace & technical** | **JetBrains Mono** | `400`, `500`, `600` | Contract addresses, hashes, API payloads, code samples, and tabular figures. |

```css title="tokens.css"
:root {
  --achswap-blue: #003579;
  --achswap-white: #ffffff;
  --achswap-bg-dark: #0d1117;
  --achswap-surface-dark: #161b22;
  --achswap-muted: #8b949e;
  --achswap-blue-light: #6ba3e8;
  --achswap-font-sans: "Inter", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --achswap-font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
```

Font binaries are intentionally omitted from the brand kit repository; load `Inter` and `JetBrains Mono` from Google Fonts or your application's font bundle.

## Usage rules

| Do | Don't |
| --- | --- |
| Use the official SVG or high-resolution PNG files directly from [github.com/Achswap/brand-kit](https://github.com/Achswap/brand-kit). | Stretch, skew, rotate, crop, or redraw the symbol or wordmark. |
| Pair the **Blue** mark with light surfaces and the **White** mark with dark (`#0D1117`) or Brand Blue (`#003579`) surfaces. | Place the `#003579` logo on dark backgrounds, apply gradients, glow effects, or drop shadows, or recolor the mark. |
| Keep at least `0.5×` clear space around the logo and write **AchSwap** in camel case. | Combine the AchSwap symbol with your own product name or imply endorsement/partnership without written approval. |
| Let platforms crop or round the square `icons/` tiles automatically. | Double-round or add extra borders around the square icon tiles. |

## Asset inventory & licensing

All source files live in **[github.com/Achswap/brand-kit](https://github.com/Achswap/brand-kit)**:

- `logos/symbol/` — Transparent SVG & PNG marks in Blue, White, and Black.
- `logos/lockup/` — Transparent SVG & PNG lockups (Blue, White) plus pre-backed PNG banners (`blue-on-white`, `white-on-blue`, `white-on-dark`).
- `icons/` — Square listing & social avatar PNG tiles (`256`, `512`, `1024`, `1536`).
- `tokens/` — `tokens.css` and `tokens.json` design tokens.

Brand marks are provided under the usage terms in [`LICENSE`](https://github.com/Achswap/brand-kit/blob/main/LICENSE) for accurate reference, listings, integrations, and press. Design tokens in `tokens/` may be copied freely.
