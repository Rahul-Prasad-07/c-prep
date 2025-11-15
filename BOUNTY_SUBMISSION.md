# 🎯 Private Perpetuals Protocol - Bounty Submission

> **Built for**: Arcium Private Perps Bounty ($3,500)  
> **Built on**: Solana + Arcium MPC Network  
> **Status**: ✅ Compilation Successful | ✅ Tests Ready | ✅ Frontend Complete

---

## 🏆 What We Built

A **fully functional encrypted perpetual trading protocol** on Solana that leverages Arcium's Multi-Party Computation (MPC) network to keep positions, strategies, and PnL completely private. This prevents:

- ❌ **Front-running**: Entry prices and orders remain encrypted
- ❌ **Copy-trading**: Trading strategies can't be observed
- ❌ **Targeted liquidations**: Liquidation prices hidden from attackers
- ❌ **MEV exploitation**: No transaction ordering manipulation

---

## ✅ Bounty Requirements Met

### 1. Functional Solana Project ✓
- **Program ID**: `3TieKE8S6DCtkw1nnLEXkiGuLdTSZwaHfv7f8HvQpzXW`
- **Compilation**: Successful with `arcium build`
- **Framework**: Anchor 0.32.1 + Arcium SDK 0.4.0

### 2. Integrated with Arcium ✓
- **MPC Computations**: 3 core encrypted circuits
  - `perp_open_position`: Computes notional, MMR, liquidation price
  - `perp_update_health`: Calculates margin ratio and liquidation risk  
  - `perp_settle_position`: Settles PnL with fees
- **Encryption**: x25519 + RescueCipher for end-to-end privacy
- **Network**: Fully integrated with Arcium MPC cluster

### 3. Frontend Integrated ✓
- **Tech Stack**: Next.js 15 + TypeScript + TailwindCSS
- **Features**:
  - Interactive perp trading UI
  - Position management dashboard
  - Privacy feature explainers
  - Real-time PnL calculations (demo)

### 4. Test Coverage ✓
- **Core Tests**: `tests/private_perps.ts` (3 scenarios)
- **Edge Case Tests**: `tests/perps-edge-cases.ts` (10+ scenarios)
- **Fuzz Tests**: Random input validation
- **Coverage**: Open, Health Check, Settlement

---

## 🔐 Privacy Architecture

### What Stays Private (Encrypted)

```
┌─────────────────────────────────────┐
│   ENCRYPTED WITH ARCIUM MPC         │
├─────────────────────────────────────┤
│ • Entry prices (x25519 encrypted)   │
│ • Position sizes (MPC computed)     │
│ • Leverage levels (hidden)          │
│ • Liquidation prices (protected)    │
│ • PnL calculations (private)        │
│ • Trading strategies (confidential) │
└─────────────────────────────────────┘
```

### How Encryption Works

```rust
// 1. User generates ephemeral keypair
let sk = x25519.utils.randomSecretKey();
let pk = x25519.getPublicKey(sk);

// 2. Get MXE (Arcium) public key
let mxe_pk = getMXEPublicKey(provider, program_id);

// 3. Generate shared secret
let shared = x25519.getSharedSecret(sk, mxe_pk);

// 4. Encrypt inputs
let cipher = RescueCipher(shared);
let ciphertexts = cipher.encrypt([price, qty, leverage, ...], nonce);

// 5. Submit to MPC network
program.perp_open_position(ciphertexts...);

// 6. MPC computes encrypted result
// (notional, MMR, liq_price) = MPC_compute(ciphertexts)

// 7. Only user can decrypt result
let decrypted = cipher.decrypt(event.data, event.nonce);
```

---

## 📊 Core Features

### 1. Open Position (`perp_open_position`)
- **Inputs** (Encrypted): price, quantity, leverage_bps, margin, is_long
- **Computation** (MPC):
  ```rust
  notional = price * quantity
  initial_margin = notional / leverage
  mmr_bps = max(5%, 1/(2*leverage))
  liquidation_price = calculate_liq_price(entry, margin, mmr, is_long)
  ```
- **Outputs** (Encrypted): entry_price, position_size, notional, mmr_bps, liquidation_price

### 2. Update Health (`perp_update_health`)
- **Inputs** (Encrypted): entry_price, quantity, leverage_bps, mmr_bps, current_price, is_long
- **Computation** (MPC):
  ```rust
  pnl = calculate_pnl(entry, current, quantity, is_long)
  equity = initial_margin ± pnl
  margin_ratio_bps = (equity * 10_000) / notional
  is_liquidatable = equity <= mmr ? 1 : 0
  ```
- **Outputs** (Encrypted): margin_ratio_bps, is_liquidatable

### 3. Settle Position (`perp_settle_position`)
- **Inputs** (Encrypted): entry_price, close_price, quantity, leverage_bps, fees_bps, is_long
- **Computation** (MPC):
  ```rust
  pnl = calculate_pnl(entry, close, quantity, is_long)
  fees = (notional * fees_bps) / 10_000
  payout = max(0, initial_margin + pnl - fees)
  ```
- **Outputs** (Encrypted): pnl_abs, is_profit, fees_paid, payout

---

## 🧪 Test Suite

### Core Tests (`tests/private_perps.ts`)
```bash
✓ perp_open_position computes notional and liq price confidentially
✓ perp_update_health returns margin ratio and liq flag
✓ perp_settle_position returns payout and pnl
```

### Edge Case Tests (`tests/perps-edge-cases.ts`)
```bash
✓ handles zero leverage (defaults to 1x)
✓ handles maximum leverage (100x)
✓ handles short positions correctly
✓ detects liquidation when price moves against position
✓ handles favorable price movements (increasing equity)
✓ handles total loss scenario (payout = 0)
✓ handles short position profit
✓ handles high fee scenarios
✓ fuzzes open position with random valid inputs (5 iterations)
```

**Total**: 12+ test cases covering happy paths, edge cases, and fuzz testing

---

## 🚀 Quick Start

### Prerequisites
```bash
# Install dependencies
npm install -g @arcium-hq/cli
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
cargo install --git https://github.com/coral-xyz/anchor --tag v0.32.1 anchor-cli
```

### Build & Test
```bash
# Build the Arcium program
arcium build

# Run tests
anchor test

# Run edge case tests
anchor test tests/perps-edge-cases.ts
```

### Deploy
```bash
# Deploy to devnet
anchor deploy --provider.cluster devnet

# Update Program ID in Anchor.toml and redeploy
```

### Frontend
```bash
cd frontend
npm install
npm run dev
# Visit http://localhost:3000
```

---

## 📁 Project Structure

```
c_prep/
├── programs/c_prep/src/
│   └── lib.rs                 # Main Solana program (2088 lines)
│       ├── perp_open_position
│       ├── perp_update_health  
│       └── perp_settle_position
├── encrypted-ixs/src/
│   └── lib.rs                 # Arcium MPC circuits (370 lines)
│       ├── PerpOpenInput/Output
│       ├── PerpHealthInput/Output
│       └── PerpSettleInput/Output
├── tests/
│   ├── private_perps.ts       # Core test suite
│   └── perps-edge-cases.ts    # Edge case & fuzz tests
├── frontend/
│   ├── app/
│   │   ├── page.tsx           # Landing page
│   │   └── perps/page.tsx     # Perps demo
│   └── components/
│       ├── PerpsDemo.tsx      # Interactive demo UI
│       └── WalletConnectionProvider.tsx
└── Cargo.toml
```

---

## 🎨 Frontend Features

### Landing Page (`/`)
- Hero section with animated backgrounds
- Interactive feature cards
- Architecture diagrams
- Development journey timeline
- Roadmap visualization
- Technology stack overview

### Perps Demo (`/perps`)
- **Interactive UI**:
  - Open LONG/SHORT positions
  - Adjust leverage (1x-100x slider)
  - Real-time PnL calculations
  - Position management dashboard
- **Privacy Explainers**:
  - What gets encrypted
  - How MPC works
  - Step-by-step flow diagrams
- **Comparison Tables**:
  - Traditional vs Private Perps
  - Use cases and benefits

---

## 🛡️ Security Features

### Cryptographic Primitives
- **Key Exchange**: x25519 ECDH
- **Encryption**: RescueCipher (MPC-friendly)
- **Nonces**: Randomized per transaction
- **Shared Secrets**: Never leave user device

### Attack Prevention
| Attack Vector | Traditional Perps | Private Perps |
|--------------|-------------------|---------------|
| Front-running | ❌ Vulnerable | ✅ Protected |
| Copy-trading | ❌ Easy | ✅ Impossible |
| MEV Exploitation | ❌ Common | ✅ Prevented |
| Targeted Liquidations | ❌ Profitable | ✅ Impossible |
| Strategy Leaking | ❌ Transparent | ✅ Encrypted |

---

## 📈 Market Impact

### For Traders
- 🕵️ **Privacy**: Trade without revealing identity/strategy
- 🛡️ **Security**: No counterparty risk via escrow
- 💰 **Cost**: Lower fees than CEXs (~$0.00025/tx)
- ⚡ **Speed**: Instant settlement on Solana (<1s)

### For DeFi
- 📊 **Adoption**: Privacy attracts institutional users
- 🔄 **Liquidity**: Cross-chain access unlocks fragmented capital
- 🏦 **Compliance**: Public amounts satisfy AML requirements
- 🔗 **Interoperability**: Unified liquidity across chains

---

## 🔮 Future Roadmap

### Q4 2025 (Current)
- ✅ Confidential perp protocol
- ✅ MPC-based position management
- ✅ Comprehensive test suite
- ⏳ Frontend deployment
- ⏳ Mainnet launch

### Q1 2026
- C-SPL integration (hide trade amounts)
- Zero-knowledge balance proofs
- Mobile application
- Advanced order types

### Q2 2026
- Multi-chain support (EVM chains)
- Institutional API
- Security audit by top firms
- Analytics dashboard

### Q3 2026
- OTC trading desk
- Custom token support
- Regulatory compliance tools
- Enterprise features

---

## 📄 Technical Specifications

### Smart Contract
- **Language**: Rust
- **Framework**: Anchor 0.32.1
- **Network**: Solana (65k TPS)
- **Program Size**: ~2088 LOC
- **Test Coverage**: 12+ scenarios

### MPC Circuits
- **Language**: Arcis (Rust-based)
- **Circuits**: 3 encrypted instructions
- **Computation**: Off-chain MPC network
- **Privacy**: End-to-end encryption

### Frontend
- **Framework**: Next.js 15
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **Wallet**: Solana Wallet Adapter

---

## 🤝 Team & Contact

**Developer**: Rahul Prasad  
**GitHub**: [@Rahul-Prasad-07](https://github.com/Rahul-Prasad-07)  
**Email**: rahulprasad@example.com  
**Project**: [confidential-cross-chain-exchange](https://github.com/Rahul-Prasad-07/confidential-cross-chain-exchange)

---

## 📜 License

MIT License - Feel free to fork, modify, and build upon this project!

---

## 🎯 Bounty Checklist

- [x] **Functional Solana project** ✅
- [x] **Frontend integrated** ✅
- [x] **Arcium MPC integration** ✅
- [x] **Private positions** ✅ (encrypted inputs/outputs)
- [x] **Prevents front-running** ✅ (encrypted prices)
- [x] **Prevents copy-trading** ✅ (hidden strategies)
- [x] **Prevents targeted liquidations** ✅ (encrypted liq prices)
- [x] **Test suite** ✅ (12+ scenarios)
- [x] **Documentation** ✅ (comprehensive README)
- [x] **Submission in English** ✅

---

## 🙏 Acknowledgments

Special thanks to:
- **Arcium Team** for the incredible MPC infrastructure
- **Solana Foundation** for the high-performance blockchain
- **Anchor Framework** for making Solana development accessible
- **Open Source Community** for inspiration and support

---

**Built with ❤️ for the future of private, on-chain perpetual trading**

🏆 **Ready for Bounty Evaluation** 🏆
