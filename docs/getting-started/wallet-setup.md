---
sidebar_position: 2
description: Connect a wallet to AchSwap on Arc, understand token approvals and Permit2, and check what you sign. AchSwap never asks for your seed phrase.
---

# Wallet setup

AchSwap has no accounts. Your wallet is your identity: it holds your tokens, signs your trades, and is how the Quests page knows your XP.

## Connecting

Click **Connect Wallet** in the app. You can use:

| Option | Good for |
| --- | --- |
| **Browser wallet** (MetaMask, or any wallet that injects into the browser) | Desktop, if you already use one. |
| **WalletConnect** | Mobile wallets: scan the QR code with your wallet app. |
| **Bitget Wallet** | Bitget users, desktop or mobile. |

For the Bridge, you can also connect a Solana wallet (Phantom, Backpack or Solflare) when Solana is the source or destination.

Once connected, select **Arc Mainnet (`5042`)** or **Base Mainnet (`8453`)** using the network switcher. [Network setup](/getting-started/network-setup) lists the values if you need to add a network by hand.

## Basenames (`*.base.eth`) on Base

If your wallet owns a primary **Basename** (`*.base.eth`) on Base Mainnet, AchSwap automatically resolves and displays it (along with a safe `https://` Basename avatar if set) in the header wallet button and account drawer while using Base, as well as on your [Quests profile and leaderboard](/quests/overview#your-profile). Every Basename is resolved via Base's L2Resolver (`0xC6d5…3BCD`) using ENSIP-19 reverse lookup and **forward-verified** (`addr(namehash(name)) == your wallet`) so no one can spoof your name. Your custom AchSwap `@username` takes precedence on Quests and the leaderboard if you set one.

## Approvals, in plain terms

Before a contract can move a token out of your wallet, you have to give it permission. That permission is an **approval**: a transaction that says "this contract may spend up to this much of this token".

- When you sell a token on AchSwap, your wallet asks for an approval if the swap contract's allowance is too low. By default the app approves exactly the amount of the swap, so the next swap asks again. Turn on **Enable unlimited approval** on the swap page to approve once per token and spender instead; the trade-off is a standing approval. See [approvals](/technical/security#approvals).
- **Native gas currencies need no approval** on AchSwap routes: native USDC on Arc (`AchRouteExecutorV3`) and native ETH on Base (`AchRouteExecutorBase`) execute straight from your wallet balance.
- KyberSwap and LI.FI routes need their own approvals, to their own contracts.
- [Gasless swaps](/achswap/gasless) on Arc (`USDC`, `EURC`, `cirBTC`) and Base (`USDC`, `EURC`, `cbBTC`) require **zero approval transactions** and **no native gas token** in your wallet: you sign an exact-amount EIP-2612 permit to Permit2 plus a Permit2 swap witness, network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee, and the allowance returns to **0** immediately when the swap settles.

Your wallet shows the token, the spender's address and the amount. Check the spender against the [contract reference](/technical/contract-addresses) if you're unsure. You can review and revoke old approvals at any time with an approval-management tool that supports Arc, or by sending an `approve(spender, 0)` transaction for the token.

### Smart-contract wallets

Some wallets are smart contracts, or ordinary wallets upgraded with EIP-7702. They check signatures with their own code, and a few reject valid signatures. On the Bridge, AchSwap detects these wallets and asks for an approval transaction instead of a signature, which works with every wallet.

When a smart-contract or EIP-7702 wallet advertises EIP-5792 atomic batching on Arc (`5042`), AchSwap automatically combines approvals and swaps or liquidity actions into a single confirmation. See [batch transactions](/achswap/batch-transactions).

## Before you sign anything

Make it a habit to check, in the wallet window itself:

1. **The site.** The request should come from `trade.achswap.app`.
2. **The network.** Arc Mainnet (chain ID `5042`) or Base Mainnet (chain ID `8453`).
3. **The action.** A swap, an approval or a signature, and the token and amount it names.
4. **The recipient.** Your own address, unless you set another one on purpose.

AchSwap never asks for your seed phrase or private key. Nobody from AchSwap will message you first asking you to sign something.

## Keep some gas (or use Gasless)

- **On Arc Mainnet (`5042`):** transactions pay gas in USDC from the same balance you trade with. When swapping normally, keep a few cents of USDC for gas — or turn on [Gasless swaps](/achswap/gasless) to swap 100% MAX of USDC, EURC, or cirBTC without keeping a gas reserve (network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee).
- **On Base Mainnet (`8453`):** normal swaps pay a fraction of a cent in native ETH for gas. If your wallet holds `USDC`, `EURC`, or `cbBTC` with `$0.00` ETH, turn on [Gasless swaps](/achswap/gasless) to swap directly into native ETH or any other token with zero approval transactions — network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee.
