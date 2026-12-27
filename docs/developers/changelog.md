---
sidebar_position: 5
title: Changelog
description: Changes to the AchSwap Developer API and its documentation.
---

# Changelog

Changes to the [Developer API](/developers/developer-api) and to these developer docs, newest first.

## Versioning

The version is part of the API path (`/api/v1`).

AchSwap has not published a formal deprecation schedule. What you can rely on today:

- **Additive changes** (a new optional request field, a new response field) can ship within `v1`. Write your client to ignore response fields it doesn't know.
- **Breaking changes** (a removed or renamed field, a changed meaning) are recorded here.
- **Error codes** are the stable thing to branch on. Error messages may be reworded.
- **On-chain values are live.** The AchSwap fee is reported in every response (`fees.protocolBps`): read it from the response, don't hard-code it.

If you depend on the API in production, email [support@achswap.app](mailto:support@achswap.app) so you can be told about changes directly.

## API

### 2026-12-28: Take profit and stop loss on limit orders

Being rolled out, coin by coin.

- **Limit orders:** an order that buys or sells a coin for USDC can have a [take profit and a stop loss](/achswap/limit-orders#take-profit-and-stop-loss), on Arc and Base. Stop losses follow Chainlink's price, for 11 coins on Base and 2 on Arc.
- **New contract:** `AchStopPrice` at `0x000000000db0F062aC0C35c13FFE7556D84a9a6a` on both chains, source-verified. See the [technical reference](/technical/limit-orders#6-take-profit-and-stop-loss).
- **Orderbook API:** orders with a stop loss are returned only with `include=stop`, because their `takingAmount` is the least they may bring, not their price. Nothing changes for clients that read plain orders. `/api/limit-orders/status` has the coins and prices in `tpSl`.
- **AI assistants:** a limit order prepared in Automatic mode can include both.

### 2026-12-25: Agent bridges through Gas.zip

- **Automatic mode:** bridges between your Arc and Base agent wallets can also use Gas.zip, for small amounts: USDC on Arc arrives as `ETH` on Base, and `ETH` on Base arrives as USDC on Arc. It is locked on chain to your own agent wallet like the other bridges.
- **Already set up?** Nothing stops working. The agent page offers Gas.zip as one optional free signature. See [bridges](/ai/automatic-mode).

### 2026-12-25: Agent wallet: one gas tab, one transaction per trade

- **Gas tab:** gas of automatic transactions on Arc and Base goes on one tab in USDC, at cost. Your withdrawal or USDC deposit pays it, so nothing has to stay behind for gas. See [Gas](/ai/automatic-mode#gas).
- **One transaction:** an approval and its swap or bridge are sent together, about 10–13% cheaper, and both happen or neither does.
- **Sign-in page:** shows your custom tokens and your allowlist, and warns when the list has nothing on a chain. Allowing verified USDC or EURC covers Arc and Base.
- **AI assistants:** requests wait their turn instead of failing when several run at once, and Base research shows the last hour's buys and sells on chain.

### 2026-12-25: Limit orders from the agent wallet

- **AI assistants:** in Automatic mode an assistant can prepare a limit order on Arc or Base, list the open ones and cancel them. You check and sign every order yourself, and it stays open 7 days, or up to 30 if you ask. Being rolled out. See [limit orders](/ai/automatic-mode#limit-orders).
- **Agent wallet page:** open limit orders, and the ones waiting for your signature.

### 2026-12-25: AI assistants read Base as well as Arc, and a simpler agent wallet page

- **AI assistants on Base:** balances (with entry price and profit or loss in Automatic mode), token lookup, swap prices, token market data, safety checks, charts and trending tokens now also answer for Base. Liquidity stays on Arc. See [AI assistants](/ai/ai-assistants#arc-and-base).
- **Refused for its size:** an automatic swap on Base refused for its price impact comes back with a smaller size that fits, as on Arc.
- **Safety grades:** a token AchSwap has not verified gets **B** at most until every part of its check has run, on both chains.
- **Agent bridges:** an automatic bridge is refused before anything is sent when the agent wallet is not set up on the destination chain.
- **Agent wallet page:** one **History** list instead of two, and token allowlists and per-token limits use AchSwap's token picker.

### 2026-12-23: Base Mainnet Agent Wallet, V2 risk policies, Arc ↔ Base agent-only bridging, and security hardening

- **Base Mainnet (`8453`) Agent Wallet support:** Extended Automatic mode to Base Mainnet using MetaMask Delegation Framework v1.3.0 at the same deterministic counterfactual `HybridDeleGator` address as Arc (with chain-isolated EIP-712 domains), supporting `AchRouteExecutorBase` swaps, canonical `WETH9` wrap/unwrap (`valueLte(0)` enforced inside every non-deposit `LogicalOrWrapperEnforcer` group), and Base USDC (`0x8335…2913`) gas reimbursement (accounting for OP-Stack `l1Fee` and non-compressible L1 calldata gas estimates). Gated behind `/admin` `baseAgentWallet` (default off).
- **Arc ↔ Base agent-wallet-only bridging (`5042 ↔ 8453`):** Enabled both Arc → Base and Base → Arc automatic bridges via LI.FI's `AcrossFacetV4`, `PolymerCCTPFacet`, and `LayerSwapFacet`, pinned on chain strictly to `receiver == agentWallet`, `destinationChainId` (`8453` / `5042`), `hasDestinationCall == 0`, chain-specific LI.FI `FeeForwarder` contracts, and refunds to `agentWallet` (all three facet Solidity sources verified on Sourcify).
- **Agent Wallet V2 signed risk policies & telemetry:** Added owner-signed custom token allowlists (strictest-wins merge, failing closed on disjoint sets and enforced on bridge destinations), per-token trade/24h limits (symmetric Base `ETH ↔ WETH` tracking across swaps and bridges), maximum daily loss limits (realized loss + gas across swaps and bridges), portfolio allocation caps (exempting pure stablecoins), step-up approval requests above `autoApproveMaxUsd` (`409 APPROVAL_REQUIRED`, 10-min TTL, atomic claim + live `PRICE_MOVED` drift guard), zero-gas emergency pause/resume (halting multi-step jobs mid-flight + one-way MCP pause), and execution-quality reports (CSV/JSON export + MCP `execution_report`).
- **Security hardening & verification:** Added canonical EIP-712 digest replay & ECDSA malleability protection (pause, revoke, approval), O(1) `NonceEnforcer.incrementNonce` revocation + Multicall3 sync, 1-signature stale-permission upgrade path (`matchesAgentPermissionTerms`), Base `baseHiddenTokens` enforcement, and safe on-chain `decimals()` resolution in MCP `resolveBaseToken`. Proven via live mainnet `eth_simulateV1` simulations (`50/50` Arc, `45/45` Base) and full unit/MCP test suites (`130/130` root, `84/84` MCP).

### 2026-12-21: Cross-chain `AchFeeTakerV2` (`0.01%` governed limit order fee) and gas-only fallback keeper

- **Cross-chain `AchFeeTakerV2` (`0x00000000c937a3d8ae5260F563C043f336612407`):** Deployed and source-verified on both **Arc Mainnet (`5042`, block `37549655`)** and **Base Mainnet (`8453`, block `73388175`)** at the exact same 8-leading-zero address via CreateX `deployCreate3` (Etherscan V2 + Sourcify verified; zero maker re-approvals needed).
  - Lowers the limit order protocol fee from `0.05%` to **`0.01%`** (`10 / 1e5`, 1 bp) paid to Safe `0x0dbd…BCf0`, with a hard immutable **`0.50%`** (`500 / 1e5`, 50 bps) ceiling (`0%`–`0.50%` range).
  - Fee decreases take effect immediately (callable by deployer `0x5820…DC11` or Safe); fee increases require explicit Safe multisig approval (`approveFeeIncrease`) plus a mandatory **48-hour** cooldown before `releaseFeeIncrease()`.
- **Fallback keeper tuning:** Switched `achswap-limit-keeper` to pure execution-gas recovery (`1.0x`, zero extra keeper profit margin) and lowered the public-agent head-start yield delay from `2.5s` to **`2.0s`** (`2000 ms`) with responsive wake-up scheduling.

### 2026-12-16: Non-custodial Limit Orders on Arc & Base, public orderbook REST API, and 38/38 verified contracts

- **Non-custodial Limit Orders on Arc (`5042`) & Base (`8453`):**
  - Core settlement runs on **verbatim audited 1inch Limit Order Protocol v4.3.5** — reusing Base's canonical deployment [`0x1111…2A65`](https://basescan.org/address/0x111111125421cA6dc452d289314280a0f8842A65) unchanged and deploying CreateX vanity **`AchLimitOrderProtocol`** ([`0x00000000889E…2aeB`](https://arc.etherscan.io/address/0x00000000889E547Cee4774354dF428D4eD9C2aeB), block `36523413`) on Arc — keeping maker funds in their own wallets with zero lockup, partial fills, and off-chain EIP-712 / EIP-1271 signing.
  - Deployed minimal Safe-owned **`AchFeeTaker`** ([Arc `0xA197…2259`](https://arc.etherscan.io/address/0xA197E93A67A33ADcB071B83f574c736Cd3752259), [Base `0xD009…551d`](https://basescan.org/address/0xD009e9b285833f74A84A4068FA006755bf83551d); ~98-line subclass of audited 1inch `FeeTaker` v4.3.5) collecting a **0.05%** (`5 bps`) fill fee directly to the AchSwap Safe (`0x0dbd…BCf0`) while allowing **0-second head-start permissionless public keeper fills** (`extraData[6] == 0x00`).
  - Deployed stateless fallback helper **`AchLimitFiller`** ([Arc `0x9FD2…7596`](https://arc.etherscan.io/address/0x9FD2abd409d4972E059a252f3d5B54F129B77596), [Base `0x6E9F…458A`](https://basescan.org/address/0x6E9FC8d50f6630DC037d2ab737BBBD9bca41458A)) with an immutable 2-target swap allowlist (`AchRouteExecutorV3`/`AchRouteExecutorBase` + `KyberSwap`), 1-tx containment operator controls, and zero maker approvals.
  - **38 / 38 live contracts source-verified:** Every active Arc (`11`) and Base (`27`) contract — swap executors, adapters, Gasless V5 executors, and Limit Orders contracts — is source-verified on **ArcScan, BaseScan, and Sourcify**.
- **Public Limit Orderbook REST API (`/api/limit-orders`):**
  - Added `POST /api/limit-orders` (submit signed EOA or EIP-1271 orders with **$1.00** default minimum and `500 bps` fat-finger protection), `GET /api/limit-orders?maker=…` (maker orders & fills), `GET /api/limit-orders/book` (auth-free public keeper feed, readable even when creation is paused), `POST /api/limit-orders/:orderHash/sync`, `GET /api/limit-orders/cancel-calldata`, and `GET /api/limit-orders/status`. See [Limit orders architecture & integrator guide](/technical/limit-orders).

### 2026-12-15 (update): Self-funding dynamic gasless fee engine, Arc smart-tip optimization, and token metadata reliability

- **Self-funding dynamic gasless fee engine (zero contract redeployment):** Added an optional dynamic fee curve for gasless swaps on both Arc Mainnet (`5042`) and Base Mainnet (`8453`) that recovers live sampled relayer gas on small trades (supporting gasless minimums down to **$1.00**) and smoothly tapers down to **0.02%** (`2 bps`) for large trades, strictly subadditive to prevent split-trade fee gaming and bounded by the on-chain `100 bps` cap. Includes a 2-window quantized gas oracle (60s buckets with 3% volatile price drift tolerance), an actual simulated gas overrun cap, and a silent per-wallet revert cooldown.
- **Arc smart-tip relayer optimization:** Switched Arc relayer priority fee bidding to `eth_feeHistory` 25th-percentile estimation (clamped within safe bounds), reducing typical Arc gasless relay cost by ~58%.
- **Token `decimals()` and logo reliability across Arc & Base:** Added Multicall3 on-chain `decimals()` verification (with GeckoTerminal fallback and client-side self-healing for imported/recent/favorite tokens) and multi-source logo enrichment (secondary base-pair DexScreener lookups, GeckoTerminal batch fallbacks, WebP CDN normalization, and dedicated CDN concurrency pooling alongside IPFS rate isolation).

### 2026-12-15: Base routing freshness, live indexing reliability, and simulation coverage improvements

- **Same-block quote freshness & split accuracy on Base:** Competitive Base liquidity pools now refresh at the exact quoting block before finalizing large or multi-branch swaps, improving execution accuracy across concentrated liquidity, Curve, and Metric Prop-AMM routes while preserving gas scoring and strict latency limits.
- **Base indexing & failover reliability:** Upgraded Base log catch-up, RPC lane isolation, and live PancakeSwap V3 & fork swap tracking while keeping the 30-block freshness safeguard intact.
- **Expanded on-chain simulation coverage:** Improved pre-execution simulation verification across both Arc and Base so verified quotes cover a much wider set of ERC-20 token storage layouts without relying on paid RPC extensions.

### 2026-12-14 (update): Base Gasless V5 (`AchSponsoredExecutorBaseV5`), 33/33 verified contracts, dynamic pricing engine, Basenames, and multi-chain gasless XP

- **Truly gasless swaps on Base (`AchSponsoredExecutorBaseV5`):** Deployed and source-verified **`AchSponsoredExecutorBaseV5`** (`0x75DF8C95b31F0Dac9a68720C072f3d5da40Aa784`, atomic 1-tx deploy [`0xd6b2…8ad0`](https://basescan.org/tx/0xd6b25407caa83b617e068fbe4f8d2a59569f5567a0b572a6b73bd32412f78ad0), block `70079234`) with Safe (`0x0dbd…BCf0`) as `onlyOwner` from block 0 and containment-only Operator (`0x5820…DC11`). Supports **zero-approval, $0-ETH** swaps strictly on EIP-2612 tokens (`USDC`, `EURC`, `cbBTC`; `cbETH` omitted because it lacks EIP-2612 `permit()`), including gasless swaps directly into native ETH (`address(0)`), with a **$1.00** default minimum, **0.05%** (5 bps) default Base gasless fee (admin-adjustable), OP-Stack `GasPriceOracle` L1+L2 gas cost caps, and per-chain relayer nonce/job isolation reusing the existing relayer EOAs.
- **33 / 33 live contracts source-verified:** Verified every active Arc Mainnet (`5042`, 8 contracts) and Base Mainnet (`8453`, 25 contracts) executor and adapter on **Etherscan V2 (ArcScan & BaseScan)** and **Sourcify (`exact_match`)**.
- **Unified 4-layer dynamic pricing engine:** Removed all hardcoded non-stable market fallback prices across gasless minimum checks, volume valuation, XP, and unknown-source TVL monitoring. Live `ETH`, `BTC`, `EUR`, and `GOLD` prices resolve through local Base/Arc routers (`/reference`) → cached Explore snapshots → singleflight-batched DeFiLlama Coins API → 24-hour bounded SQLite last-known-good store, failing closed when all feeds are unavailable (verified USD stables stay at `$1.00`).
- **Basenames (`*.base.eth`) on Base:** Added ENSIP-19 reverse resolution (`.80002105.reverse`) against Base's L2Resolver (`0xC6d5…3BCD`) with mandatory forward-address verification, strict `https://` avatar sanitization, and Multicall3 batching. Displays verified Basenames in the Header wallet button and Account popover on Base, and on Quests profiles/leaderboard whenever no custom AchSwap `@username` is set.
- **Gasless swaps & Base swaps XP:** Clarified and wired full XP attribution for regular and gasless swaps across both Arc (`AchSponsoredExecutorV5`) and Base (`AchSponsoredExecutorBaseV5`), credited directly to `order.user` from exact `spentIn` with inner-log deduplication (liquidity XP and Daily GM remain Arc-only).

### 2026-12-14: Truly gasless V5 (`AchSponsoredExecutorV5`), all security audit fixes completed, and Base roadmap

- **Truly gasless swaps on Arc (`AchSponsoredExecutorV5`):** Deployed **`AchSponsoredExecutorV5`** (`0xc71698D0992749315BE73D23F23F1876A3997643`, atomic 1-tx deploy [`0x7120…be5d`](https://arc.etherscan.io/tx/0x71200cdb15366c59fd07a6783a6839400aaa552f19bd6d877d92286cf0c1be5d), block `36202636`), superseding `AchSponsoredExecutorV4` (`0xEA51…58d8A`, retained in the volume ledger for history). Adds `executeWithPermit(order, signature, permitSignature)` for **zero on-chain approval transactions, $0.00 gas required in the user's wallet, and zero standing allowance left after swap** across `USDC (0x3600)`, `EURC`, and `cirBTC` (EOAs and Circle User-Controlled Wallets). All allowlists and relayers were wired atomically in the constructor with Arc Safe (`0x0dbd…BCf0`) as `onlyOwner` from block 0 and containment-only Operator EOA (`0x5820…DC11`).
- **All security audit fixes completed:** Completed and verified all pre-mainnet multi-pass security remediations (Batches 1–14 across Arc & Base routing, pricing, indexing, RPC, MCP/Agent Wallet revoke-loop fix, volume/XP) plus full Gasless V5 contract, relayer, and calldata hardening (anti-wash-swap Kyber `srcReceivers`/`flags`/`permit` checks, LI.FI third-party fee caps & verified `FeeForwarder`, 32 KB calldata / 64 KB `/api/relay` body limits, per-relayer nonce serialization, `feeOverrides` during `estimateGas`, `0x3600.safeTransfer` neutralizing EIP-7702 `receive()` gas bombs, pinned EIP-2612 off-chain permit verification, and live Arc Mainnet `eth_call` proof across all three sponsored tokens).
- **Base Mainnet (`8453`) unified 23-adapter swap-only deployment:** Upgraded to standalone **`AchRouteExecutorBase`** (`0x57F8C5C1950E70162778EE9643A9455D830407e1`, blocks `69149018–69149315`, superseding the earlier 19-adapter `0x055F…a5e9` and 6-adapter `0xA518…6102`) with **23 active adapters** (IDs `2, 3, 4, 6, 8–26`) covering **88 verified Base DEX sources** (including iZiSwap, EulerSwap V2, Liquidity Book, and `MantaAMMV2`/`Syntropia` Prop-AMMs) at 0 bps protocol fee.
- **Base Mainnet roadmap update:** **Agent Wallet (Automatic mode) on Base** is **next upcoming**. Expanding the **Developer Portal / Developer API (`/api/v1`)** to Base is a long-running process and is currently **on hold** until AchSwap completes onboarding and obtains full access across all Base liquidity pools.

### 2026-12-10: Arc Mainnet V3 & Base Mainnet (`8453`) swap deployments

- **Arc Mainnet (`5042`) V3 upgrade:** Deployed and sealed **`AchRouteExecutorV3`** (`0xC78789b1c32DF7Dc2d92CE5795777AC5F3E0c1Cb`, block `35529169`), **`AchSponsoredExecutorV4`** (`0xEA51Cc2E31D90A90fcb70FA6f487571E26358d8A`, block `35529173`), and 6 consolidated V3 adapters (IDs `2, 3, 4, 5, 6, 8`; all 13 V3/Slipstream factories including Aero CL `0x7F83` consolidated into adapter 3, and ACTFUN dropped from adapter 2). Both executors are owned by the AchSwap treasury Safe (`0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`) with restricted Operator EOA (`0x5820cdcEE868F395eB26fA9b00123f4b7530DC11`) and use unified `v3` linear (`FLAG_SINGLE_PULL`) + `v4` topological DAG routes. Existing ERC-20 allowances given to `AchRouteExecutorV2` do not carry over; approve the new `tx.to` / `approval.spender` on first swap.
- **Base Mainnet (`8453`) unified 19-adapter swap-only deployment:** Deployed and sealed standalone **`AchRouteExecutorBase`** (`0x055Fd3fA7bcEdA2c2Ef237175E023bee0b3da5e9`, blocks `68535289–68535556`, replacing the initial 6-adapter `0xA518…6102`) with **19 active adapters** (IDs `2, 3, 4, 6, 8, 9, 10, 11–22`) covering **66 verified Base DEX sources** — expanded V2 (×11), V3/Slipstream (×17), Uniswap V4 (with swap-hooks), Virtuals Bonding (V1/V2/V4), PancakeSwap Infinity CL V2 (hooks + dynamic fees) & Infinity Bin, Solidly V2 (×6 incl. Mode 4), Algebra Integral (×6), Curve (all 5 factories), Fluid DEX T1 (ERC-20 + native ETH), WOOFi V2.2, DODO V2 (`DPP`/`DVM`/`DSP`), Maverick V2, Sky/Spark PSM3, Balancer V2 (+ Gyro ECLP), Balancer V3 + Frontier Finance, 7 allowlisted ERC-4626 vaults, Metric Prop-AMM, and Oracle AMMs (`ElfoMofi`, `LiquidFi`, `Spire`) — at 0 bps protocol fee. Liquidity, gasless execution, Developer API (`/api/v1`), and Agent Wallets remain Arc-only on Day 1.
- **Historical indexing preserved:** `AchRouteExecutorV2` (`0xF690…e48E`) and `AchSponsoredExecutorV3` (`0x5D5B…ef0b`) remain registered in the volume ledger so prior Arc swaps and XP stay intact.

### 2026-12-08: Live status page (`status.achswap.app`) and MCP server reliability

- **Independent status page:** Launched **[status.achswap.app](https://status.achswap.app)** and the read-only JSON feed `GET https://status.achswap.app/api/status`, hosted separately from AchSwap's trading servers. Monitors 8 components every 5 minutes across Core Trading (including live authenticated `POST /api/v1/quote` checks), Developer & AI (Developer API, Developer Portal, MCP server), and On-Chain & Ecosystem (`AchRouteExecutorV2`, `achswap.app`, `docs.achswap.app`), with retry and confirmation checks before declaring incidents.
- **Live on-chain contract transparency:** Reads `AchRouteExecutorV2` (`0xF69036De0e32566CfF7C79c29229D441cdE3e48E`) directly from Arc Mainnet RPC on every check cycle to surface the live `feeConfig()` rate, `paused()` state, active adapters, and any scheduled 48-hour timelocked updates (`pendingProtocolFeeBps`, `pendingProtocolFeeRecipient`, `pendingAdapters`, `pendingOwner`).
- **MCP server (`v0.7.1`) stability:** Eliminated synchronous SQLite event-loop pauses in the MCP market index (`SwapIndex`), added RPC fallback and DexScreener 429 backoff with on-chain index fallback in market research tools, and exposed `uptimeSec` on `/mcp/health`.

### 2026-12-03: 0% regular swap fee and AchSwap Developer Portal

- **0% protocol fee on regular & API swaps:** `AchRouteExecutorV2` now runs with `protocolFeeBps = 0` on regular and Developer API swaps (`fees.protocolBps: 0`, `fees.protocolAmount: "0"`). Gasless swaps in the web app carry a 0.12% AchSwap fee to cover relayer gas, and bridges remain 0.25%.
- **Self-service Developer Portal:** Create and manage a free API key (`60 calls/min`, 1 active key, live 30-day telemetry, partner fee tracking, and API playground) at [developer.achswap.app](https://developer.achswap.app).
- **New endpoints & higher concurrency:** Added `GET /api/v1/tokens` and `GET /api/v1/volume`, and raised per-key concurrency from 2 to **10 requests in flight** (scaling up to 20 for higher custom limits).

### 2026-10-20: new route executor

- `/swap` transactions now go to AchRouteExecutorV2 `0xF69036De0e32566CfF7C79c29229D441cdE3e48E`: `tx.to` and `approval.spender` changed. The same routes and output cost about 22% less gas. Request and response fields are unchanged.
- **Approve again:** an allowance given to the earlier AchRouteExecutor `0x1B844738455b8060D12839331b35893526E9d314` does not carry over. Use the `approval` object in each `/swap` response, as before.
- **Native USDC output:** both fees are now taken in whole 6-decimal units (`floor(gross / 10^12 × bps / 10000) × 10^12`). `fees` and `amountOut` in the response already reflect this.
- The `route` inside `tx.data` uses the executor's new packed encoding (see [swap execution](/technical/swap-execution#route-encoding)). Treat `tx.data` as opaque.

### 2026-10-02: v1 released

- `POST /api/v1/quote` and `POST /api/v1/swap` on Arc Mainnet (chain `5042`), exact input, AchSwap routes executed on AchRouteExecutor `0x1B844738455b8060D12839331b35893526E9d314`.
- API keys in `x-api-key` or `Authorization: Bearer`.
- Optional partner fee: `feeBps` (0 to 100) paid to `feeRecipient` in the output token, in the same transaction.
- `/swap` transactions are simulated from the sender before they are returned.

## Documentation

### 2026-12-23

- Updated [Automatic mode](/ai/automatic-mode), [Agent wallet permissions](/technical/agent-wallet), [AI assistants](/ai/ai-assistants), [Security](/technical/security), [Introduction](/), [Network setup](/getting-started/network-setup), [Contract addresses](/technical/contract-addresses), [Smart contracts](/technical/smart-contracts), [Fees](/technical/fee-structure), [FAQ](/technical/faq), and [Developer API](/developers/developer-api) for **Base Mainnet (`8453`) Agent Wallet support**, **Agent Wallet V2 risk policies**, **Arc ↔ Base agent-wallet-only bridging**, and the completed V2 security hardening updates.

### 2026-12-16

- Added the complete **Limit Orders** documentation suite: the user guide ([Limit orders](/achswap/limit-orders)) and technical deep dive ([Limit orders architecture & audit deep dive](/technical/limit-orders)), covering contract inheritance/sequence/competition Mermaid diagrams, reused-vs-custom audit boundaries, KaTeX fee and partial-fill math, and permissionless integrator / public keeper bot examples.
- Synchronized [Contract addresses](/technical/contract-addresses), [Smart contracts](/technical/smart-contracts), [Fees](/technical/fee-structure), [Architecture](/technical/architecture), [Security](/technical/security), [FAQ](/technical/faq), [Introduction](/), and `llms.txt` to **38 / 38 verified contracts** and full Limit Orders coverage.
- Added high-level Pricing V2 continuous split optimization formulas (KKT optimality, chain-rule marginal derivatives, gas-aware pruning, and Pairwise Frank-Wolfe) to [Routing engine](/technical/routing-engine).
- Standardized gasless documentation wording across all guides and technical pages so every page consistently explains that network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee (matching the app's **"Gas covered"** UI).
- Removed the separate landing page so `docs.achswap.app/` opens directly into [Introduction](/) (with 301 redirects from `/introduction`), and upgraded all Mermaid diagrams with non-clipping responsive fitting and a click-to-expand fullscreen zoom lightbox.

### 2026-12-15

- Updated the full documentation suite across **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)**, aligning [Routing engine](/technical/routing-engine), [Smart routing](/achswap/smart-routing), [Swap execution](/technical/swap-execution), [Smart contracts](/technical/smart-contracts), [Contract addresses](/technical/contract-addresses), [API reference](/developers/api-reference), [Analytics](/achswap/analytics), [Explore](/achswap/explore), [Swap](/achswap/swap), [Quick start](/getting-started/quick-start), [Network setup](/getting-started/network-setup), [System status](/help/status), [Troubleshooting](/help/troubleshooting), [FAQ](/technical/faq), and `llms.txt` to `AchRouteExecutorV3`, `AchRouteExecutorBase`, `AchSponsoredExecutorV5`, `AchSponsoredExecutorBaseV5`, and **33/33 source-verified contracts**.
- Added rendered KaTeX mathematical specifications for the [self-funding dynamic gasless fee curve](/technical/fee-structure#dynamic-gasless-fees), anti-split subadditivity proof, gas-spike floor formula, net-delivery route ranking, signed price impact, exact executor fee rounding, V2 invariant, and daily XP doubling ladder.

### 2026-12-08

- Added the [System status](/help/status) guide documenting **[status.achswap.app](https://status.achswap.app)**, the 8 monitored components, retry and confirmation thresholds, live `AchRouteExecutorV2` fee/adapter/48-hour timelock reads, and the `GET https://status.achswap.app/api/status` JSON feed.
- Added a **Status** link to the documentation footer and `llms.txt`, and cross-linked the status page from [Introduction](/), [Troubleshooting](/help/troubleshooting), [Developer API](/developers/developer-api), [Errors and limits](/developers/errors-and-limits), [Fees](/technical/fee-structure), [Smart contracts](/technical/smart-contracts), and [Security](/technical/security).
- Clarified in [Fees](/technical/fee-structure) that the current **0% (0 bps)** protocol fee on regular and Developer API swaps is a promotional rate (not permanent) read live from `feeConfig()` on chain, with any increase subject to the 48-hour timelock.

### 2026-12-07

- Added the [Batch transactions (EIP-5792)](/achswap/batch-transactions) guide covering capability-gated 1-click atomic batching (`wallet_getCapabilities` → `wallet_sendCalls` → `wallet_getCallsStatus`) across regular swaps (AchSwap, KyberSwap, LI.FI, V2, V3, V4), V2/V3 add liquidity, V2 remove liquidity, V2 → V3 migration, and first-time Agent Wallet withdrawals, with automatic fail-closed fallback for standard EOAs and zero changes to Bridge or Gasless Permit2.
- Cross-linked batch transactions from [Swap tokens](/achswap/swap), [Wallet setup](/getting-started/wallet-setup), [Add liquidity](/achswap/add-liquidity), and [Remove liquidity](/achswap/remove-liquidity) (noting that V2 withdrawals also skip redundant LP approvals when allowance is already sufficient).
- **Developer Portal & platform polish:** Updated [developer.achswap.app](https://developer.achswap.app) to use standard `Authorization: Bearer` headers across the Playground and quick-start snippets, refined mobile header & API key cards, added custom favicons and OpenGraph link previews, and updated `robots.txt` so public landing pages are cleanly crawlable by search engines and AI assistants while `/dashboard` and `/api/` remain disallowed.

### 2026-12-06

- Added the [Developer Dashboard](/developers/developer-dashboard) guide covering Overview metrics, a rolling 90-day window (`1D`, `3D`, `7D`, `30D`, `90D`), separate **Quoted volume (USD)** and **Routed volume (USD)** charts, API key management, and the interactive Playground.
- Upgraded the [Analytics](/achswap/analytics) page and docs with a **Volume by routing source** breakdown (AchSwap, KyberSwap, LI.FI), Top traded tokens, Protocol insights, Today (UTC) live summary, and a **More → Analytics** navigation link.
- Refreshed [Arc Mainnet contract addresses](/technical/contract-addresses) (`AchRouteExecutorV2` live `feeConfig` version `3`) and updated [Bridge](/achswap/bridge) docs to reflect 65+ supported networks.
- Updated [API reference](/developers/api-reference) and [code examples](/developers/examples) (`GET /tokens`, `GET /volume`, self-service Developer Portal keys, and upgraded diagrams/code blocks), plus updated legal pages and link-preview metadata to reflect Quests & XP and current fees.

### 2026-12-03

- Updated fees across the docs to reflect **0%** AchSwap fee on regular swaps (AchSwap, KyberSwap, LI.FI and Developer API), **0.12%** on gasless swaps, and **0.25%** on bridges.
- Updated [Developer API](/developers/developer-api), [API reference](/developers/api-reference), and [errors and limits](/developers/errors-and-limits) for the [AchSwap Developer Portal](https://developer.achswap.app), `GET /tokens`, `GET /volume`, and 10 in-flight requests per key.

### 2026-10-20

- AchSwap routes execute on AchRouteExecutorV2; every AchSwap contract is source-verified (see [contract addresses](/technical/contract-addresses)).
- The Quests page, the pool page and the new Analytics page are live; their status notes are removed.
- [Gasless swaps](/achswap/gasless): only a swap that qualifies is gasless; any other swap goes through normally and you pay the gas, with no Permit2 request.
- [Verification](/technical/routing-engine#verification): the quote shown is what the simulated transaction paid, including when it pays up to 0.01% less than the router's estimate.

### 2026-10-10

- New pages: [API reference](/developers/api-reference), [code examples](/developers/examples), [errors and limits](/developers/errors-and-limits), this changelog.
- Request lifecycle and integration flow diagrams.
- Corrected: the swap page's tie margin between providers (see [smart routing](/achswap/smart-routing#how-the-best-route-is-chosen)).

### 2026-10-02

- First public Developer API page.
