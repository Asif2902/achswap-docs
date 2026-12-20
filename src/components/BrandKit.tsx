import React, { useState } from 'react';

const REPO_BASE = 'https://github.com/Achswap/brand-kit/blob/main';

type AssetCardItem = {
  title: string;
  usage: string;
  preview: string;
  canvas: 'light' | 'dark' | 'blue';
  kind: 'lockup' | 'symbol';
  svgHref?: string;
  pngHref: string;
  githubPath: string;
};

const LOCKUP_ITEMS: AssetCardItem[] = [
  {
    title: 'Primary Blue Lockup',
    usage: 'Light surfaces, white documents, and editorial layouts.',
    preview: '/img/brand/achswap-lockup-blue.svg',
    canvas: 'light',
    kind: 'lockup',
    svgHref: '/img/brand/achswap-lockup-blue.svg',
    pngHref: '/img/brand/achswap-lockup-blue.png',
    githubPath: 'logos/lockup/achswap-lockup-blue.svg',
  },
  {
    title: 'White Lockup (Dark Surface)',
    usage: 'Dark UI headers, decks, and #0D1117 backgrounds.',
    preview: '/img/brand/achswap-lockup-white.svg',
    canvas: 'dark',
    kind: 'lockup',
    svgHref: '/img/brand/achswap-lockup-white.svg',
    pngHref: '/img/brand/achswap-lockup-white.png',
    githubPath: 'logos/lockup/achswap-lockup-white.svg',
  },
  {
    title: 'White Lockup (Brand Blue)',
    usage: 'Brand announcements, banners, and #003579 surfaces.',
    preview: '/img/brand/achswap-lockup-white.svg',
    canvas: 'blue',
    kind: 'lockup',
    svgHref: '/img/brand/achswap-lockup-white.svg',
    pngHref: '/img/brand/achswap-lockup-white.png',
    githubPath: 'logos/lockup/achswap-lockup-white-on-blue.png',
  },
];

const SYMBOL_ITEMS: AssetCardItem[] = [
  {
    title: 'Blue Symbol',
    usage: 'Default mark on light backgrounds.',
    preview: '/img/brand/achswap-symbol-blue.svg',
    canvas: 'light',
    kind: 'symbol',
    svgHref: '/img/brand/achswap-symbol-blue.svg',
    pngHref: '/img/brand/achswap-symbol-blue.png',
    githubPath: 'logos/symbol/achswap-symbol-blue.svg',
  },
  {
    title: 'White Symbol (Dark)',
    usage: 'Default mark on dark interfaces (#0D1117).',
    preview: '/img/brand/achswap-symbol-white.svg',
    canvas: 'dark',
    kind: 'symbol',
    svgHref: '/img/brand/achswap-symbol-white.svg',
    pngHref: '/img/brand/achswap-symbol-white.png',
    githubPath: 'logos/symbol/achswap-symbol-white.svg',
  },
  {
    title: 'White Symbol (Brand Blue)',
    usage: 'App badges and high-emphasis brand tiles.',
    preview: '/img/brand/achswap-symbol-white.svg',
    canvas: 'blue',
    kind: 'symbol',
    svgHref: '/img/brand/achswap-symbol-white.svg',
    pngHref: '/img/brand/achswap-symbol-white.png',
    githubPath: 'logos/symbol/achswap-symbol-white.svg',
  },
  {
    title: 'Black Monochrome',
    usage: 'Single-color print, stamps, and monochrome partner strips.',
    preview: '/img/brand/achswap-symbol-black.svg',
    canvas: 'light',
    kind: 'symbol',
    svgHref: '/img/brand/achswap-symbol-black.svg',
    pngHref: '/img/brand/achswap-symbol-black.png',
    githubPath: 'logos/symbol/achswap-symbol-black.svg',
  },
];

type IconItem = {
  title: string;
  spec: string;
  preview: string;
  pngHref: string;
  githubPath: string;
};

const ICON_ITEMS: IconItem[] = [
  {
    title: 'Brand Blue Tile',
    spec: '512 × 512 PNG · 256 / 1024 on GitHub',
    preview: '/img/brand/achswap-icon-blue-512.png',
    pngHref: '/img/brand/achswap-icon-blue-512.png',
    githubPath: 'icons/achswap-icon-blue-1024.png',
  },
  {
    title: 'Dark Tile',
    spec: '1536 × 1536 PNG · #0D1117',
    preview: '/img/brand/achswap-icon-dark-1536.png',
    pngHref: '/img/brand/achswap-icon-dark-1536.png',
    githubPath: 'icons/achswap-icon-dark-1536.png',
  },
  {
    title: 'Light Tile',
    spec: '1536 × 1536 PNG · #FFFFFF',
    preview: '/img/brand/achswap-icon-light-1536.png',
    pngHref: '/img/brand/achswap-icon-light-1536.png',
    githubPath: 'icons/achswap-icon-light-1536.png',
  },
];

type ColorToken = {
  name: string;
  hex: string;
  rgb: string;
  cssVar: string;
  role: string;
  contrast: string;
  lightSwatch?: boolean;
};

const BRAND_COLORS: ColorToken[] = [
  {
    name: 'AchSwap Blue',
    hex: '#003579',
    rgb: '0, 53, 121',
    cssVar: '--achswap-blue',
    role: 'Primary brand color, icons, light-mode marks & buttons',
    contrast: '11.8:1 with #FFFFFF (AAA)',
  },
  {
    name: 'White',
    hex: '#FFFFFF',
    rgb: '255, 255, 255',
    cssVar: '--achswap-white',
    role: 'Dark-mode text & marks, light-mode surfaces',
    contrast: '18.9:1 on #0D1117 (AAA)',
    lightSwatch: true,
  },
  {
    name: 'Background Dark',
    hex: '#0D1117',
    rgb: '13, 17, 23',
    cssVar: '--achswap-bg-dark',
    role: 'Primary dark-mode application canvas',
    contrast: 'Default dark canvas',
  },
  {
    name: 'Surface Dark',
    hex: '#161B22',
    rgb: '22, 27, 34',
    cssVar: '--achswap-surface-dark',
    role: 'Cards, panels, drawers, and elevated dark surfaces',
    contrast: '5.6:1 with #8B949E (AA)',
  },
  {
    name: 'Muted Text',
    hex: '#8B949E',
    rgb: '139, 148, 158',
    cssVar: '--achswap-muted',
    role: 'Secondary labels, captions, and metadata on dark UI',
    contrast: '6.2:1 on #0D1117 (AA+)',
  },
  {
    name: 'Blue Light Accent',
    hex: '#6BA3E8',
    rgb: '107, 163, 232',
    cssVar: '--achswap-blue-light',
    role: 'Accessible link & interactive accent on dark surfaces',
    contrast: '7.2:1 on #0D1117 (AAA)',
  },
];

function AssetCard({ item }: { item: AssetCardItem }) {
  const previewSrc = item.preview;
  const svgSrc = item.svgHref ?? '';
  const pngSrc = item.pngHref;
  const fileBase = item.pngHref.split('/').pop()?.replace(/\.png$/, '') ?? 'achswap-asset';

  return (
    <div className="brand-card">
      <div className={`brand-card__stage brand-card__stage--${item.canvas} brand-card__stage--${item.kind}`}>
        <img src={previewSrc} alt={item.title} loading="lazy" />
      </div>
      <div className="brand-card__body">
        <div className="brand-card__title">{item.title}</div>
        <p className="brand-card__usage">{item.usage}</p>
        <div className="brand-card__actions">
          {item.svgHref && (
            <a className="brand-pill" href={svgSrc} download={`${fileBase}.svg`}>
              SVG
            </a>
          )}
          <a className="brand-pill" href={pngSrc} download={`${fileBase}.png`}>
            PNG
          </a>
          <a
            className="brand-pill brand-pill--ghost"
            href={`${REPO_BASE}/${item.githubPath}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub ↗
          </a>
        </div>
      </div>
    </div>
  );
}

export function BrandLogoGrid() {
  return (
    <div className="brand-showcase">
      <div className="brand-grid brand-grid--lockups">
        {LOCKUP_ITEMS.map((item) => (
          <AssetCard key={item.title} item={item} />
        ))}
      </div>
      <div className="brand-grid brand-grid--symbols">
        {SYMBOL_ITEMS.map((item) => (
          <AssetCard key={item.title} item={item} />
        ))}
      </div>
    </div>
  );
}

export function BrandIconGrid() {
  return (
    <div className="brand-grid brand-grid--icons">
      {ICON_ITEMS.map((item) => {
        const src = item.preview;
        const fileName = item.pngHref.split('/').pop() ?? 'achswap-icon.png';
        return (
          <div key={item.title} className="brand-card brand-card--icon">
            <div className="brand-card__icon-stage">
              <img src={src} alt={item.title} loading="lazy" />
            </div>
            <div className="brand-card__body">
              <div className="brand-card__title">{item.title}</div>
              <p className="brand-card__usage">{item.spec}</p>
              <div className="brand-card__actions">
                <a className="brand-pill" href={src} download={fileName}>
                  PNG
                </a>
                <a
                  className="brand-pill brand-pill--ghost"
                  href={`${REPO_BASE}/${item.githubPath}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub ↗
                </a>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function BrandColorPalette() {
  const [copied, setCopied] = useState<string | null>(null);

  const copyHex = (hex: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(hex).catch(() => {});
    }
    setCopied(hex);
    setTimeout(() => {
      setCopied((prev) => (prev === hex ? null : prev));
    }, 1500);
  };

  return (
    <div className="brand-color-grid">
      {BRAND_COLORS.map((c) => (
        <div key={c.hex} className="brand-swatch">
          <button
            type="button"
            className={`brand-swatch__chip${c.lightSwatch ? ' brand-swatch__chip--light' : ''}`}
            style={{ backgroundColor: c.hex }}
            onClick={() => copyHex(c.hex)}
            aria-label={`Copy ${c.name} hex ${c.hex}`}
            title={`Click to copy ${c.hex}`}
          >
            <span className="brand-swatch__badge">
              {copied === c.hex ? 'Copied' : c.hex}
            </span>
          </button>
          <div className="brand-swatch__meta">
            <div className="brand-swatch__head">
              <strong>{c.name}</strong>
              <code>{c.cssVar}</code>
            </div>
            <div className="brand-swatch__rgb">RGB {c.rgb} · {c.contrast}</div>
            <p className="brand-swatch__role">{c.role}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function BrandClearSpace() {
  const logoSrc = '/img/brand/achswap-lockup-blue.svg';
  const logoWhiteSrc = '/img/brand/achswap-lockup-white.svg';

  return (
    <figure className="brand-spec">
      <div className="brand-spec__box" aria-label="Clear-space diagram showing 0.5x padding on all sides of the AchSwap lockup">
        <span className="brand-spec__tag brand-spec__tag--top">0.5×</span>
        <span className="brand-spec__tag brand-spec__tag--bottom">0.5×</span>
        <span className="brand-spec__tag brand-spec__tag--left">0.5×</span>
        <span className="brand-spec__tag brand-spec__tag--right">0.5×</span>
        <div className="brand-spec__inner">
          <img className="brand-spec__img--light" src={logoSrc} alt="AchSwap lockup clear space" />
          <img className="brand-spec__img--dark" src={logoWhiteSrc} alt="AchSwap lockup clear space" />
        </div>
      </div>
      <figcaption className="brand-spec__caption">
        Keep clear space equal to at least <strong>0.5× the symbol height</strong> on all four sides. Minimum rendered size: <strong>100 px wide</strong> for the horizontal lockup and <strong>24 px tall</strong> for the standalone symbol.
      </figcaption>
    </figure>
  );
}
