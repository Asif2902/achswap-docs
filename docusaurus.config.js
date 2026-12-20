// @ts-check

/** @returns {Promise<import('@docusaurus/types').Config>} */
module.exports = async function createConfig() {
  const [{ default: remarkMath }, { default: rehypeKatex }] = await Promise.all([
    import('remark-math'),
    import('rehype-katex'),
  ]);

  /** @type {import('@docusaurus/types').Config} */
  const config = {
  title: 'AchSwap Documentation',
  tagline: 'Multi-chain DEX aggregator on Arc Mainnet & Base Mainnet',
  url: 'https://docs.achswap.app',
  baseUrl: '/',
  // Pages are served as /path/ (a directory index on the host). Canonical URLs, the sitemap and every
  // internal link use that form, so none of them points at a URL that redirects.
  trailingSlash: true,
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },
  favicon: 'img/favicon.ico',
  clientModules: [require.resolve('./src/clientModules/diagramScale.js')],
  plugins: [require.resolve('./src/plugins/llms-txt.js')],

  organizationName: 'achswap',
  projectName: 'achswap-docs',

  themes: [
    "@docusaurus/theme-mermaid",
    [
      require.resolve("@easyops-cn/docusaurus-search-local"),
      /** @type {import("@easyops-cn/docusaurus-search-local").PluginOptions} */
      ({
        hashed: true,
        indexBlog: false,
        docsRouteBasePath: "/",
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
      }),
    ],
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: require.resolve('./sidebars.js'),
          breadcrumbs: true,
          routeBasePath: '/',
          showLastUpdateTime: true,
          // Keep single `$` currency amounts ($1, $5, $100k) as plain text; render `$$...$$` display math via KaTeX.
          remarkPlugins: [[remarkMath, { singleDollarTextMath: false }]],
          rehypePlugins: [rehypeKatex],
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
        sitemap: {
          // lastmod from each page's last git commit; changefreq and priority are ignored by search engines.
          lastmod: 'date',
          changefreq: null,
          priority: null,
          ignorePatterns: ['/search/**'],
          filename: 'sitemap.xml',
        },
      },
    ],
  ],

  themeConfig: {
    image: 'img/og-image.png',
    prism: {
      additionalLanguages: ['bash', 'json', 'http', 'solidity', 'python', 'typescript'],
      theme: {
        plain: {
          color: '#0f172a',
          backgroundColor: '#f6f9fe',
        },
        styles: [
          { types: ['comment', 'prolog', 'doctype', 'cdata'], style: { color: '#64748b', fontStyle: 'italic' } },
          { types: ['punctuation', 'operator'], style: { color: '#475569' } },
          { types: ['property', 'tag', 'boolean', 'number', 'constant', 'symbol'], style: { color: '#b45309' } },
          { types: ['selector', 'attr-name', 'string', 'char', 'builtin', 'inserted'], style: { color: '#0f766e' } },
          { types: ['atrule', 'attr-value', 'keyword'], style: { color: '#1d4ed8', fontWeight: '600' } },
          { types: ['function', 'class-name'], style: { color: '#003579', fontWeight: '600' } },
          { types: ['regex', 'important', 'variable'], style: { color: '#7c3aed' } },
        ],
      },
      darkTheme: {
        plain: {
          color: '#e6edf7',
          backgroundColor: '#0c1320',
        },
        styles: [
          { types: ['comment', 'prolog', 'doctype', 'cdata'], style: { color: '#7b8fa8', fontStyle: 'italic' } },
          { types: ['punctuation', 'operator'], style: { color: '#8fa6c9' } },
          { types: ['property', 'tag', 'boolean', 'number', 'constant', 'symbol'], style: { color: '#f9a875' } },
          { types: ['selector', 'attr-name', 'string', 'char', 'builtin', 'inserted'], style: { color: '#7ee2b8' } },
          { types: ['atrule', 'attr-value', 'keyword'], style: { color: '#c4a5ff', fontWeight: '500' } },
          { types: ['function', 'class-name'], style: { color: '#7fa8ff', fontWeight: '500' } },
          { types: ['regex', 'important', 'variable'], style: { color: '#a5c8ff' } },
        ],
      },
    },
    // Labels drawn as SVG text are measured in the font they render in, so multi-line
    // flowchart labels are never clipped when the site font loads after the diagram.
    mermaid: {
      theme: { light: 'neutral', dark: 'dark' },
      options: {
        fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
        fontSize: 14,
        htmlLabels: false,
        flowchart: {
          htmlLabels: false,
          curve: 'basis',
          nodeSpacing: 44,
          rankSpacing: 52,
          padding: 16,
          diagramPadding: 16,
          subGraphTitleMargin: { top: 10, bottom: 14 },
          useMaxWidth: true,
        },
        sequence: {
          wrap: true,
          width: 155,
          height: 46,
          actorMargin: 52,
          messageMargin: 42,
          boxMargin: 12,
          boxTextMargin: 8,
          noteMargin: 12,
          mirrorActors: false,
          useMaxWidth: true,
        },
      },
    },
    colorMode: {
      defaultMode: 'dark',
      disableSwitch: false,
      respectPrefersColorScheme: false,
    },
    navbar: {
      title: 'Docs',
      logo: {
        alt: 'AchSwap',
        src: 'img/achswap-logo.png',
      },
      items: [
        {
          to: '/',
          label: 'Guides',
          position: 'left',
          activeBaseRegex: '^/(?:$|getting-started|achswap|quests|help|brand)',
        },
        {
          to: '/developers/developer-api',
          label: 'Developers',
          position: 'left',
          activeBasePath: 'developers',
        },
        {
          to: '/technical/architecture',
          label: 'Reference',
          position: 'left',
          activeBasePath: 'technical',
        },
        {
          to: '/help/troubleshooting',
          label: 'Help',
          position: 'left',
          activeBasePath: 'help',
        },
        {
          href: 'https://trade.achswap.app',
          label: 'Open app',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Guides',
          items: [
            {label: 'Swap', to: '/achswap/swap'},
            {label: 'Liquidity', to: '/achswap/add-liquidity'},
            {label: 'Bridge', to: '/achswap/bridge'},
            {label: 'Troubleshooting', to: '/help/troubleshooting'},
          ],
        },
        {
          title: 'Docs',
          items: [
            {label: 'Introduction', to: '/'},
            {label: 'Quick start', to: '/getting-started/quick-start'},
            {label: 'Developer API', to: '/developers/developer-api'},
            {label: 'Contract addresses', to: '/technical/contract-addresses'},
            {label: 'Security', to: '/technical/security'},
            {label: 'Brand guidelines', to: '/brand'},
            {label: 'Download full docs (.md)', to: 'pathname:///achswap-docs.md', download: 'achswap-docs.md'},
            {label: 'llms.txt (for AI agents)', href: 'https://docs.achswap.app/llms.txt'},
          ],
        },
        {
          title: 'Links',
          items: [
            {label: 'Status', href: 'https://status.achswap.app'},
            {label: 'Brand kit (GitHub)', href: 'https://github.com/Achswap/brand-kit'},
            {label: 'X @AchProtocol', href: 'https://x.com/AchProtocol'},
            {label: 'Telegram @AchProtocol', href: 'https://t.me/AchProtocol'},
            {label: 'support@achswap.app', href: 'mailto:support@achswap.app'},
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} AchSwap.`,
    },
    announcementBar: {
      id: 'announcement-mainnet-arc-base-2026',
      content: 'AchSwap · Live on Arc Mainnet (5042) & Base Mainnet (8453) · 0% Regular Swap Fee',
      backgroundColor: '#003579',
      textColor: '#ffffff',
      isCloseable: true,
    },
    metadata: [
      {name: 'theme-color', content: '#003579'},
      {name: 'twitter:card', content: 'summary_large_image'},
      {name: 'twitter:site', content: '@AchProtocol'},
    ],
  },

  headTags: [
    {
      tagName: 'link',
      attributes: {
        rel: 'apple-touch-icon',
        href: '/img/apple-touch-icon.png',
      },
    },
    {
      // The Markdown index for LLMs and coding agents (https://llmstxt.org).
      tagName: 'link',
      attributes: {rel: 'alternate', type: 'text/plain', title: 'llms.txt', href: '/llms.txt'},
    },
    {
      // Single downloadable Markdown bundle of the complete documentation, regenerated on every deploy.
      tagName: 'link',
      attributes: {
        rel: 'alternate',
        type: 'text/markdown',
        title: 'AchSwap Complete Documentation (achswap-docs.md)',
        href: '/achswap-docs.md',
      },
    },
    {
      // Who publishes the docs, and the site's search, for search engines. Facts only.
      tagName: 'script',
      attributes: {type: 'application/ld+json'},
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            '@id': 'https://trade.achswap.app/#organization',
            name: 'AchSwap',
            url: 'https://trade.achswap.app',
            logo: 'https://docs.achswap.app/img/achswap-logo.png',
            sameAs: ['https://x.com/AchProtocol', 'https://t.me/AchProtocol'],
          },
          {
            '@type': 'WebSite',
            '@id': 'https://docs.achswap.app/#website',
            name: 'AchSwap Documentation',
            url: 'https://docs.achswap.app/',
            inLanguage: 'en',
            publisher: {'@id': 'https://trade.achswap.app/#organization'},
            potentialAction: {
              '@type': 'SearchAction',
              target: 'https://docs.achswap.app/search/?q={search_term_string}',
              'query-input': 'required name=search_term_string',
            },
          },
        ],
      }),
    },
  ],
};

  return config;
};
