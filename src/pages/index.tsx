import React from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import ThemedImage from '@theme/ThemedImage';

type Entry = {label: string; to: string};
type Audience = {id: string; eyebrow: string; title: string; description: string; entries: Entry[]};
type Stat = {value: string; label: string; to: string};
type NetworkCard = {
  id: string;
  name: string;
  badge: string;
  chainId: string;
  gasToken: string;
  executor: string;
  gasless: string;
  summary: string;
  setupTo: string;
  contractsTo: string;
};

const stats: Stat[] = [
  {value: '0%', label: 'Regular & API swap fee', to: '/technical/fee-structure'},
  {value: '0 Txs · $0 Gas', label: 'Zero-approval Gasless V5', to: '/achswap/gasless'},
  {value: '100+ Sources', label: '6 Arc + 23 Base adapters', to: '/technical/routing-engine'},
  {value: '33 / 33 Verified', label: 'ArcScan, BaseScan & Sourcify', to: '/technical/contract-addresses'},
];

// Every link here points at an existing page or anchor; the Docusaurus build throws on broken links.
const audiences: Audience[] = [
  {
    id: 'users',
    eyebrow: 'For traders',
    title: 'Trade and earn on Arc & Base',
    description: 'Swaps at 0% fee, zero-approval gasless execution, token discovery, bridging, Arc liquidity, and cross-chain XP.',
    entries: [
      {label: 'Quick start (Arc & Base)', to: '/getting-started/quick-start'},
      {label: 'How swaps work', to: '/achswap/swap#what-happens-when-you-swap'},
      {label: 'Smart routing & route ranking', to: '/achswap/smart-routing#how-the-best-route-is-chosen'},
      {label: 'Zero-approval Gasless V5', to: '/achswap/gasless'},
      {label: 'Explore tokens & pricing', to: '/achswap/explore'},
      {label: 'Quests, XP & Basenames', to: '/quests/overview'},
      {label: 'Providing liquidity (Arc V2 & V3)', to: '/achswap/add-liquidity'},
      {label: 'Bridge 65+ networks', to: '/achswap/bridge'},
    ],
  },
  {
    id: 'developers',
    eyebrow: 'For developers & AI',
    title: 'Integrate the API & MCP',
    description: 'Verified Arc swap quotes, ready-to-sign transactions with partner fees, and remote MCP + Agent Wallets.',
    entries: [
      {label: 'Developer API overview (Arc)', to: '/developers/developer-api'},
      {label: 'Developer Portal & dashboard', to: '/developers/developer-dashboard'},
      {label: 'API reference & schemas', to: '/developers/api-reference'},
      {label: 'Code examples (TypeScript & Python)', to: '/developers/examples'},
      {label: 'Errors & rate limits', to: '/developers/errors-and-limits'},
      {label: 'AI assistants (MCP)', to: '/ai/ai-assistants'},
      {label: 'Automatic mode & Agent Wallet', to: '/ai/automatic-mode'},
      {label: 'Changelog', to: '/developers/changelog'},
    ],
  },
  {
    id: 'reference',
    eyebrow: 'Technical reference',
    title: 'How it works on chain',
    description: 'Executors, packed v3/v4 DAG routes, dynamic gasless fee math, verification, and security guarantees.',
    entries: [
      {label: 'System architecture', to: '/technical/architecture'},
      {label: 'Routing engine & Pricing V2', to: '/technical/routing-engine'},
      {label: 'Swap execution (v3 / v4 DAG)', to: '/technical/swap-execution'},
      {label: 'Dynamic gasless fee curve', to: '/technical/fee-structure#dynamic-gasless-fees'},
      {label: 'Gasless V5 architecture', to: '/technical/gasless'},
      {label: 'Smart contracts (33 verified)', to: '/technical/smart-contracts'},
      {label: 'Contract addresses (Arc & Base)', to: '/technical/contract-addresses'},
      {label: 'Security & trust model', to: '/technical/security'},
    ],
  },
];

const networks: NetworkCard[] = [
  {
    id: 'arc',
    name: 'Arc Mainnet',
    badge: 'Full suite live',
    chainId: '5042 (0x13b2)',
    gasToken: 'USDC (dual 6 / 18 dec)',
    executor: 'AchRouteExecutorV3 · 6 adapters',
    gasless: 'AchSponsoredExecutorV5 · USDC, EURC, cirBTC',
    summary: 'Swaps, zero-approval Gasless V5, V2/V3 liquidity, Quests & Daily GM, AI MCP + Agent Wallet, and Developer API (/api/v1).',
    setupTo: '/getting-started/network-setup',
    contractsTo: '/technical/contract-addresses#arc-mainnet-5042',
  },
  {
    id: 'base',
    name: 'Base Mainnet',
    badge: 'Swaps, Gasless V5 & XP live',
    chainId: '8453 (0x2105)',
    gasToken: 'ETH (L2 + OP-Stack L1)',
    executor: 'AchRouteExecutorBase · 23 adapters / 88 DEXs',
    gasless: 'AchSponsoredExecutorBaseV5 · USDC, EURC, cbBTC',
    summary: 'Swaps, zero-approval Gasless V5 (incl. native ETH outputs), verified *.base.eth Basenames, and swap XP. Agent Wallet next upcoming; Developer API on hold.',
    setupTo: '/getting-started/network-setup#base-mainnet-8453',
    contractsTo: '/technical/contract-addresses#base-mainnet-8453',
  },
];

export default function Home(): JSX.Element {
  return (
    <Layout
      title="Multi-chain DEX aggregator on Arc & Base"
      description="Official AchSwap documentation for Arc Mainnet (5042) and Base Mainnet (8453): 0% regular swaps, zero-approval Gasless V5, dynamic gasless fee curve, routing engine, AI assistants, Developer API, and 33 verified contracts.">
      <main>
        <section className="homeHero">
          <div className="container homeHero__inner">
            <p className="homeHero__eyebrow">Official documentation · Arc (5042) &amp; Base (8453)</p>
            <ThemedImage
              className="homeHero__logo"
              alt="AchSwap"
              sources={{
                light: useBaseUrl('/img/achswap-lockup-blue.svg'),
                dark: useBaseUrl('/img/achswap-lockup-white.svg'),
              }}
            />
            <h1 className="homeHero__title">The DEX aggregator on Arc &amp; Base</h1>
            <p className="homeHero__subtitle">
              AchSwap compares its own indexed routers — simulating every route on chain across Arc and Base — against
              KyberSwap and LI.FI, delivering the highest net output after fees and gas at 0% regular swap fee.
            </p>
            <div className="homeActions">
              <Link className="button button--primary button--lg" to="/getting-started/quick-start">
                Get started
              </Link>
              <Link className="button button--secondary button--lg" to="/achswap/gasless">
                Gasless swaps
              </Link>
              <Link className="button button--secondary button--lg" to="/developers/developer-api">
                Developer API
              </Link>
              <Link className="button button--secondary button--lg" to="/technical/contract-addresses">
                Contract addresses
              </Link>
            </div>

            <div className="homeStats" aria-label="Protocol highlights">
              {stats.map((stat) => (
                <Link className="homeStat" key={stat.label} to={stat.to}>
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="homeSection">
          <div className="container">
            <div className="audienceGrid">
              {audiences.map((audience) => (
                <section className="audienceCard" key={audience.id} aria-labelledby={`aud-${audience.id}`}>
                  <span className="featureCard__label">{audience.eyebrow}</span>
                  <h2 id={`aud-${audience.id}`}>{audience.title}</h2>
                  <p>{audience.description}</p>
                  <ul>
                    {audience.entries.map((entry) => (
                      <li key={entry.to}>
                        <Link to={entry.to}>
                          <span>{entry.label}</span>
                          <span aria-hidden="true">→</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <div className="networkGrid" aria-label="Supported networks">
              {networks.map((net) => (
                <section className="networkCard" key={net.id} aria-labelledby={`net-${net.id}`}>
                  <div className="networkCard__header">
                    <h2 id={`net-${net.id}`}>{net.name}</h2>
                    <span className="networkCard__badge">{net.badge}</span>
                  </div>
                  <p className="networkCard__summary">{net.summary}</p>
                  <div className="networkCard__meta">
                    <div>
                      <span className="networkPanel__label">Chain ID</span>
                      <strong>{net.chainId}</strong>
                    </div>
                    <div>
                      <span className="networkPanel__label">Gas token</span>
                      <strong>{net.gasToken}</strong>
                    </div>
                    <div>
                      <span className="networkPanel__label">Route executor</span>
                      <strong>{net.executor}</strong>
                    </div>
                    <div>
                      <span className="networkPanel__label">Gasless V5</span>
                      <strong>{net.gasless}</strong>
                    </div>
                  </div>
                  <div className="networkCard__links">
                    <Link className="networkPanel__link" to={net.setupTo}>
                      Network setup →
                    </Link>
                    <Link className="networkPanel__link networkPanel__link--ghost" to={net.contractsTo}>
                      Verified contracts →
                    </Link>
                  </div>
                </section>
              ))}
            </div>

            <div className="homeFooterBar" aria-label="Quick resources">
              <Link to="/help/status">System status →</Link>
              <Link to="/achswap/analytics">Protocol analytics →</Link>
              <Link to="/help/troubleshooting">Troubleshooting →</Link>
              <Link to="/technical/faq">FAQ →</Link>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
