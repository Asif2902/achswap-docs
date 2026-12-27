// Generates files for LLMs, coding agents, and offline readers at build time (https://llmstxt.org):
//   /llms.txt          an index of every page, grouped like the sidebar, with one-line descriptions
//   /llms-full.txt     every page's Markdown in sidebar order, in one file
//   /achswap-docs.md   downloadable single-file Markdown bundle of the entire documentation, auto-regenerated on every deploy
//   /<page>.md         each page's Markdown, next to its HTML (e.g. /developers/api-reference.md)
// Source is the docs' own Markdown: front matter and MDX imports are removed, site-relative links are made
// absolute, and the two illustrative React diagrams are replaced by their text descriptions.
const fs = require('fs');
const path = require('path');

const SITE = 'https://docs.achswap.app';

// The interactive SVG components, as text, for readers that cannot render them.
const COMPONENT_TEXT = {
  V2V3Comparison:
    '> Diagram (illustrative): V2 spreads a deposit thinly across every price from zero to infinity; V3 puts the same deposit between a chosen minimum and maximum price, providing more liquidity there, but only while the price is inside the range.',
  RangeStates:
    '> Diagram (illustrative): a V3 position holds only the base token when the price is below its range, both tokens (and earns fees) when the price is inside it, and only the quote token when the price is above it. A range entirely above the current price is funded with the base token alone; entirely below it, with the quote token alone.',
  BrandLogoGrid:
    '> Assets: Horizontal lockups (Primary Blue `#003579`, White on `#0D1117`, White on `#003579`) and standalone symbol marks (Blue, White, Black) in SVG and PNG — full source files at https://github.com/Achswap/brand-kit/tree/main/logos.',
  BrandIconGrid:
    '> Assets: Square listing & avatar PNG tiles (`256`, `512`, `1024` brand blue `#003579`; `1536` dark `#0D1117` and light `#FFFFFF`) — full source files at https://github.com/Achswap/brand-kit/tree/main/icons.',
  BrandColorPalette:
    '> Colors: AchSwap Blue `#003579` (RGB 0, 53, 121; `--achswap-blue`), White `#FFFFFF` (RGB 255, 255, 255; `--achswap-white`), Background Dark `#0D1117` (RGB 13, 17, 23; `--achswap-bg-dark`), Surface Dark `#161B22` (RGB 22, 27, 34; `--achswap-surface-dark`), Muted Text `#8B949E` (RGB 139, 148, 158; `--achswap-muted`), Blue Light Accent `#6BA3E8` (RGB 107, 163, 232; `--achswap-blue-light`).',
  BrandClearSpace:
    '> Clear-space spec: Keep clear space equal to at least 0.5x the symbol height on all four sides. Minimum rendered size: 100 px wide for the horizontal lockup and 24 px tall for the standalone symbol.',
};

const GROUPS = [
  {
    title: 'Guides',
    match: (id) =>
      /^(introduction|getting-started\/|achswap\/|ai\/|quests\/|help\/|brand$)/.test(id) ||
      /^technical\/(faq|glossary)$/.test(id),
  },
  {title: 'Developer API', match: (id) => id.startsWith('developers/')},
  {title: 'Technical reference', match: (id) => id.startsWith('technical/')},
];

function frontMatter(source) {
  const m = source.match(/^---\n([\s\S]*?)\n---\n/);
  const data = {};
  if (m) {
    for (const line of m[1].split('\n')) {
      const kv = line.match(/^([a-z_]+):\s*(.*)$/);
      if (!kv) continue;
      let v = kv[2].trim();
      if (v.startsWith('"')) {
        try {
          v = JSON.parse(v);
        } catch {
          /* keep raw */
        }
      }
      data[kv[1]] = v;
    }
  }
  return {data, body: m ? source.slice(m[0].length) : source};
}

function sidebarOrder(sidebars) {
  const ids = [];
  const visit = (items) => {
    for (const item of items) {
      if (typeof item === 'string') ids.push(item);
      else if (item.type === 'doc') ids.push(item.id);
      else if (item.items) visit(item.items);
    }
  };
  for (const items of Object.values(sidebars)) visit(items);
  return ids;
}

function toMarkdown(body) {
  // Only strip top-level MDX component imports outside fenced code blocks so
  // code examples keep their TypeScript/JavaScript/Python import statements intact.
  let inFence = false;
  const keptLines = [];
  for (const line of body.split('\n')) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      keptLines.push(line);
      continue;
    }
    if (!inFence && /^import\s+.*from\s+['"]@site\/.*['"];?\s*$/.test(line)) {
      continue;
    }
    keptLines.push(line);
  }
  let out = keptLines
    .join('\n')
    .replace(/<([A-Z][A-Za-z0-9]*)\s*\/>/g, (all, name) => COMPONENT_TEXT[name] ?? '')
    // Site-relative links become absolute page URLs.
    .replace(/\]\((\/[^)\s#]*)(#[^)\s]*)?\)/g, (all, p, hash = '') => {
      const clean = p.replace(/\/$/, '');
      return `](${SITE}${clean}/${hash})`;
    });
  return out.replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

module.exports = function llmsTxtPlugin(context) {
  return {
    name: 'llms-txt',
    async postBuild({outDir}) {
      const docsDir = path.join(context.siteDir, 'docs');
      const sidebars = require(path.join(context.siteDir, 'sidebars.js'));
      const order = sidebarOrder(sidebars);
      const pages = order.map((id) => {
        const source = fs.readFileSync(path.join(docsDir, `${id}.md`), 'utf8').replace(/\r\n/g, '\n');
        const {data, body} = frontMatter(source);
        const h1 = (body.match(/^# (.+)$/m) || [])[1];
        const markdown = toMarkdown(body);
        return {id, title: data.title || h1 || id, description: data.description || '', markdown};
      });

      const pageUrl = (id) => (id === 'introduction' ? `${SITE}/` : `${SITE}/${id}/`);
      const generatedDate = new Date().toISOString().slice(0, 10);

      for (const page of pages) {
        const file = path.join(outDir, `${page.id}.md`);
        fs.mkdirSync(path.dirname(file), {recursive: true});
        fs.writeFileSync(file, `<!-- Source: ${pageUrl(page.id)} -->\n\n${page.markdown}`);
      }

      const summaryQuote =
        "> AchSwap is a multi-chain DEX aggregator on Arc Mainnet (chain ID 5042) and Base Mainnet (chain ID 8453). For each swap it compares its own indexed router (simulating every route on chain) against KyberSwap and LI.FI, and executes the route expected to deliver the most after fees and gas. It also offers zero-approval Gasless V5 swaps, non-custodial Limit Orders on audited 1inch LOP v4.3.5, AchSwap V2 and V3 liquidity pools on Arc, a LI.FI bridge interface, AI assistant MCP + Agent Wallet access, and a REST Developer API on Arc.";

      const keyFacts = [
        '- Networks: Arc Mainnet (chain ID 5042, USDC gas — 18-decimal native and 6-decimal ERC-20 at 0x3600000000000000000000000000000000000000 share one balance) and Base Mainnet (chain ID 8453, ETH gas, 88 verified DEX sources across 23 adapters, Basenames *.base.eth).',
        '- App: https://trade.achswap.app. Developer Portal: https://developer.achswap.app. Developer API base URL (Arc Mainnet): https://trade.achswap.app/api/v1 (POST /quote, POST /swap, GET /tokens, GET /volume; API key required). Status page: https://status.achswap.app (JSON: https://status.achswap.app/api/status).',
        "- Active route executors: AchRouteExecutorV3 0xC78789b1c32DF7Dc2d92CE5795777AC5F3E0c1Cb (Arc) and AchRouteExecutorBase 0x57F8C5C1950E70162778EE9643A9455D830407e1 (Base), with 0% AchSwap fee on regular & Developer API swaps. Active Gasless V5 executors: AchSponsoredExecutorV5 0xc71698D0992749315BE73D23F23F1876A3997643 (Arc) and AchSponsoredExecutorBaseV5 0x75DF8C95b31F0Dac9a68720C072f3d5da40Aa784 (Base), using a dynamic execution fee (100 bps cap, tapering down to 0.02% on large trades). Non-custodial Limit Orders (0.01% governed fee via cross-chain AchFeeTakerV2 0x00000000c937a3d8ae5260F563C043f336612407, 0%-0.50% cap, 0-second permissionless keeper fills): AchLimitOrderProtocol 0x00000000889E547Cee4774354dF428D4eD9C2aeB (Arc) and canonical 1inch LOP v4.3.5 0x111111125421cA6dc452d289314280a0f8842A65 (Base). LI.FI bridges carry 0.25%. Take profit and stop loss (being rolled out) are priced from Chainlink by AchStopPrice 0x000000000db0F062aC0C35c13FFE7556D84a9a6a (Arc and Base). All 40/40 live contracts (12 Arc, 28 Base) are source-verified on ArcScan, BaseScan, and Sourcify.",
      ];

      const lines = [
        '# AchSwap Documentation',
        '',
        summaryQuote,
        '',
        '## Complete documentation',
        '',
        `- [Full documentation (Markdown)](${SITE}/achswap-docs.md): All ${pages.length} documentation pages in a single file, automatically regenerated on every deployment. Recommended for AI agents requiring comprehensive context.`,
        `- [Full documentation (plain text)](${SITE}/llms-full.txt): Alternative consolidated documentation.`,
        '',
        'Key facts:',
        '',
        ...keyFacts,
        '- Each page below is also available individually as Markdown at the linked `.md` URL.',
        '',
      ];
      const used = new Set();
      for (const group of GROUPS) {
        const items = pages.filter((p) => !used.has(p.id) && group.match(p.id));
        if (!items.length) continue;
        lines.push(`## ${group.title}`, '');
        for (const p of items) {
          used.add(p.id);
          lines.push(`- [${p.title}](${SITE}/${p.id}.md)${p.description ? `: ${p.description}` : ''}`);
        }
        lines.push('');
      }
      fs.writeFileSync(path.join(outDir, 'llms.txt'), lines.join('\n'));

      const full = pages
        .map((p, i) => `<!-- Page ${i + 1}/${pages.length} · Source: ${pageUrl(p.id)} -->\n\n${p.markdown}`)
        .join('\n\n---\n\n');

      fs.writeFileSync(path.join(outDir, 'llms-full.txt'), `# AchSwap Documentation (full text)\n\n${full}`);

      const bundleToc = pages
        .map((p, i) => `${i + 1}. **${p.title}** — [Web](${pageUrl(p.id)}) · [Markdown](${SITE}/${p.id}.md)`)
        .join('\n');

      const downloadableBundle = [
        '# AchSwap Complete Documentation',
        '',
        `> Auto-generated on every deployment (${generatedDate} UTC · ${pages.length} pages). Canonical site: ${SITE}/ · Index: ${SITE}/llms.txt`,
        '',
        summaryQuote,
        '',
        '## Key facts',
        '',
        ...keyFacts,
        '',
        '## Contents',
        '',
        bundleToc,
        '',
        '---',
        '',
        full,
      ].join('\n');

      fs.writeFileSync(path.join(outDir, 'achswap-docs.md'), downloadableBundle);
    },
  };
};
