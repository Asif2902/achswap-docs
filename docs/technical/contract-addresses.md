---
sidebar_position: 5
title: Contract addresses
sidebar_label: Contract addresses
description: "Every AchSwap contract address on Arc Mainnet (5042) and Base Mainnet (8453) with ArcScan and BaseScan links: route executors, adapters, gasless executor, tokens, and factories."
---

# Contract addresses

Updated **28 December 2026**. AchSwap contracts are deployed on **Arc Mainnet** (chain ID **5042**, links to [ArcScan](https://arc.etherscan.io)) and **Base Mainnet** (chain ID **8453**, swaps + zero-approval gasless swaps + non-custodial limit orders, links to [BaseScan](https://basescan.org)).

All **40 / 40 live contracts** across Arc Mainnet (`AchRouteExecutorV3`, 6 V3 adapters, `AchSponsoredExecutorV5`, `AchLimitOrderProtocol`, `AchFeeTakerV2`, `AchStopPrice`, `AchLimitFiller` — 12 contracts) and Base Mainnet (`AchRouteExecutorBase`, 23 adapters, `AchSponsoredExecutorBaseV5`, `AchFeeTakerV2`, `AchStopPrice`, `AchLimitFiller` — 28 contracts) — plus earlier Arc Mainnet contracts (`AchSwap` V2/V3, `AchRouteExecutorV2`, `AchRouteExecutor`, `AchSponsoredExecutorV3`, `AchFeeTaker` v1) — are **source-verified on Etherscan V2 (ArcScan & BaseScan) and Sourcify**. Source verification is not an audit: see [security](/technical/security#audit-and-verification-status). Before building a transaction yourself, check live state on chain, especially `feeConfig()`, `paused()`, and the active adapter list.

- Jump to **[Arc Mainnet (5042)](#arc-mainnet-5042)**
- Jump to **[Base Mainnet (8453)](#base-mainnet-8453)**

## Arc Mainnet (5042)

### Tokens

| Asset | Address | Notes |
| --- | --- | --- |
| USDC (ERC-20 interface) | [`0x3600000000000000000000000000000000000000`](https://arc.etherscan.io/address/0x3600000000000000000000000000000000000000) | 6 decimals. The same balance as native USDC. |
| Native USDC | `0x0000000000000000000000000000000000000000` | Gas currency, 18 decimals. This is a sentinel address, not a contract. |
| EURC | [`0xbEf5f6d51CB62b58e6A8f77868681825C6fe21c1`](https://arc.etherscan.io/address/0xbEf5f6d51CB62b58e6A8f77868681825C6fe21c1) | ERC-20 |
| cirBTC | [`0x171A4217b86A807A64eB94757Db6849fb4bDbAA0`](https://arc.etherscan.io/address/0x171A4217b86A807A64eB94757Db6849fb4bDbAA0) | ERC-20 |
| UnsupportedProtocol | [`0x8bcEaA40B9AcdfAedF85AdF4FF01F5Ad6517937f`](https://arc.etherscan.io/address/0x8bcEaA40B9AcdfAedF85AdF4FF01F5Ad6517937f) | The WETH placeholder in AchSwap's V2/V3 routers. ETH-path router methods are not supported. |

## AchSwap V2 and V3

| Contract | Address |
| --- | --- |
| V2 Factory | [`0xb0C2B0acb9c13079dDd871eDaF43Aabf6e88C530`](https://arc.etherscan.io/address/0xb0C2B0acb9c13079dDd871eDaF43Aabf6e88C530) |
| V2 Router | [`0x52FE40c00530db2e43d01652f903870571A14AFD`](https://arc.etherscan.io/address/0x52FE40c00530db2e43d01652f903870571A14AFD) |
| V3 Factory | [`0xaE54BF4C8078BaAAf7e17f8e01659Ea470a989FC`](https://arc.etherscan.io/address/0xaE54BF4C8078BaAAf7e17f8e01659Ea470a989FC) |
| V3 SwapRouter **(legacy interface, deadline required)** | [`0xEA0129203FBB99ebEea3f78B2d05b924f17FB556`](https://arc.etherscan.io/address/0xEA0129203FBB99ebEea3f78B2d05b924f17FB556) |
| V3 NonfungiblePositionManager | [`0x96366824D9240209cD236F5396054255ad1f5AA2`](https://arc.etherscan.io/address/0x96366824D9240209cD236F5396054255ad1f5AA2) |
| V3 QuoterV2 | [`0x659Da32F3F10566bDB6B55Ad84c182f1D00Ba058`](https://arc.etherscan.io/address/0x659Da32F3F10566bDB6B55Ad84c182f1D00Ba058) |
| V3 Migrator | [`0xE6395F899564D7D39Fe81D1EDa8b1680E5E396fa`](https://arc.etherscan.io/address/0xE6395F899564D7D39Fe81D1EDa8b1680E5E396fa) |
| V3 TickLens | [`0x0e981987Aca4ed06A256F1fC7A2c98DDAcc52E69`](https://arc.etherscan.io/address/0x0e981987Aca4ed06A256F1fC7A2c98DDAcc52E69) |

V3 fee tiers (fee in hundredths of a basis point, tick spacing): 100 (0.01%, 1), 500 (0.05%, 10), 3000 (0.3%, 60), 10000 (1%, 200) and 100000 (10%, 2000), read from the factory on 10 October 2026.

## Swap execution

Every AchSwap route on Arc Mainnet executes on **AchRouteExecutorV3** (deployed 9 December 2026), which consolidates all supported Arc liquidity into six execution adapters: IDs **2, 3, 4, 5, 6, and 8**. All 13 V3 and Slipstream factories (including Aero CL's `0x7F83…9751` factory, formerly on adapter 7) are consolidated into adapter 3, and the blocked ACTFUN V2 factory (`0x96E4…5034`) has been removed from adapter 2. Native USDC needs no adapter 1. It replaces `AchRouteExecutorV2` with unified `v3` linear (`FLAG_SINGLE_PULL`) and `v4` topological DAG route encoding, compact adapter payload support, Safe-first two-step ownership, and a restricted Operator EOA.

| Contract | Adapter id | Address | Deployment tx (block) |
| --- | ---: | --- | --- |
| AchRouteExecutorV3 | — | [`0xC78789b1c32DF7Dc2d92CE5795777AC5F3E0c1Cb`](https://arc.etherscan.io/address/0xC78789b1c32DF7Dc2d92CE5795777AC5F3E0c1Cb) | [`0xad90…c4ff`](https://arc.etherscan.io/tx/0xad902ff15e5190dffdec91d6e0e6591f9248de45ff03dfe2183e17a4342dc4ff) (35529169) |
| AchV2PairAdapterV3 (4 factories) | 2 | [`0x5Fd6768daC54F15d240B123e5eC33cce562001aE`](https://arc.etherscan.io/address/0x5Fd6768daC54F15d240B123e5eC33cce562001aE) | [`0x8582…d853`](https://arc.etherscan.io/tx/0x8582370086afd0346c2558447cc5bebfdf68336afca52cce7040b0e8913dd853) (35529177) |
| AchV3PoolAdapterV3 (13 factories) | 3 | [`0xe8dEE827a5B115CA51a7fb56c1b5422153F97E28`](https://arc.etherscan.io/address/0xe8dEE827a5B115CA51a7fb56c1b5422153F97E28) | [`0x7424…c4f7`](https://arc.etherscan.io/tx/0x74243bd28ce8ed32db232b9178d451f598c18e74ec45cb0805cc07b35aa5c4f7) (35529181) |
| AchV4HookAdapterV3 | 4 | [`0x9f453057775116C9a8B61233e5B38d61c0B2d7E2`](https://arc.etherscan.io/address/0x9f453057775116C9a8B61233e5B38d61c0B2d7E2) | [`0xdd9e…fe57`](https://arc.etherscan.io/tx/0xdd9e6523c370abfee2d86d5328d7cee54e1f0dc0e957b32998aad6e6555efe57) (35529184) |
| AchLunyaPoolAdapterV3 | 5 | [`0x292CAa88f5D19943EB09cb157602cd1a5724EBC6`](https://arc.etherscan.io/address/0x292CAa88f5D19943EB09cb157602cd1a5724EBC6) | [`0x22c6…0e88`](https://arc.etherscan.io/tx/0x22c6caf4005f0568a94e57a59a27b5cd6257d16c1827c1abf22f9d3638ce0e88) (35529189) |
| AchVirtualsBondingAdapterV3 | 6 | [`0xc3cC3D5001f3ae258F612714a6E0283d8a0155a9`](https://arc.etherscan.io/address/0xc3cC3D5001f3ae258F612714a6E0283d8a0155a9) | [`0x4329…8b35`](https://arc.etherscan.io/tx/0x4329eeeb2d8732dd2937d04cf5bef209a2e58ac565b4d4b0a296d32680b78b35) (35529192) |
| AchInfinityCLAdapterV3 | 8 | [`0x1D852083bD8E2e776dA1716996Dd70FEc21216Ae`](https://arc.etherscan.io/address/0x1D852083bD8E2e776dA1716996Dd70FEc21216Ae) | [`0x48d7…e3a0`](https://arc.etherscan.io/tx/0x48d766a4640b39cdac444d03fb970836143e83b0948867ea99a9fea7628ae3a0) (35529196) |

| Setting | Value |
| --- | --- |
| Protocol fee | 0 bps (0%) on regular & Developer API swaps, read live from `feeConfig()` (gasless swaps collect the active fixed or [dynamic gasless fee](/technical/fee-structure#dynamic-gasless-fees) once on the output via the partner slot) |
| Fee recipient | AchSwap treasury Safe [`0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`](https://arc.etherscan.io/address/0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0), paid directly on every swap |
| Fee configuration version | 1 |
| Owner (`Ownable2Step`) | AchSwap treasury Safe [`0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`](https://arc.etherscan.io/address/0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0) |
| Operator (EOA, restricted) | [`0x5820cdcEE868F395eB26fA9b00123f4b7530DC11`](https://arc.etherscan.io/address/0x5820cdcEE868F395eB26fA9b00123f4b7530DC11) (can schedule 48h adapters, cancel pending adapters, pause, and deny V4 hooks; cannot activate/disable adapters, unpause, or change fees/recipient) |
| Activation | [`0x6aae…8422`](https://arc.etherscan.io/tx/0x6aaea48a34248ceafe1906c911bd502ee83349355d55167348949c32f12a8422) (block 35529222). Adapters 2, 3, 4, 5, 6, and 8 were registered before activation and the one-shot bootstrap is permanently sealed (`initialized = true`, `paused = false`). |
| Route formats | `v3` linear (`FLAG_SINGLE_PULL`) and `v4` topological DAG |
| Compiler | solc 0.8.24, via-IR, optimizer 200 runs, EVM cancun |

**Adapter 8 (PancakeSwap Infinity CL).** Vault [`0x238a358808379702088667322f80aC48bAd5e6c4`](https://arc.etherscan.io/address/0x238a358808379702088667322f80aC48bAd5e6c4), CLPoolManager [`0xa0FfB9c1CE1Fe56963B0321B32E7A0302114058b`](https://arc.etherscan.io/address/0xa0FfB9c1CE1Fe56963B0321B32E7A0302114058b) (hook-free, fixed-fee pools).

### Previous executor (AchRouteExecutorV2, 20 October to 9 December 2026)

AchRouteExecutorV2 replaced the original AchRouteExecutor on 20 October 2026 (~22% less gas) and remains indexed for trade history and XP calculations.

| Contract | Adapter id | Address | Deployment tx (block) |
| --- | ---: | --- | --- |
| AchRouteExecutorV2 | — | [`0xF69036De0e32566CfF7C79c29229D441cdE3e48E`](https://arc.etherscan.io/address/0xF69036De0e32566CfF7C79c29229D441cdE3e48E) | [`0x22d5…559f`](https://arc.etherscan.io/tx/0x22d59c12754de3c06f7869ff28d9d67c636fcb7ceb805ee3b2bde9c76a5e559f) (26934048) |
| AchV2PairAdapterV2 | 2 | [`0x7cd4a7379A818e7Cd3C1EBf268C61F2b1CB95036`](https://arc.etherscan.io/address/0x7cd4a7379A818e7Cd3C1EBf268C61F2b1CB95036) | [`0xfb72…2983`](https://arc.etherscan.io/tx/0xfb72d7927d5a44a5b1d5db99499251c9f96b77d1d2511357aa2a1f1ab9f22983) (26934052) |
| AchV3PoolAdapterV2 | 3 | [`0x0a32f1222B1142fEEBEda1AD3576F062f68b701c`](https://arc.etherscan.io/address/0x0a32f1222B1142fEEBEda1AD3576F062f68b701c) | [`0x13db…d3cb`](https://arc.etherscan.io/tx/0x13db63b95e9403dd007c27824a2425146f0e1e0f9f0aa04aef0c4a8b65a5d3cb) (26934055) |
| AchV4HookAdapterV2 | 4 | [`0x3401A0c7E6F24fA48E8F531EB2172C08e4D7B89C`](https://arc.etherscan.io/address/0x3401A0c7E6F24fA48E8F531EB2172C08e4D7B89C) | [`0x4b1e…38a5`](https://arc.etherscan.io/tx/0x4b1eef2490b383eb4f53a1d43165240c672eb90def95bce4c1bd0aaed18538a5) (26934058) |
| AchLunyaPoolAdapterV2 | 5 | [`0xa358fcde6b34Bb3f3a35F4da3f74C9a096D171B9`](https://arc.etherscan.io/address/0xa358fcde6b34Bb3f3a35F4da3f74C9a096D171B9) | [`0xf3f8…1322`](https://arc.etherscan.io/tx/0xf3f80bd4099181ef8ca4af677c604fc342bdfcc5cffe0361be30a5dc031a1322) (26934061) |
| AchVirtualsBondingAdapterV2 | 6 | [`0x20d8058bC76093582aAc7D0315381AEB5F6Fa3DE`](https://arc.etherscan.io/address/0x20d8058bC76093582aAc7D0315381AEB5F6Fa3DE) | [`0x50f4…0370`](https://arc.etherscan.io/tx/0x50f4291bcc5b2b72f2ed7a0240a397fef955fb85ce82f821c15b8bf9fc3b0370) (26934064) |
| AchV3PoolAdapterV2 (Aero CL extension) | 7 | [`0x8e8F69dd49FcA98fc11EA9fE0c49618a6c04eB34`](https://arc.etherscan.io/address/0x8e8F69dd49FcA98fc11EA9fE0c49618a6c04eB34) | [`0x7160…7442`](https://arc.etherscan.io/tx/0x7160476971846aa02fc9b8b5eccba048b5e56f8df070276384261b7ea04e7442) (28525086) |
| AchInfinityCLAdapterV2 | 8 | [`0xFD12643beFdaec51f98A35fdf95920F63175b42D`](https://arc.etherscan.io/address/0xFD12643beFdaec51f98A35fdf95920F63175b42D) | Hook-free, fixed-fee Infinity CL |

| Setting | Value |
| --- | --- |
| Protocol fee | 0 bps (0%), fee configuration version 3 |
| Fee recipient | AchSwap treasury Safe [`0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`](https://arc.etherscan.io/address/0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0) |
| Owner | [`0x5820cdcEE868F395eB26fA9b00123f4b7530DC11`](https://arc.etherscan.io/address/0x5820cdcEE868F395eB26fA9b00123f4b7530DC11) |
| Activation | [`0x5cdd…67f7`](https://arc.etherscan.io/tx/0x5cdd639e012b30265273c91763e010b7056ab3dbe6610245928d0151856c67f7) (block 26934087); adapter 7 activated 4 November 2026 |
| Compiler | solc 0.8.24, via-IR, optimizer 200 runs, EVM cancun |

### Previous executor (AchRouteExecutor, until 20 October 2026)

AchRouteExecutor executed every AchSwap route from 1 to 20 October 2026. It still answers, so older transactions decode as before, but AchSwap no longer routes through it.

| Contract | Adapter id | Address | Deployment tx (block) |
| --- | ---: | --- | --- |
| AchRouteExecutor | — | [`0x1B844738455b8060D12839331b35893526E9d314`](https://arc.etherscan.io/address/0x1B844738455b8060D12839331b35893526E9d314) | [`0x6391…0bf0`](https://arc.etherscan.io/tx/0x63913865c8174ddfbdfcd59fd3efcd43b83fc360e5d0d67c2734996a687a0bf0) (23596879) |
| AchNativeAliasAdapter | 1 | [`0x42fc88372cf10aec294Cc5B18B4E8dfE992E9621`](https://arc.etherscan.io/address/0x42fc88372cf10aec294Cc5B18B4E8dfE992E9621) | [`0x94ef…3196`](https://arc.etherscan.io/tx/0x94ef2d0bb6ad6e8ade0ab60c4bc9bee0986e179d2f947f8f3f321dcc737c3196) (23596885) |
| AchV2PairExecutionAdapter | 2 | [`0x5Bb3251A2d803751d179f717e2df1739a3e01fD1`](https://arc.etherscan.io/address/0x5Bb3251A2d803751d179f717e2df1739a3e01fD1) | [`0x233a…c135`](https://arc.etherscan.io/tx/0x233a1dba1bcf4d5638f4c490f3e73debe4be3f75ef9686d50d9039e22eafc135) (23596891) |
| AchV3PoolExecutionAdapter | 3 | [`0xb9b9Ab2daee19b4DD2aB3194ae578605A5F4bffD`](https://arc.etherscan.io/address/0xb9b9Ab2daee19b4DD2aB3194ae578605A5F4bffD) | [`0x904d…b1be`](https://arc.etherscan.io/tx/0x904ddcf03dc012b85d6c39eeda47533afd56c90a7f4439b8ea4ac269aa13b1be) (23596896) |
| AchV4HookExecutionAdapter | 4 | [`0x74A60d5aAA7515b199Ce4aAd4E6D2eB7f25F0E16`](https://arc.etherscan.io/address/0x74A60d5aAA7515b199Ce4aAd4E6D2eB7f25F0E16) | [`0x58d0…7cba`](https://arc.etherscan.io/tx/0x58d0b0ed683eec2923e58212e803b5bd6206521439f9931a4280646e5b917cba) (23596902) |
| AchLunyaPoolExecutionAdapter | 5 | [`0x4383d30E2EFb44aDB8Af8f05754963df93388c88`](https://arc.etherscan.io/address/0x4383d30E2EFb44aDB8Af8f05754963df93388c88) | [`0x3163…d924`](https://arc.etherscan.io/tx/0x3163201b699bd39b10f0f3cb18c9cc8310b062fd37064355deae87d5dc14d924) (23596908) |
| AchVirtualsBondingAdapter | 6 | [`0x416660F95772Eb502E1B3E18025477EAF551c106`](https://arc.etherscan.io/address/0x416660F95772Eb502E1B3E18025477EAF551c106) | [`0x89b9…8936`](https://arc.etherscan.io/tx/0x89b9479e7f4d1efef7a26a5d882fe23c5fd3bee3d1c347b6d0d545b4dce38936) (23997536) |

| Setting | Value |
| --- | --- |
| Protocol fee | 25 bps (0.25%) of the output, charged once per swap |
| Fee recipient | AchSwap treasury Safe [`0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`](https://arc.etherscan.io/address/0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0), paid directly on every swap |
| Fee configuration version | 1 |
| Owner | [`0x5820cdcEE868F395eB26fA9b00123f4b7530DC11`](https://arc.etherscan.io/address/0x5820cdcEE868F395eB26fA9b00123f4b7530DC11) |
| Activation | `0x26001dac844c56eb59fba7b21ae46fa02d99c5779a1e66a99a3ca509a9f5d427` (block 23596946). Adapters 1 to 5 were active from the first block. Adapter 6 was scheduled in [`0x5961…096b`](https://arc.etherscan.io/tx/0x59618ab6d9b6275ce47699cb67593d5ff52ea82f3e255cf6afbc83a9207b096b) (block 23997539) and, after the two-day delay, activated in [`0x852e…9780`](https://arc.etherscan.io/tx/0x852e0d5a1526a2471bdccda6d62966d9955983327b42365ebc3fbfdd0e6c9780) (block 24349221). |
| Compiler | solc 0.8.24, via-IR, optimizer 200 runs, EVM cancun |

There is no fee vault and nothing to claim: each swap pays the fee to the Safe in the same transaction.

### Configured factories

These pools can be reached by `AchRouteExecutorV3`'s six active adapters (`2, 3, 4, 5, 6, 8`). Every configuration below is immutable after deployment.

**Adapter 2 (`AchV2PairAdapterV3` — 4 V2 factories).** Fee `997/1000` (0.30%) for every factory. The blocked ACTFUN factory (`0x96E4…5034`, present on retired `AchRouteExecutorV2`) was dropped from V3.

| Source | Factory |
| --- | --- |
| Uniswap V2 | [`0x89e5DB8B5aA49aA85AC63f691524311AEB649eba`](https://arc.etherscan.io/address/0x89e5DB8B5aA49aA85AC63f691524311AEB649eba) |
| AchSwap V2 | [`0xb0C2B0acb9c13079dDd871eDaF43Aabf6e88C530`](https://arc.etherscan.io/address/0xb0C2B0acb9c13079dDd871eDaF43Aabf6e88C530) |
| DyorSwap | [`0x942Bd5BFdc5317C5507e326f8EB4BB6058AB5C10`](https://arc.etherscan.io/address/0x942Bd5BFdc5317C5507e326f8EB4BB6058AB5C10) |
| Architex | [`0x3648cc1323b4729e472cffdC570C6096565b0923`](https://arc.etherscan.io/address/0x3648cc1323b4729e472cffdC570C6096565b0923) |

**Adapter 3 (`AchV3PoolAdapterV3` — 13 concentrated-liquidity factories consolidated).** `key` is the fee tier for fee-keyed factories and the tick spacing for Slipstream factories. Aero CL's `0x7F83…9751` factory (formerly on adapter 7 of retired `AchRouteExecutorV2`) is consolidated directly into adapter 3 on V3.

| Source | Factory | Pool key | Callback selector |
| --- | --- | --- | --- |
| Uniswap V3 | [`0xf0db7b58379503491d857dB50AC9ece64c653918`](https://arc.etherscan.io/address/0xf0db7b58379503491d857dB50AC9ece64c653918) | fee | `0xfa461e33` |
| AchSwap V3 | [`0xaE54BF4C8078BaAAf7e17f8e01659Ea470a989FC`](https://arc.etherscan.io/address/0xaE54BF4C8078BaAAf7e17f8e01659Ea470a989FC) | fee | `0x0e380b8a` |
| Synthra V3 | [`0x6307fc239C7964942c1BfFE51930E55606619c74`](https://arc.etherscan.io/address/0x6307fc239C7964942c1BfFE51930E55606619c74) | fee | `0x13abb0ca` |
| Synthra V3 (second factory) | [`0x84169F9aDF4F5F0e483BfC350498a85b1d7eC638`](https://arc.etherscan.io/address/0x84169F9aDF4F5F0e483BfC350498a85b1d7eC638) | fee | `0x13abb0ca` |
| UnitFlow V3 | [`0x5bfBCeb73d39F722B1cB83fD2F11736b28c1Be6d`](https://arc.etherscan.io/address/0x5bfBCeb73d39F722B1cB83fD2F11736b28c1Be6d) | fee | `0x82800e84` |
| SushiSwap V3 | [`0x7282249282902e1f99c2CB0A04230091bd30FE3A`](https://arc.etherscan.io/address/0x7282249282902e1f99c2CB0A04230091bd30FE3A) | fee | `0xfa461e33` |
| Bugle | [`0xB09f790A1907a1db006e88F14C4f0168fBee9598`](https://arc.etherscan.io/address/0xB09f790A1907a1db006e88F14C4f0168fBee9598) | fee | `0xfa461e33` |
| FlutchPad | [`0x389016a3c28150881FD91A0063109F7107c3F193`](https://arc.etherscan.io/address/0x389016a3c28150881FD91A0063109F7107c3F193) | fee | `0xfa461e33` |
| Aero CL (2026-10 main factory, Slipstream) | [`0x7F83235643181E440433400a027618Cd50879751`](https://arc.etherscan.io/address/0x7F83235643181E440433400a027618Cd50879751) | tick spacing | `0xfa461e33` |
| Aero CL (Slipstream) | [`0xb89Df768aF2CFE637ceB352c587Fe8edAf491d03`](https://arc.etherscan.io/address/0xb89Df768aF2CFE637ceB352c587Fe8edAf491d03) | tick spacing | `0xfa461e33` |
| Aero CL, earlier factory (Slipstream) | [`0x04625B046C69577EfC40e6c0Bb83CDBAfab5a55F`](https://arc.etherscan.io/address/0x04625B046C69577EfC40e6c0Bb83CDBAfab5a55F) | tick spacing | `0xfa461e33` |
| Archery (Slipstream) | [`0xC481038C013FE96F38CE7A2dC417b2B1B78b16A4`](https://arc.etherscan.io/address/0xC481038C013FE96F38CE7A2dC417b2B1B78b16A4) | tick spacing | `0xfa461e33` |
| Topaz (Slipstream) | [`0xaa5865dC3A60b25D305226d66fd573021f0D8fFB`](https://arc.etherscan.io/address/0xaa5865dC3A60b25D305226d66fd573021f0D8fFB) | tick spacing | `0xfa461e33` |

Protocol names are taken from on-chain evidence (V2 LP token names, V3 NFT position manager names, and deployer/owner provenance).

**Adapter 4 (Uniswap V4).** PoolManager [`0x8366a39CC670B4001A1121B8F6A443A643e40951`](https://arc.etherscan.io/address/0x8366a39CC670B4001A1121B8F6A443A643e40951), for hookless and hooked pools, subject to the Safe/Operator hook deny-list.

**Adapter 5 (Lunya).** Factory [`0x711492DF23F320745de6fD7f0ab9564FDBfeA016`](https://arc.etherscan.io/address/0x711492DF23F320745de6fD7f0ab9564FDBfeA016), callback selector `0xd9c40d3a`.

**Adapter 6 (Virtuals launch curves).** Bonding [`0xe026b7F0faC92F611495fC482C6493b9955EcafA`](https://arc.etherscan.io/address/0xe026b7F0faC92F611495fC482C6493b9955EcafA), FRouter [`0xB0CAe8fE86Ad8B852bf93825BB878Ea5c5AF1c89`](https://arc.etherscan.io/address/0xB0CAe8fE86Ad8B852bf93825BB878Ea5c5AF1c89), FFactory [`0x7841C01489bE445DC038201f8D5D21b6052A955E`](https://arc.etherscan.io/address/0x7841C01489bE445DC038201f8D5D21b6052A955E), asset (VIRTUAL) [`0x8C4252c87081c88c6Ad57d6dD97E1cAFebF842B7`](https://arc.etherscan.io/address/0x8C4252c87081c88c6Ad57d6dD97E1cAFebF842B7). Trades launch tokens against VIRTUAL while they are still on their bonding curve. The curve charges its own 1% trading tax on buys and sells, which quotes include, and launches still in their opening anti-sniper period are not routed. Once a token graduates, it trades on a Uniswap V2 pair through adapter 2.

**Adapter 8 (PancakeSwap Infinity CL).** Vault [`0x238a358808379702088667322f80aC48bAd5e6c4`](https://arc.etherscan.io/address/0x238a358808379702088667322f80aC48bAd5e6c4), CLPoolManager [`0xa0FfB9c1CE1Fe56963B0321B32E7A0302114058b`](https://arc.etherscan.io/address/0xa0FfB9c1CE1Fe56963B0321B32E7A0302114058b) (hook-free, fixed-fee pools).

## Gasless

Zero-approval Gasless V5 execution is live and source-verified on **Arc Mainnet (`AchSponsoredExecutorV5`)** and **Base Mainnet (`AchSponsoredExecutorBaseV5`, listed under [Base Mainnet](#gasless-base))**.

| Contract | Address | Notes |
| --- | --- | --- |
| AchSponsoredExecutorV5 | [`0xc71698D0992749315BE73D23F23F1876A3997643`](https://arc.etherscan.io/address/0xc71698D0992749315BE73D23F23F1876A3997643) | Active **zero-approval-tx** gasless executor (`executeWithPermit` exact-amount EIP-2612 + Permit2 witness, plus backwards-compatible `execute`). Deployed atomically in 1 tx [`0x7120…be5d`](https://arc.etherscan.io/tx/0x71200cdb15366c59fd07a6783a6839400aaa552f19bd6d877d92286cf0c1be5d) (block 36202636): Safe-owned from block 0 with zero bootstrap window, transient reentrancy guard, and zero standing allowance left after swap. |
| Permit2 | [`0x000000000022D473030F116dDEE9F6B43aC78BA3`](https://arc.etherscan.io/address/0x000000000022D473030F116dDEE9F6B43aC78BA3) | Canonical. Verifies the gasless witness signature and pulls the exact input. |
| Relayer | [`0x8bbB0990B9Ba9DeFDb10389e59955886F79B19cC`](https://arc.etherscan.io/address/0x8bbB0990B9Ba9DeFDb10389e59955886F79B19cC) | On the executor's relayer allowlist |
| Relayer | [`0x6e0df2d65d309b55B217B5237657302386E75584`](https://arc.etherscan.io/address/0x6e0df2d65d309b55B217B5237657302386E75584) | On the executor's relayer allowlist |

`AchSponsoredExecutorV5` is owned from block 0 by the AchSwap treasury Safe [`0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`](https://arc.etherscan.io/address/0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0) with containment-only Operator EOA [`0x5820cdcEE868F395eB26fA9b00123f4b7530DC11`](https://arc.etherscan.io/address/0x5820cdcEE868F395eB26fA9b00123f4b7530DC11) (`pause()` and `remove*` only; cannot add entries or unpause). It can call, and approve as spender, strictly these three targets (no legacy executors):

- AchRouteExecutorV3 [`0xC78789b1c32DF7Dc2d92CE5795777AC5F3E0c1Cb`](https://arc.etherscan.io/address/0xC78789b1c32DF7Dc2d92CE5795777AC5F3E0c1Cb)
- KyberSwap router [`0x6131B5fae19EA4f9D964eAc0408E4408b66337b5`](https://arc.etherscan.io/address/0x6131B5fae19EA4f9D964eAc0408E4408b66337b5)
- LI.FI diamond [`0xA4072583658Fae592A3506A42431cb6316a8d40b`](https://arc.etherscan.io/address/0xA4072583658Fae592A3506A42431cb6316a8d40b)

Previous gasless executors (still indexed by the volume ledger for history):
- `AchSponsoredExecutorV4` [`0xEA51Cc2E31D90A90fcb70FA6f487571E26358d8A`](https://arc.etherscan.io/address/0xEA51Cc2E31D90A90fcb70FA6f487571E26358d8A) (deployed block 35529173, tx `0xf1bf…b80b`, bootstrap sealed block 35529266)
- `AchSponsoredExecutorV3` [`0x5D5B486D032Da0B9d02651375CEe1107D40bef0b`](https://arc.etherscan.io/address/0x5D5B486D032Da0B9d02651375CEe1107D40bef0b) (deployed block 23434238, tx `0xbfb0…de26`)

See [gasless architecture](/technical/gasless).

## Periphery

| Contract | Address | Role |
| --- | --- | --- |
| AchArcNativeUsdcAdapter | [`0x097d6546db9fba2F908A88eE30FC870eb55fde90`](https://arc.etherscan.io/address/0x097d6546db9fba2F908A88eE30FC870eb55fde90) | Adds liquidity to, and swaps on, AchSwap's own V2/V3 contracts with USDC paid from the native balance, so no approval is needed. Its aggregator entry point is retired and not used. |

## Agent wallets

Automatic mode's agent wallets are MetaMask Delegation Framework v1.3.0 smart accounts deployed at identical deterministic addresses on both **Arc (`5042`)** and **Base (`8453`)** (with chain-isolated EIP-712 domains). MetaMask's DelegationManager is [`0xdb9B1e94B5b69Df7e401DDbedE43491141047dB3`](https://arc.etherscan.io/address/0xdb9B1e94B5b69Df7e401DDbedE43491141047dB3) and `NonceEnforcer` is [`0xDE4f2FAC4B3D87A1d9953Ca5FC09FCa7F366254f`](https://arc.etherscan.io/address/0xDE4f2FAC4B3D87A1d9953Ca5FC09FCa7F366254f). Every contract and caveat they use is in [agent wallet permissions](/technical/agent-wallet#the-contracts).

## External protocols

These belong to other protocols. AchSwap routes through their pools, but does not own or operate them.

| Uniswap contract | Address |
| --- | --- |
| V2 Factory | [`0x89e5DB8B5aA49aA85AC63f691524311AEB649eba`](https://arc.etherscan.io/address/0x89e5DB8B5aA49aA85AC63f691524311AEB649eba) |
| V2 Router | [`0x1f7d7550B1b028f7571E69A784071F0205FD2EfA`](https://arc.etherscan.io/address/0x1f7d7550B1b028f7571E69A784071F0205FD2EfA) |
| V3 Factory | [`0xf0db7b58379503491d857dB50AC9ece64c653918`](https://arc.etherscan.io/address/0xf0db7b58379503491d857dB50AC9ece64c653918) |
| V3 SwapRouter02 | [`0x53BF6B0684Ec7eF91e1387Da3D1a1769bC5A6F77`](https://arc.etherscan.io/address/0x53BF6B0684Ec7eF91e1387Da3D1a1769bC5A6F77) |
| V3 QuoterV2 | [`0x7DfD4F31be6814D2906BDE155c3e1B146EAc1468`](https://arc.etherscan.io/address/0x7DfD4F31be6814D2906BDE155c3e1B146EAc1468) |
| V4 PoolManager | [`0x8366a39CC670B4001A1121B8F6A443A643e40951`](https://arc.etherscan.io/address/0x8366a39CC670B4001A1121B8F6A443A643e40951) |
| Permit2 | [`0x000000000022D473030F116dDEE9F6B43aC78BA3`](https://arc.etherscan.io/address/0x000000000022D473030F116dDEE9F6B43aC78BA3) |

| Synthra contract | Address |
| --- | --- |
| V3 Factory | [`0x6307fc239C7964942c1BfFE51930E55606619c74`](https://arc.etherscan.io/address/0x6307fc239C7964942c1BfFE51930E55606619c74) |
| V3 Factory (second) | [`0x84169F9aDF4F5F0e483BfC350498a85b1d7eC638`](https://arc.etherscan.io/address/0x84169F9aDF4F5F0e483BfC350498a85b1d7eC638) |
| SwapRouter02 | [`0xa50eDe66a573eE5bB37E28AF5789B76aE5FEb828`](https://arc.etherscan.io/address/0xa50eDe66a573eE5bB37E28AF5789B76aE5FEb828) |
| QuoterV2 | [`0x9c179A7335B3fc841F59Aa6a62daf6d5c61b65D7`](https://arc.etherscan.io/address/0x9c179A7335B3fc841F59Aa6a62daf6d5c61b65D7) |
| NonfungiblePositionManager | [`0x2743b771659fD9CE13970d7367e7e84AF6a31049`](https://arc.etherscan.io/address/0x2743b771659fD9CE13970d7367e7e84AF6a31049) |

| UnitFlow contract | Address |
| --- | --- |
| V3 Factory | [`0x5bfBCeb73d39F722B1cB83fD2F11736b28c1Be6d`](https://arc.etherscan.io/address/0x5bfBCeb73d39F722B1cB83fD2F11736b28c1Be6d) |
| V3 PositionManager | [`0x300F5f2861eF0d9D3c6B812797C0A4c8b15C86a8`](https://arc.etherscan.io/address/0x300F5f2861eF0d9D3c6B812797C0A4c8b15C86a8) |

| Other | Address |
| --- | --- |
| Lunya factory | [`0x711492DF23F320745de6fD7f0ab9564FDBfeA016`](https://arc.etherscan.io/address/0x711492DF23F320745de6fD7f0ab9564FDBfeA016) |
| Aero CL (Slipstream) factory | [`0xb89Df768aF2CFE637ceB352c587Fe8edAf491d03`](https://arc.etherscan.io/address/0xb89Df768aF2CFE637ceB352c587Fe8edAf491d03) |

## Retired contracts

AchSwap no longer uses these contracts. They are listed only so that older transactions can be decoded. On 3 October 2026 the first AchRouteExecutor, the AchExecutionRouter and both earlier gasless executors were paused (blocks 23997611 to 23997620), so they no longer execute swaps.

| Contract | Address | Role |
| --- | --- | --- |
| AchRouteExecutor (first) | [`0xcD1bc4f6A4448FeA4DE51410D3b571732FE55Af8`](https://arc.etherscan.io/address/0xcD1bc4f6A4448FeA4DE51410D3b571732FE55Af8) | Previous route executor |
| AchExecutionRouter | [`0xb1C3B6B8B371aFd9c938AC064f7aeD33d6BC26cA`](https://arc.etherscan.io/address/0xb1C3B6B8B371aFd9c938AC064f7aeD33d6BC26cA) | Previous aggregator's execution entry point |
| AchQuoteEngine | [`0x07A2583092711D15dd9C854C7ec21f8fD5819285`](https://arc.etherscan.io/address/0x07A2583092711D15dd9C854C7ec21f8fD5819285) | Previous aggregator's on-chain quoting |
| AchExactOutputQuoter | [`0x099163157daFdC4a7819F04442A5Ae686801214d`](https://arc.etherscan.io/address/0x099163157daFdC4a7819F04442A5Ae686801214d) | Previous aggregator's exact-output quoting |
| AchFeeController | [`0x98a90461f0D4E442914A0848faC7c1fd1630D189`](https://arc.etherscan.io/address/0x98a90461f0D4E442914A0848faC7c1fd1630D189) | Previous aggregator's fee settings |
| AchVault | [`0x4b31cf5a5Ce8cC3C7fB3DcCA244eeE5F6Bd72CAa`](https://arc.etherscan.io/address/0x4b31cf5a5Ce8cC3C7fB3DcCA244eeE5F6Bd72CAa) | Previous aggregator's fee vault |
| AchMultiHopRouter | [`0xbc66DbbD4f0753850f5401C3ca12B7AE021A17E6`](https://arc.etherscan.io/address/0xbc66DbbD4f0753850f5401C3ca12B7AE021A17E6) | Chained swaps on the previous aggregator |
| AchSponsoredExecutor v2 | [`0x114FFB915eF00173D1c986c6FF5d445175622442`](https://arc.etherscan.io/address/0x114FFB915eF00173D1c986c6FF5d445175622442) | Two-signature gasless executor |
| AchSponsoredExecutor v1 | [`0x1bC5c96ce21bc721e97DcBeABe787B9d83Dc8b1d`](https://arc.etherscan.io/address/0x1bC5c96ce21bc721e97DcBeABe787B9d83Dc8b1d) | First gasless executor |

<details>
<summary>Retired adapters</summary>

Adapters of the first route executor, by id:

| Id | Address |
| ---: | --- |
| 1 | [`0x6E09bA0f592B5b5FCf68345543fC14493D248006`](https://arc.etherscan.io/address/0x6E09bA0f592B5b5FCf68345543fC14493D248006) |
| 3 | [`0xC3d0C39A45db9f5Cae45015d290533Ddbbf9E4d5`](https://arc.etherscan.io/address/0xC3d0C39A45db9f5Cae45015d290533Ddbbf9E4d5) |
| 4 | [`0x50aE6e6D358167b252186d400f0449f6823A7144`](https://arc.etherscan.io/address/0x50aE6e6D358167b252186d400f0449f6823A7144) |
| 8 | [`0x87B23C9160F919ef5AcCB156740bB2d33Cb44F35`](https://arc.etherscan.io/address/0x87B23C9160F919ef5AcCB156740bB2d33Cb44F35) |
| 9 | [`0x536598BA24D45597c36E0D93D37E3220258fe1BB`](https://arc.etherscan.io/address/0x536598BA24D45597c36E0D93D37E3220258fe1BB) |
| 10 | [`0x377e0233C3279812C29eDCef086664cc210269B5`](https://arc.etherscan.io/address/0x377e0233C3279812C29eDCef086664cc210269B5) |
| 12 | [`0xf808A11DFa2D9488f815Fe1Da64e274aba053B6D`](https://arc.etherscan.io/address/0xf808A11DFa2D9488f815Fe1Da64e274aba053B6D) |
| 13 | [`0x4c736E45d92b49Bc998D5407B63F4cd818809460`](https://arc.etherscan.io/address/0x4c736E45d92b49Bc998D5407B63F4cd818809460) |
| 14 | [`0x2D3C6053E69c130a868e82Dbf3833fBeF9fE7C63`](https://arc.etherscan.io/address/0x2D3C6053E69c130a868e82Dbf3833fBeF9fE7C63) |
| 15 | [`0x62a4dcb6D7cbD6eC0d43565dBfd18D4431c3a58f`](https://arc.etherscan.io/address/0x62a4dcb6D7cbD6eC0d43565dBfd18D4431c3a58f) |
| 16 | [`0x04732F7ACED4ddb0dfa4e10Af02356b8a2b17f61`](https://arc.etherscan.io/address/0x04732F7ACED4ddb0dfa4e10Af02356b8a2b17f61) |
| 17 | [`0xEB4b84fFa5943b3b9904a4c78fC712f476C52b36`](https://arc.etherscan.io/address/0xEB4b84fFa5943b3b9904a4c78fC712f476C52b36) |

Adapters of the previous aggregator's quote engine, by slot:

| Slot | Address |
| ---: | --- |
| 0 | [`0xe44Af61361C865F57d8dD01e23F4A1345e4D8295`](https://arc.etherscan.io/address/0xe44Af61361C865F57d8dD01e23F4A1345e4D8295) |
| 1 | [`0xD4a72c30cDfae65C24BEE00bcc214b336c538da9`](https://arc.etherscan.io/address/0xD4a72c30cDfae65C24BEE00bcc214b336c538da9) |
| 2 | [`0xB131a72daa17c072Ea7819E60991F22b4B8D7063`](https://arc.etherscan.io/address/0xB131a72daa17c072Ea7819E60991F22b4B8D7063) |
| 3 | [`0x4d6F3B4F9d458D721545b2B870C59A7649304d6b`](https://arc.etherscan.io/address/0x4d6F3B4F9d458D721545b2B870C59A7649304d6b) |
| 4 | [`0x733B9e4Bf981F5fC18E6e3bD39903B9C9E91D7B5`](https://arc.etherscan.io/address/0x733B9e4Bf981F5fC18E6e3bD39903B9C9E91D7B5) |
| 5 | [`0x90A2A4fe619aC2aF9440f4566fF4F178e637F139`](https://arc.etherscan.io/address/0x90A2A4fe619aC2aF9440f4566fF4F178e637F139) |
| 6 | [`0xE9C9f26a11c69f901bEeb37f84d4a4f913314f4f`](https://arc.etherscan.io/address/0xE9C9f26a11c69f901bEeb37f84d4a4f913314f4f) |
| 7 | [`0x0b5e9c5c603b310563AD6f91A2817f49148221fe`](https://arc.etherscan.io/address/0x0b5e9c5c603b310563AD6f91A2817f49148221fe) |
| 8 | [`0x121091C3748AD9e14d8d60c69e8943fE7d1f27Fd`](https://arc.etherscan.io/address/0x121091C3748AD9e14d8d60c69e8943fE7d1f27Fd) |
| 9 | [`0x573d00726A0d1308fEf99d330acC6152a17B1a11`](https://arc.etherscan.io/address/0x573d00726A0d1308fEf99d330acC6152a17B1a11) |
| 10 | [`0x93379541341480be03aE3E180B33cbF80E3453C3`](https://arc.etherscan.io/address/0x93379541341480be03aE3E180B33cbF80E3453C3) |
| 11 | [`0xa780116bF3De4F4894A3b925bA0DC39201DEf391`](https://arc.etherscan.io/address/0xa780116bF3De4F4894A3b925bA0DC39201DEf391) |

</details>

### Limit orders (Arc) {#limit-orders-arc}

Non-custodial limit orders on Arc Mainnet (`5042`), deployed 15 December 2026, with `AchStopPrice` added 28 December 2026 (`solc 0.8.30`, `via-IR`, optimizer `1,000,000` runs, EVM `cancun`), source-verified on ArcScan and Sourcify. See [Limit orders architecture & integrator guide](/technical/limit-orders).

| Contract | Address | Notes |
| --- | --- | --- |
| AchLimitOrderProtocol | [`0x00000000889E547Cee4774354dF428D4eD9C2aeB`](https://arc.etherscan.io/address/0x00000000889E547Cee4774354dF428D4eD9C2aeB#code) | Verbatim audited 1inch LOP v4.3.5 (`OrderMixin`), CreateX 8-zero vanity deploy [`0x4fb8…e62d`](https://arc.etherscan.io/tx/0x4fb8bd5ccca6fbe199aa7d93443c4e5a22f7ad453e87e933096af4546d35e62d) (block `36523413`). EIP-712 domain: `"AchSwap Limit Orders"` v`"4"`. Safe owner from block 0. Only contract makers approve. |
| AchFeeTakerV2 | [`0x00000000c937a3d8ae5260F563C043f336612407`](https://arc.etherscan.io/address/0x00000000c937a3d8ae5260F563C043f336612407#code) | Governed subclass of audited 1inch `FeeTaker` v4.3.5 deployed via CreateX `deployCreate3` at the **same `0x00000000…` address on Arc & Base**; `0.01%` (`10/1e5`) initial fee to Safe, `0%`–`0.50%` cap (instant decreases, Safe-approved 48h timelocked increases) & `0s` permissionless public fills (`extraData[6] == 0x00`). Deploy [`0x59e6…ec5b`](https://arc.etherscan.io/tx/0x59e69822b7cf0c13d1659bffe12afba67c03811e3c492d68a349f326d006ec5b) (block `37549655`). Supersedes V1 [`0xA197…2259`](https://arc.etherscan.io/address/0xA197E93A67A33ADcB071B83f574c736Cd3752259#code). |
| AchLimitFiller | [`0x9FD2abd409d4972E059a252f3d5B54F129B77596`](https://arc.etherscan.io/address/0x9FD2abd409d4972E059a252f3d5B54F129B77596#code) | Stateless fallback keeper helper; immutable 2-target allowlist (`AchRouteExecutorV3` + KyberSwap only). Never approved by users. Deploy [`0x12e1…ed54`](https://arc.etherscan.io/tx/0x12e1c41c539a23bd7264341231065619c4355bb5c00e6da3cd4bf0872c56ed54) (block `36523420`). |
| AchStopPrice | [`0x000000000db0F062aC0C35c13FFE7556D84a9a6a`](https://arc.etherscan.io/address/0x000000000db0F062aC0C35c13FFE7556D84a9a6a#code) | Prices orders with a [stop loss](/technical/limit-orders#6-take-profit-and-stop-loss) from Chainlink when they fill, for **2 pairs** on Arc. Same address on Arc & Base via CreateX `deployCreate3`. Holds no funds, never approved by users. Safe-owned; pairs can be added but not changed. Deploy [`0x1ee2…85aa`](https://arc.etherscan.io/tx/0x1ee2e58b449c2c5051373b639b9359d5e39960161dc78e021768ed87eb4685aa) (block `38615355`). |

For live Arc transactions, use [arc.etherscan.io](https://arc.etherscan.io) or [explorer.arc.io](https://explorer.arc.io).

---

## Base Mainnet (8453)

**Network:** Base Mainnet, chain ID **8453**. Swaps, zero-approval Gasless V5, non-custodial Limit Orders, and Agent Wallet V2 (route executor deployed 11 December 2026; gasless executor deployed 14 December 2026; limit order contracts deployed 15 December 2026; all **28** AchSwap contracts source-verified on [BaseScan](https://basescan.org) and Sourcify).

AchSwap does **not** deploy V2/V3 liquidity contracts on Base (liquidity pools and Daily GM remain Arc Mainnet only). Base **Agent Wallets** reuse MetaMask's Delegation Framework v1.3.0 at the same deterministic addresses as Arc (`DelegationManager` [`0xdb9B…7dB3`](https://basescan.org/address/0xdb9B1e94B5b69Df7e401DDbedE43491141047dB3), see [agent wallet permissions](/technical/agent-wallet)). Base **Developer Portal / Developer API** expansion is currently **on hold** pending full onboarding and access across all Base liquidity pools.

### Core tokens and infrastructure

| Asset / Contract | Address | Notes |
| --- | --- | --- |
| Native ETH | `0x0000000000000000000000000000000000000000` | Gas currency, 18 decimals (sentinel address, not a contract). |
| WETH9 | [`0x4200000000000000000000000000000000000006`](https://basescan.org/address/0x4200000000000000000000000000000000000006) | Canonical Base wrapped ETH (`nativeAlias`, `nativeScale = 1`). |
| USDC | [`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`](https://basescan.org/address/0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913) | Native Circle USDC (6 decimals, EIP-2612 gasless input). |
| EURC | [`0x60a3E35Cc302bFA44Cb288Bc5a4F316Fdb1adb42`](https://basescan.org/address/0x60a3E35Cc302bFA44Cb288Bc5a4F316Fdb1adb42) | Native Circle EURC (6 decimals, EIP-2612 gasless input). |
| cbBTC | [`0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf`](https://basescan.org/address/0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf) | Coinbase Wrapped BTC (8 decimals, EIP-2612 gasless input). |
| Permit2 | [`0x000000000022D473030F116dDEE9F6B43aC78BA3`](https://basescan.org/address/0x000000000022D473030F116dDEE9F6B43aC78BA3) | Canonical Permit2 singleton. |
| Multicall3 | [`0xcA11bde05977b3631167028862bE2a173976CA11`](https://basescan.org/address/0xcA11bde05977b3631167028862bE2a173976CA11) | Canonical Multicall3 singleton. |
| Base L2Resolver (Basenames) | [`0xC6d566A56A1aFf6508b41f6c90ff131615583BCD`](https://basescan.org/address/0xC6d566A56A1aFf6508b41f6c90ff131615583BCD) | Official Basenames (`*.base.eth`) ENSIP-19 reverse + forward resolver. |

### Gasless (Base) {#gasless-base}

| Contract | Address | Notes |
| --- | --- | --- |
| AchSponsoredExecutorBaseV5 | [`0x75DF8C95b31F0Dac9a68720C072f3d5da40Aa784`](https://basescan.org/address/0x75DF8C95b31F0Dac9a68720C072f3d5da40Aa784#code) | Active **zero-approval-tx** Base gasless executor (`executeWithPermit` + `execute`, strictly `USDC`, `EURC`, `cbBTC` inputs, supports native ETH outputs, `order.value == 0`). Atomic 1-tx deploy [`0xd6b2…8ad0`](https://basescan.org/tx/0xd6b25407caa83b617e068fbe4f8d2a59569f5567a0b572a6b73bd32412f78ad0) (block `70079234`). Safe-owned from block 0 (`0x0dbd…BCf0`), containment-only operator (`0x5820…DC11`). BaseScan + Sourcify `exact_match`. |
| LI.FI FeeForwarder (Base) | [`0xDe2b920506EE931a6A2ABDF566526220214FBbAE`](https://basescan.org/address/0xDe2b920506EE931a6A2ABDF566526220214FBbAE) | Verified LI.FI Base fee forwarder for gasless swaps. |
| Relayers (shared EOAs with Arc) | [`0x8bbB…19cC`](https://basescan.org/address/0x8bbB0990B9Ba9DeFDb10389e59955886F79B19cC), [`0x6e0d…5584`](https://basescan.org/address/0x6e0df2d65d309b55B217B5237657302386E75584) | On the executor's relayer allowlist with per-chain nonce & job isolation. |

### Limit orders (Base) {#limit-orders-base}

Non-custodial limit orders on Base Mainnet (`8453`) reuse the canonical live **1inch Limit Order Protocol v4** (`0x1111…2A65`) unchanged, paired with verified `AchFeeTakerV2` (upgraded 21 December 2026), `AchStopPrice` (added 28 December 2026) and `AchLimitFiller` (`solc 0.8.30`, `via-IR`, optimizer `1,000,000` runs, source-verified on BaseScan and Sourcify). See [Limit orders architecture & integrator guide](/technical/limit-orders).

| Contract | Address | Notes |
| --- | --- | --- |
| Canonical 1inch LOP v4 | [`0x111111125421cA6dc452d289314280a0f8842A65`](https://basescan.org/address/0x111111125421cA6dc452d289314280a0f8842A65#code) | 100% reused canonical 1inch deployment. EIP-712 domain: `"1inch Aggregation Router"` v`"6"`. Only contract makers approve. |
| AchFeeTakerV2 | [`0x00000000c937a3d8ae5260F563C043f336612407`](https://basescan.org/address/0x00000000c937a3d8ae5260F563C043f336612407#code) | Governed subclass of audited 1inch `FeeTaker` v4.3.5 deployed via CreateX `deployCreate3` at the **same `0x00000000…` address on Arc & Base**; `0.01%` (`10/1e5`) initial fee to Safe, `0%`–`0.50%` cap (instant decreases, Safe-approved 48h timelocked increases) & `0s` permissionless public fills (`extraData[6] == 0x00`). Deploy [`0xb277…ad39`](https://basescan.org/tx/0xb27722b48a934608a3bac29930fc8465556b87bf94c25d4de38328505513ad39) (block `73388175`). Supersedes V1 [`0xD009…551d`](https://basescan.org/address/0xD009e9b285833f74A84A4068FA006755bf83551d#code). |
| AchLimitFiller | [`0x6E9FC8d50f6630DC037d2ab737BBBD9bca41458A`](https://basescan.org/address/0x6E9FC8d50f6630DC037d2ab737BBBD9bca41458A#code) | Stateless fallback keeper helper; immutable 2-target allowlist (`AchRouteExecutorBase` + KyberSwap only). Never approved by users. Deploy [`0xb75e…3e1f`](https://basescan.org/tx/0xb75eacd10618c5b62a0bd36a19a4261d4b9dbaea84bdfec46847d88ffa413e1f) (block `70823333`). |
| AchStopPrice | [`0x000000000db0F062aC0C35c13FFE7556D84a9a6a`](https://basescan.org/address/0x000000000db0F062aC0C35c13FFE7556D84a9a6a#code) | Prices orders with a [stop loss](/technical/limit-orders#6-take-profit-and-stop-loss) from Chainlink when they fill, for **11 pairs** on Base. Same address on Arc & Base via CreateX `deployCreate3`. Holds no funds, never approved by users. Safe-owned; pairs can be added but not changed. Deploy [`0x1064…117f`](https://basescan.org/tx/0x1064b8e1fc7fa3e604bf0e9508cc323254ec02a808c4807c2ecddce73266117f) (block `76051732`). |

### Swap execution (Base)

`AchRouteExecutorBase` is a standalone deployment for Base Mainnet (`8453`) with zero shared contracts with Arc. It shares the same `v3` linear (`FLAG_SINGLE_PULL`) and `v4` topological DAG route encoding and executes across **23 adapters (IDs 2, 3, 4, 6, 8–26)** covering **88 verified Base DEX factories, pools, vaults, and prop-AMMs** (superseding the earlier 19-adapter deployment `0x055Fd3fA7bcEdA2c2Ef237175E023bee0b3da5e9` and initial 6-adapter deployment `0xA5187aA59AECe57aB22F633ABb2BFE9F30036102`).

| Contract | Adapter id | Address | Deployment tx (block) |
| --- | ---: | --- | --- |
| AchRouteExecutorBase | — | [`0x57F8C5C1950E70162778EE9643A9455D830407e1`](https://basescan.org/address/0x57F8C5C1950E70162778EE9643A9455D830407e1) | [`0xea16…d3eb`](https://basescan.org/tx/0xea16d1601c51ea00312d954450482eee2a0b2fc90907a7a573d9a1db5394d3eb) (69149018) |
| AchV2PairAdapterBase (18 factories) | 2 | [`0x0D7a07BA1Fb27E32522C5A54C13c51d4183B61F7`](https://basescan.org/address/0x0D7a07BA1Fb27E32522C5A54C13c51d4183B61F7) | [`0x9b71…21e7`](https://basescan.org/tx/0x9b718ff200516749ac6bf8161f7f442b4621319099fd3d862a7f7667c20e21e7) (69149022) |
| AchV3PoolAdapterBase (21 factories) | 3 | [`0xE0Ca7D33D1813aA320dD96309a915d7087EdCe69`](https://basescan.org/address/0xE0Ca7D33D1813aA320dD96309a915d7087EdCe69) | [`0x8efe…116b`](https://basescan.org/tx/0x8efe394eecacdfdb3adf770dafb940d2bd9b38bef89fb82b78a9bf92fd37116b) (69149026) |
| AchV4HookAdapterBase (Uniswap V4 + hooks) | 4 | [`0x0DfbE65cbF7DD0662fb8416566407a0bCDe5cdDA`](https://basescan.org/address/0x0DfbE65cbF7DD0662fb8416566407a0bCDe5cdDA) | [`0xbc1b…1210`](https://basescan.org/tx/0xbc1ba4f11b2fe1adb545e49551cb5340f6ddf0a381fb1021ad2b156a89261210) (69149030) |
| AchVirtualsBondingAdapterBase (V1/V2/V4) | 6 | [`0x759ea022387b91D1AADb8A56586e23338FDB9B84`](https://basescan.org/address/0x759ea022387b91D1AADb8A56586e23338FDB9B84) | [`0x783d…884e`](https://basescan.org/tx/0x783d4712e13bbef0889fe627468c50b67cace3993c9f63f5e89c718a565e884e) (69149069) |
| AchInfinityCLAdapterBase (V2, hooks + dyn fee) | 8 | [`0xB514CE6851ffec8F957A3C5483837e32172cf2b1`](https://basescan.org/address/0xB514CE6851ffec8F957A3C5483837e32172cf2b1) | [`0xb271…064c`](https://basescan.org/tx/0xb271beecec623950b693eea54e5b2bfe62b421f3bb0544deeb62800489ac064c) (69149073) |
| AchSolidlyV2AdapterBase (7 factories, incl. Mode 4) | 9 | [`0x7A1ABc3dbDbffb58b1c1241Ed4917388fC1D707b`](https://basescan.org/address/0x7A1ABc3dbDbffb58b1c1241Ed4917388fC1D707b) | [`0xfbf9…c5a4`](https://basescan.org/tx/0xfbf9ecff1367a8c42c869a88e6119ead920bdedfacab0878d98e564a7e14c5a4) (69149076) |
| AchAlgebraAdapterBase (9 Integral/V1.9 factories) | 10 | [`0xcab17975f7ef8F5E3e384F4a42FFcEf9bD64c6f2`](https://basescan.org/address/0xcab17975f7ef8F5E3e384F4a42FFcEf9bD64c6f2) | [`0x1775…cf0f`](https://basescan.org/tx/0x177502c702a61feeddb510b02852389f174bdccc9576d92f065f59cd33bacf0f) (69149080) |
| AchCurveAdapterBase (5 Curve factories) | 11 | [`0x33C0785De6dcDF839E8AC2FEA958d8b875B8864C`](https://basescan.org/address/0x33C0785De6dcDF839E8AC2FEA958d8b875B8864C) | [`0x4481…6358`](https://basescan.org/tx/0x4481d2e964c113b2f0b9e35949998f3320ca52535296508941bdf1085f9c6358) (69149088) |
| AchFluidDexT1AdapterBase (ERC-20 + native ETH) | 12 | [`0x2668F30e6D29140c5A50a0291Bb0E0E72357bB61`](https://basescan.org/address/0x2668F30e6D29140c5A50a0291Bb0E0E72357bB61) | [`0x8255…7557`](https://basescan.org/tx/0x825536698074ffe7b901ca28ef3d11a6f47670d0bb0ee0e41b3bc72a384f7557) (69149097) |
| AchWooFiV2AdapterBase (WOOFi V2.2) | 13 | [`0x5D111B9C6D48090c526cCde04bc484Bcb3661B53`](https://basescan.org/address/0x5D111B9C6D48090c526cCde04bc484Bcb3661B53) | [`0xb67e…9c28`](https://basescan.org/tx/0xb67e7f61dfc3b1f5ff68e354e781e3781bab99174827d90a2515a7a8db3e9c28) (69149102) |
| AchDodoV2AdapterBase (DPP/DVM/DSP) | 14 | [`0x4298c674D404bb1193Ca01192b60e44304d189A2`](https://basescan.org/address/0x4298c674D404bb1193Ca01192b60e44304d189A2) | [`0xddc5…7513`](https://basescan.org/tx/0xddc53b57a318d8d28c3c8bdad6d9c9588cd596b70a007755c17e936fa3047513) (69149105) |
| AchMaverickV2AdapterBase | 15 | [`0x11F3aEAa2a9b39b86E0c69fa0058859A6e1cD091`](https://basescan.org/address/0x11F3aEAa2a9b39b86E0c69fa0058859A6e1cD091) | [`0x3bc0…53a2`](https://basescan.org/tx/0x3bc0a1943e2adace785708e10b3aaa925fe0fba9b37fcd9357464494c0fe53a2) (69149109) |
| AchSkyPSM3AdapterBase (USDC/USDS/sUSDS) | 16 | [`0x4fbf46a75bA4B71E9ab7Da5e7c5c8670C333a5aA`](https://basescan.org/address/0x4fbf46a75bA4B71E9ab7Da5e7c5c8670C333a5aA) | [`0x658c…9c04`](https://basescan.org/tx/0x658c6060c6b3922e587e930d76ec5e00f46e7d86c992c0bc30cc7c1fddd79c04) (69149116) |
| AchBalancerV2AdapterBase (+ Gyro ECLP) | 17 | [`0x857591cce36FC9e6B2E8B87e095f419b62B28Ba2`](https://basescan.org/address/0x857591cce36FC9e6B2E8B87e095f419b62B28Ba2) | [`0xdc78…da78`](https://basescan.org/tx/0xdc7812ecde2efa7f7988881fdda8a13dba4415647409b28a0d06704461c6da78) (69149120) |
| AchBalancerV3AdapterBase (BalV3 + Frontier) | 18 | [`0x8610c1D649d3A1A0789099D23ee6d6f46D37900e`](https://basescan.org/address/0x8610c1D649d3A1A0789099D23ee6d6f46D37900e) | [`0xe18f…604c`](https://basescan.org/tx/0xe18f689b7b9a0c04461fdf54d05b646d113d93a400694029253751891954604c) (69149124) |
| AchInfinityBinAdapterBase | 19 | [`0x117AE8BaC2a6dDed48EA32A58E80e3C0d7080d6d`](https://basescan.org/address/0x117AE8BaC2a6dDed48EA32A58E80e3C0d7080d6d) | [`0x20a7…7e1c`](https://basescan.org/tx/0x20a7e9e1dca7b9b99d9bbdda8c31746dc2661f5dc58d3bcc1fae99b836fa7e1c) (69149135) |
| AchERC4626AdapterBase (12 allowlisted vaults) | 20 | [`0xb045Ed6aB587C4Ab9b2B66D31E9Ea15b5eAf81Ac`](https://basescan.org/address/0xb045Ed6aB587C4Ab9b2B66D31E9Ea15b5eAf81Ac) | [`0x1f5b…9e8a`](https://basescan.org/tx/0x1f5b5ffbf62231293fa8b7f85bc051792157c7abfb2b54344f85bbe3a42e9e8a) (69149140) |
| AchMetricAdapterBase (Metric Prop-AMM) | 21 | [`0x097d6546db9fba2F908A88eE30FC870eb55fde90`](https://basescan.org/address/0x097d6546db9fba2F908A88eE30FC870eb55fde90) | [`0xfe5f…f501`](https://basescan.org/tx/0xfe5f2e5abfed45cda430c9d5390eaf000c7048a03a598283a55fe870f580f501) (69149144) |
| AchOracleAmmAdapterBase (ElfoMofi, LiquidFi, Spire) | 22 | [`0x1Ac5d4F69477f77d03c371cBac38f9A7a8360f62`](https://basescan.org/address/0x1Ac5d4F69477f77d03c371cBac38f9A7a8360f62) | [`0xce0a…c322`](https://basescan.org/tx/0xce0af0697482bc8d47cdeb280a31637c1f809ffc17c5b644942b20532bd5c322) (69149153) |
| AchIziSwapAdapterBase (iZiSwap) | 23 | [`0x0Aa92613a8f22EC15965d99E80a769333C930c35`](https://basescan.org/address/0x0Aa92613a8f22EC15965d99E80a769333C930c35) | [`0x95b4…9bb9`](https://basescan.org/tx/0x95b4644d3a05f4700b10e490bb52ccbcfae4b318ebe568836821303a27c49bb9) (69149157) |
| AchEulerSwapV2AdapterBase (EulerSwap V2) | 24 | [`0x12876c1dcfb0e6f7BF5b531fF93C8f16BbEfc4bE`](https://basescan.org/address/0x12876c1dcfb0e6f7BF5b531fF93C8f16BbEfc4bE) | [`0xddc5…188e`](https://basescan.org/tx/0xddc5911529015e9efb6895ec6f2e49a87805d881d48e95301469474eb232188e) (69149169) |
| AchLiquidityBookAdapterBase (3 LB factories) | 25 | [`0x80761dF8D165c9706C09297A33C2857D13e86501`](https://basescan.org/address/0x80761dF8D165c9706C09297A33C2857D13e86501) | [`0x3824…67cb`](https://basescan.org/tx/0x382440b72dcbede1ff75baec88d9af1958837dfdf240e4a982c0903372ab67cb) (69149172) |
| AchMantaPropAdapterBase (MantaAMMV2, Syntropia) | 26 | [`0xE31b0E4B5b633FB8694ec58de4ff18a451F8136A`](https://basescan.org/address/0xE31b0E4B5b633FB8694ec58de4ff18a451F8136A) | [`0xc3b4…0519`](https://basescan.org/tx/0xc3b48f97124d46a1b6f9b92f7765eb1296b3e55ef67e1145ef5681903b200519) (69149176) |

| Setting | Value |
| --- | --- |
| Protocol fee | 0 bps (0%) on Base swaps, read live from `feeConfig()` |
| Fee recipient | AchSwap treasury Safe [`0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`](https://basescan.org/address/0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0) |
| Fee configuration version | 1 |
| Owner (`Ownable2Step`) | AchSwap treasury Safe [`0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`](https://basescan.org/address/0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0) |
| Operator (EOA, restricted) | [`0x5820cdcEE868F395eB26fA9b00123f4b7530DC11`](https://basescan.org/address/0x5820cdcEE868F395eB26fA9b00123f4b7530DC11) |
| Activation | [`0xf4d8…563e`](https://basescan.org/tx/0xf4d835bed2c71edd288ae144e679119c652883e95dfc4a7bbf5413ca56c3563e) (block 69149315). All 23 adapters (`2, 3, 4, 6, 8–26`) active; one-shot bootstrap permanently sealed (`initialized = true`, `paused = false`). |
| Route formats | `v3` linear (`FLAG_SINGLE_PULL`) and `v4` topological DAG |
| Compiler | solc 0.8.24, via-IR, optimizer 200 runs, EVM cancun |

### Configured Base sources (88 verified entries across 23 adapters)

The unified 23-adapter release covers 88 verified Base DEX factories and singletons: 18 V2 factories (Adapter `2`), 21 V3 & Slipstream factories (Adapter `3`), Uniswap V4 with swap-hooks (Adapter `4`), Virtuals Bonding `V1`/`V2`/`V4` (Adapter `6`), PancakeSwap Infinity CL V2 (Adapter `8`), 7 Solidly V2 factories incl. Mode 4 (Adapter `9`), 9 Algebra Integral/V1.9 factories (Adapter `10`), Curve's 5 Base factories (Adapter `11`), Fluid DEX T1 (Adapter `12`), WOOFi V2.2 (Adapter `13`), DODO V2 `DPP`/`DVM`/`DSP` (Adapter `14`), Maverick V2 (Adapter `15`), Sky/Spark PSM3 (Adapter `16`), Balancer V2 + Gyro ECLP (Adapter `17`), Balancer V3 + Frontier Finance (Adapter `18`), PancakeSwap Infinity Bin (Adapter `19`), 12 Safe-allowlisted ERC-4626 vaults incl. 5 Aave V3 Static aTokens (Adapter `20`), Metric Prop-AMM (Adapter `21`), Oracle AMMs `ElfoMofi`/`LiquidFi`/`Spire` (Adapter `22`), iZiSwap (Adapter `23`), EulerSwap V2 (Adapter `24`), 3 Liquidity Book factories (`SectorOne`, `E3`, `Umbrae`, Adapter `25`), and `MantaAMMV2` + `Syntropia` Prop-AMMs (Adapter `26`). Expand the adapter tables below (and inspect each verified adapter contract on [BaseScan](https://basescan.org)) for the checksummed factory and singleton addresses.

<details>
<summary>Adapter 2 — V2 constant-product pairs (all 18 factories)</summary>

| Source | Factory | Fee |
| --- | --- | --- |
| Uniswap V2 | [`0x8909Dc15e40173Ff4699343b6eB8132c65e18eC6`](https://basescan.org/address/0x8909Dc15e40173Ff4699343b6eB8132c65e18eC6) | 0.30% (`997/1000`) |
| AlienBase V2 | [`0x3E84D913803b02A4a7f027165E8cA42C14C0FdE7`](https://basescan.org/address/0x3E84D913803b02A4a7f027165E8cA42C14C0FdE7) | 0.16% (`9984/10000`) |
| BaseSwap V2 | [`0xFDa619b6d20975be80A10332cD39b9a4b0FAa8BB`](https://basescan.org/address/0xFDa619b6d20975be80A10332cD39b9a4b0FAa8BB) | 0.25% (`9975/10000`) |
| SushiSwap V2 | [`0x71524B4f93c58fcbF659783284E38825f0622859`](https://basescan.org/address/0x71524B4f93c58fcbF659783284E38825f0622859) | 0.30% (`997/1000`) |
| SwapBased V2 | [`0x04C9f118d21e8B767D2e50C946f0cC9F6C367300`](https://basescan.org/address/0x04C9f118d21e8B767D2e50C946f0cC9F6C367300) | 0.30% (`997/1000`) |
| PancakeSwap V2 | [`0x02a84c1b3BBD7401a5f7fa98a384EBC70bB5749E`](https://basescan.org/address/0x02a84c1b3BBD7401a5f7fa98a384EBC70bB5749E) | 0.25% (`9975/10000`) |
| DackieSwap V2 | [`0x591f122D1df761E616c13d265006fcbf4c6d6551`](https://basescan.org/address/0x591f122D1df761E616c13d265006fcbf4c6d6551) | 0.25% (`9975/10000`) |
| SharkSwap V2 | [`0x57592D44eb60011500961EF177BFf8D8691D5a8B`](https://basescan.org/address/0x57592D44eb60011500961EF177BFf8D8691D5a8B) | 0.30% (`997/1000`) |
| Omni V2 | [`0x7d9D51267f7e9e6b46a48E0A75c0086F46777087`](https://basescan.org/address/0x7d9D51267f7e9e6b46a48E0A75c0086F46777087) | 0.25% (`9975/10000`) |
| Rubicon V2 | [`0xA5cA8Ba2e3017E9aF3Bd9EDa69e9E8C263Abf6cD`](https://basescan.org/address/0xA5cA8Ba2e3017E9aF3Bd9EDa69e9E8C263Abf6cD) | 0.30% (`997/1000`) |
| QuickSwap V2 | [`0xEC6540261aaaE13F236A032d454dc9287E52e56A`](https://basescan.org/address/0xEC6540261aaaE13F236A032d454dc9287E52e56A) | 0.30% (`997/1000`) |
| Xchange (X7 Finance) | [`0x8B76C05676D205563ffC1cbd11c0A6e3d83929c5`](https://basescan.org/address/0x8B76C05676D205563ffC1cbd11c0A6e3d83929c5) | 0.20% (`998/1000`) |
| AlienBase Area 51 | [`0x2d5dd5fa7B8a1BFBDbB0916B42280208Ee6DE51e`](https://basescan.org/address/0x2d5dd5fa7B8a1BFBDbB0916B42280208Ee6DE51e) | 1.00% (`9900/10000`) |
| Synthswap V2 | [`0x4bd16d59A5E1E0DB903F724aa9d721a31d7D720D`](https://basescan.org/address/0x4bd16d59A5E1E0DB903F724aa9d721a31d7D720D) | 0.25% (`9975/10000`) |
| SoSwap V2 | [`0x539db2B4FE8016DB2594d7CfbeAb4d2B730b723E`](https://basescan.org/address/0x539db2B4FE8016DB2594d7CfbeAb4d2B730b723E) | 0.30% (`997/1000`) |
| SquadSwap V2 | [`0xba34aA640b8Be02A439221BCbea1f48c1035EEF9`](https://basescan.org/address/0xba34aA640b8Be02A439221BCbea1f48c1035EEF9) | 0.20% (`998/1000`) |
| 9mm Pro V2 | [`0x4c1b8D4ae77A37b94e195CAB316391d3C687ebd1`](https://basescan.org/address/0x4c1b8D4ae77A37b94e195CAB316391d3C687ebd1) | 0.25% (`9975/10000`) |
| Elk Finance V2 | [`0xfbb4E52FEcc90924c79F980eb24a9794ae4aFFA4`](https://basescan.org/address/0xfbb4E52FEcc90924c79F980eb24a9794ae4aFFA4) | 0.30% (`997/1000`) |

</details>

<details>
<summary>Adapter 3 — V3 and Slipstream concentrated liquidity (all 21 factories)</summary>

| Source | Factory | Pool key | Callback |
| --- | --- | --- | --- |
| Aerodrome Slipstream (New) | [`0x9CB220581b91b0C83223012FE69688b92aD07a76`](https://basescan.org/address/0x9CB220581b91b0C83223012FE69688b92aD07a76) | tick spacing | `uniswapV3SwapCallback` |
| Aerodrome Slipstream V1 | [`0x5e7BB104d84c7CB9B682AaC2F3d509f5F406809A`](https://basescan.org/address/0x5e7BB104d84c7CB9B682AaC2F3d509f5F406809A) | tick spacing | `uniswapV3SwapCallback` |
| Aerodrome Slipstream V2 | [`0xaDe65c38CD4849aDBA595a4323a8C7DdfE89716a`](https://basescan.org/address/0xaDe65c38CD4849aDBA595a4323a8C7DdfE89716a) | tick spacing | `uniswapV3SwapCallback` |
| Aerodrome Slipstream V3 | [`0xf8f2eB4940CFE7d13603DDDD87f123820Fc061Ef`](https://basescan.org/address/0xf8f2eB4940CFE7d13603DDDD87f123820Fc061Ef) | tick spacing | `uniswapV3SwapCallback` |
| Uniswap V3 | [`0x33128a8fC17869897dcE68Ed026d694621f6FDfD`](https://basescan.org/address/0x33128a8fC17869897dcE68Ed026d694621f6FDfD) | fee | `uniswapV3SwapCallback` |
| PancakeSwap V3 | [`0x0BFbCF9fa4f9C56B0F40a671Ad40E0805A091865`](https://basescan.org/address/0x0BFbCF9fa4f9C56B0F40a671Ad40E0805A091865) | fee | `pancakeV3SwapCallback` |
| SushiSwap V3 | [`0xc35DADB65012eC5796536bD9864eD8773aBc74C4`](https://basescan.org/address/0xc35DADB65012eC5796536bD9864eD8773aBc74C4) | fee | `uniswapV3SwapCallback` |
| AlienBase CL | [`0x0Fd83557b2be93617c9C1C1B6fd549401C74558C`](https://basescan.org/address/0x0Fd83557b2be93617c9C1C1B6fd549401C74558C) | fee | `uniswapV3SwapCallback` |
| BaseSwap V3 | [`0x38015D05f4fEC8AFe15D7cc0386a126574e8077B`](https://basescan.org/address/0x38015D05f4fEC8AFe15D7cc0386a126574e8077B) | fee | `uniswapV3SwapCallback` |
| DackieSwap V3 | [`0x3D237AC6D2f425D2E890Cc99198818cc1FA48870`](https://basescan.org/address/0x3D237AC6D2f425D2E890Cc99198818cc1FA48870) | fee | `pancakeV3SwapCallback` |
| Thick V3 | [`0xE6dA85feb3B4E0d6AEd95c41a125fba859bB9d24`](https://basescan.org/address/0xE6dA85feb3B4E0d6AEd95c41a125fba859bB9d24) | fee | `uniswapV3SwapCallback` |
| Solidly V3 | [`0x70Fe4a44EA505cFa3A57b95cF2862D4fd5F0f687`](https://basescan.org/address/0x70Fe4a44EA505cFa3A57b95cF2862D4fd5F0f687) | tick spacing | `solidlyV3SwapCallback` |
| SwapBased V3 | [`0xb5620F90e803C7F957A9EF351B8DB3C746021BEa`](https://basescan.org/address/0xb5620F90e803C7F957A9EF351B8DB3C746021BEa) | fee | `pancakeV3SwapCallback` |
| Rubicon V3 | [`0xB5E5A9e628FEF819150A6E5127aB481cee5d6Ca9`](https://basescan.org/address/0xB5E5A9e628FEF819150A6E5127aB481cee5d6Ca9) | fee | `uniswapV3SwapCallback` |
| Topaz CL | [`0xaa5865dC3A60b25D305226d66fd573021f0D8fFB`](https://basescan.org/address/0xaa5865dC3A60b25D305226d66fd573021f0D8fFB) | tick spacing | `uniswapV3SwapCallback` |
| 9mm Pro V3 | [`0x7b72C4002EA7c276dd717B96b20f4956c5C904E7`](https://basescan.org/address/0x7b72C4002EA7c276dd717B96b20f4956c5C904E7) | fee | `nineMMV3SwapCallback` |
| WindSwap V3 | [`0x8888A3D87EF6aBC5F50572661E4729A45b255cF6`](https://basescan.org/address/0x8888A3D87EF6aBC5F50572661E4729A45b255cF6) | tick spacing | `uniswapV3SwapCallback` |
| VectaSwap V3 | [`0xe84FA17C2Ea423E0dea3C986EE3E1560D684bb2d`](https://basescan.org/address/0xe84FA17C2Ea423E0dea3C986EE3E1560D684bb2d) | fee | `uniswapV3SwapCallback` |
| Omni V3 | [`0xd6Ab0566e7E60B67c50AC73ddFf4e3DdcB829EC2`](https://basescan.org/address/0xd6Ab0566e7E60B67c50AC73ddFf4e3DdcB829EC2) | fee | `omniV3SwapCallback` |
| DerpDEX V3 | [`0xedDef4273518b137CDbcB3a7FA1C6a688303dFe2`](https://basescan.org/address/0xedDef4273518b137CDbcB3a7FA1C6a688303dFe2) | fee | `uniswapV3SwapCallback` |
| BaseX V3 | [`0xdC323d16C451819890805737997F4Ede96b95e3e`](https://basescan.org/address/0xdC323d16C451819890805737997F4Ede96b95e3e) | fee | `uniswapV3SwapCallback` |

</details>

- **Adapter 4 (Uniswap V4):** PoolManager [`0x498581fF718922c3f8e6A244956aF099B2652b2b`](https://basescan.org/address/0x498581fF718922c3f8e6A244956aF099B2652b2b).
- **Adapter 8 (PancakeSwap Infinity CL):** Vault [`0x238a358808379702088667322f80aC48bAd5e6c4`](https://basescan.org/address/0x238a358808379702088667322f80aC48bAd5e6c4), CLPoolManager [`0xa0FfB9c1CE1Fe56963B0321B32E7A0302114058b`](https://basescan.org/address/0xa0FfB9c1CE1Fe56963B0321B32E7A0302114058b).
- **Adapter 9 (Solidly V2 volatile & stable):** Aerodrome V2 [`0x420DD381b31aEf6683db6B902084cB0FFECe40Da`](https://basescan.org/address/0x420DD381b31aEf6683db6B902084cB0FFECe40Da), Aero Basic Volatile [`0x8E6a9FCd1d638CC760Ffba397605Fe3355dE76D2`](https://basescan.org/address/0x8E6a9FCd1d638CC760Ffba397605Fe3355dE76D2), Aero Basic Stable [`0x78589E876edcEbdce72ee3436ab3c9AD3a7cEF2D`](https://basescan.org/address/0x78589E876edcEbdce72ee3436ab3c9AD3a7cEF2D).
- **Adapter 10 (Algebra Integral):** QuickSwap V4 [`0xC5396866754799B9720125B104AE01d935Ab9C7b`](https://basescan.org/address/0xC5396866754799B9720125B104AE01d935Ab9C7b), Hydrex Integral [`0x36077D39cdC65E1e3FB65810430E5b2c4D5fA29E`](https://basescan.org/address/0x36077D39cdC65E1e3FB65810430E5b2c4D5fA29E), Treble V4 [`0xAC900f12fB25d514e3ccFE8572B153A9991cA4e7`](https://basescan.org/address/0xAC900f12fB25d514e3ccFE8572B153A9991cA4e7).

For external Base aggregator routes, AchSwap also quotes KyberSwap ([`0x6131…37b5`](https://basescan.org/address/0x6131B5fae19EA4f9D964eAc0408E4408b66337b5) / V3 [`0x6868…32D7`](https://basescan.org/address/0x6868D319c8c9A78F7d39DC3602C5c917315132D7)) and LI.FI ([`0x1231…4EaE`](https://basescan.org/address/0x1231DEB6f5749EF6cE6943a275A1D3E7486F4EaE)) at 0% AchSwap fee.
