---
sidebar_position: 3
title: Network setup (Arc & Base)
sidebar_label: Network setup
description: "Add Arc Mainnet (chain ID 5042) and Base Mainnet (chain ID 8453) to your wallet: RPC URLs, block explorers, gas currencies, and core token addresses."
---

# Network setup

AchSwap runs on **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)**. Most wallets add either network automatically when the app asks. If yours doesn't, add **Arc Mainnet** with these values (see [Base Mainnet](#base-mainnet-8453) below for Base):

| Wallet field | Value |
| --- | --- |
| Network name | Arc Mainnet |
| Chain ID | `5042` (`0x13b2`) |
| RPC URL | `https://rpc.mainnet.arc.io` |
| Currency symbol | USDC |
| Block explorer | [explorer.arc.io](https://explorer.arc.io) |

Check the chain ID before you transact. A network with the right name but a different chain ID is not Arc Mainnet.

Arc has two block explorers: [explorer.arc.io](https://explorer.arc.io) (Blockscout) and [ArcScan](https://arc.etherscan.io). Both show transactions and balances. AchSwap's contract sources are verified on ArcScan, which is why these docs link there.

## How USDC works on Arc

Arc uses USDC to pay network fees. That makes USDC special in two ways.

**It is both a token and gas.** The USDC you trade is the same balance your fees are paid from. Spend all of it and you can't pay for your next transaction. Keep a little back.

**It shows up in two forms.** The same balance can be read as:

| Form | Address | Decimals | Used by |
| --- | --- | --- | --- |
| ERC-20 | `0x3600000000000000000000000000000000000000` | 6 | Pools, approvals, most contracts |
| Native currency | none (sent as transaction value) | 18 | Gas, plain transfers |

These are two views of one balance, not two tokens. For example, 2.5 USDC is `2500000` in the ERC-20 form and `2500000000000000000` in the native form. Sending from either one lowers the same balance.

What this means in practice:

- Don't add a "wrapped USDC" token for Arc. There isn't one to add.
- If your wallet shows USDC twice, both entries are the same money.
- AchSwap routes accept USDC in either form, which is why a USDC swap needs no approval.

## Getting funds onto Arc

If your assets are on another chain, use the [Bridge](/achswap/bridge) to move them to Arc. Bridging USDC to Arc gives you both something to trade and the gas to trade with.

## Common tokens

| Token | Address | Decimals |
| --- | --- | --- |
| USDC | `0x3600000000000000000000000000000000000000` | 6 |
| EURC | `0xbEf5f6d51CB62b58e6A8f77868681825C6fe21c1` | 6 |
| cirBTC | `0x171A4217b86A807A64eB94757Db6849fb4bDbAA0` | 8 |

The full list, with the protocol contracts, is in the [contract reference](/technical/contract-addresses#arc-mainnet-5042).

---

## Base Mainnet (8453)

AchSwap supports **token swaps**, **zero-approval gasless swaps (`AchSponsoredExecutorBaseV5`)**, **non-custodial limit orders**, **Automatic mode & Agent Wallet V2** (swaps with `ETH ↔ WETH` wrapping, Arc ↔ Base agent-wallet bridging, and signed risk controls), **verified Basenames (`*.base.eth`)**, **swap XP**, and **bridging** on **Base Mainnet**. AchSwap V2/V3 liquidity pools and Daily GM check-ins remain **Arc Mainnet only**, while **Base Developer Portal / Developer API** expansion is currently **on hold** pending full onboarding and access across all Base liquidity pools.

| Wallet field | Value |
| --- | --- |
| Network name | Base |
| Chain ID | `8453` (`0x2105`) |
| RPC URL | `https://mainnet.base.org` |
| Currency symbol | ETH |
| Block explorer | [basescan.org](https://basescan.org) |

- **Gas & wrapping:** Base uses **ETH** for network fees (L2 execution + OP-Stack L1 data fee). Inside AchSwap's swap UI you can wrap and unwrap `ETH ↔ WETH` (`0x4200000000000000000000000000000000000006`) directly, and native ETH swaps through `AchRouteExecutorBase` require no separate approval. If you hold `USDC`, `EURC`, or `cbBTC` with `$0.00` ETH, turn on [Gasless swaps](/achswap/gasless) to swap directly into native ETH or any other token with zero approval transactions (see [gasless fees](/technical/fee-structure#dynamic-gasless-fees)).
- **Core tokens:** `WETH9` (`0x4200000000000000000000000000000000000006`), `USDC` (`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`), `EURC` (`0x60a3E35Cc302bFA44Cb288Bc5a4F316Fdb1adb42`), `cbBTC` (`0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf`), plus 80+ verified Base tokens including tokenized RWAs.

See the [Base contract reference](/technical/contract-addresses#base-mainnet-8453) for `AchRouteExecutorBase` (`0x57F8…07e1`), `AchSponsoredExecutorBaseV5` (`0x75DF…a784`), its 23 adapters, and all 88 configured DEX sources.
