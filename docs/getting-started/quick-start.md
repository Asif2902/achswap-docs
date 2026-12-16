---
sidebar_position: 1
description: "Make your first swap on AchSwap on Arc Mainnet (5042) or Base Mainnet (8453): connect a wallet, read a quote, approve or sign gaslessly, and confirm."
---

# Quick start

This walks you through your first swap on AchSwap on **Arc Mainnet (`5042`)** or **Base Mainnet (`8453`)**.

## What you need

- An EVM wallet such as MetaMask, Bitget Wallet, or any WalletConnect-compatible wallet. See [wallet setup](/getting-started/wallet-setup).
- **On Arc Mainnet:** a small amount of **USDC** for gas (USDC is both the gas currency and an ERC-20 token), or eligible tokens (`USDC`, `EURC`, `cirBTC`) in [Gasless swaps](/achswap/gasless) (no gas reserve required — network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee).
- **On Base Mainnet:** a fraction of a cent of **ETH** for gas, or eligible tokens (`USDC`, `EURC`, `cbBTC`) in [Gasless swaps](/achswap/gasless) even with `$0.00` ETH in your wallet (network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee).

If your funds are on another network, use the [Bridge](/achswap/bridge) first.

## Your first swap

1. **Open the app** at [trade.achswap.app](https://trade.achswap.app) and click **Connect Wallet**.
2. **Select your network.** Use the network switcher to pick **Arc Mainnet (`5042`)** or **Base Mainnet (`8453`)**. If your wallet is on another network, the app prompts you to switch cleanly. [Network setup](/getting-started/network-setup) has the RPC details if you need to add a network manually.
3. **Pick your tokens.** Choose what you pay in the top field and what you receive in the bottom one. Search by name, symbol, or contract address (imported tokens have their `decimals()` verified directly on chain).
4. **Enter an amount.** A quote appears within a second or so and auto-refreshes every 30 seconds while you review it.
5. **Read the quote.** Before you confirm, check:
   - **Minimum received:** the least you will receive after slippage. If prices move past your tolerance, the swap reverts and you keep your tokens.
   - **Price impact:** how much your trade moves the price against market reference prices. Under 1% is typical for liquid pairs; amber above 2%, orange above 5%, and red at 15%+ (which requires explicit confirmation).
   - **Network cost:** estimated gas (USDC on Arc, ETH on Base — or **"Gas covered"** in [gasless mode](/achswap/gasless), where network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee).
6. **Approve or sign.**
   - **Regular swaps:** Native USDC on Arc and native ETH on Base need no approval on AchSwap routes. For ERC-20 inputs, your wallet asks for an exact-amount approval by default (or turn on **Enable unlimited approval** to approve once per token and spender).
   - **Gasless swaps:** Zero approval transactions and no native gas token needed — sign the exact-amount permit and Permit2 witness off chain; network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee.
7. **Confirm the swap** in your wallet. The app tracks confirmation and links straight to [ArcScan](https://arc.etherscan.io) or [BaseScan](https://basescan.org).

```mermaid
flowchart TD
  A["Enter an amount (Arc or Base)"] --> B["Quotes from AchSwap, KyberSwap and LI.FI"]
  B --> C{"Best expected delivery<br/>after fees and gas"}
  C --> D{"Gasless mode or<br/>allowance high enough?"}
  D -->|No| E["Approve the token"]
  D -->|"Yes, or paying native USDC / ETH"| F["Confirm or sign in your wallet"]
  E --> F
  F --> G["Tokens arrive in one atomic tx,<br/>never below minimum received"]
```

## If something goes wrong

| What you see | What to do |
| --- | --- |
| No route found | Try a smaller amount, or verify the token has active liquidity on your chosen chain ([Explore](/achswap/explore)). |
| Transaction reverted | The price moved past your minimum, or the deadline passed. Refresh the quote and retry; only raise slippage on volatile pairs. |
| Not enough gas | Keep a few cents of USDC (Arc) or a small amount of ETH (Base), or turn on [Gasless swaps](/achswap/gasless) for eligible tokens. |
| Token not in the list | Paste its contract address. Unverified tokens show a warning: verify the address before trading. |

## Next steps

- Turn on [gasless swaps](/achswap/gasless) to trade with zero approval transactions on Arc or Base — network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee.
- [Add liquidity](/achswap/add-liquidity) on Arc to earn trading fees.
- Check [Quests and XP](/quests/overview): verified swaps on both Arc and Base automatically count toward daily XP.
