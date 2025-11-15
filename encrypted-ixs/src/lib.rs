use arcis_imports::*;

#[encrypted]
mod circuits {
    use arcis_imports::*;

    pub struct InputValues {
        v1: u8,
        v2: u8,
    }

    #[instruction]
    pub fn add_together(input_ctxt: Enc<Shared, InputValues>) -> Enc<Shared, u16> {
        let input = input_ctxt.to_arcis();
        let sum = input.v1 as u16 + input.v2 as u16;
        input_ctxt.owner.from_arcis(sum)
    }

    // === New encrypted instructions ===
    pub struct RelayOfferInput {
        external_seller_identity_hash: u64,
    }

    pub struct RelayOfferOutput {
        ack: u64,
    }

    #[instruction]
    pub fn relay_offer_clone(
        input_ctxt: Enc<Shared, RelayOfferInput>,
    ) -> Enc<Shared, RelayOfferOutput> {
        let input = input_ctxt.to_arcis();
        let ack = input.external_seller_identity_hash;
        input_ctxt
            .owner
            .from_arcis(RelayOfferOutput { ack })
    }

    pub struct DepositInput {
        amount: u64,
    }

    pub struct DepositOutput {
        processed_amount: u64,
    }

    #[instruction]
    pub fn confidential_deposit_native(
        input_ctxt: Enc<Shared, DepositInput>,
    ) -> Enc<Shared, DepositOutput> {
        let input = input_ctxt.to_arcis();
        let processed_amount = input.amount;
        input_ctxt
            .owner
            .from_arcis(DepositOutput { processed_amount })
    }

    pub struct DepositSplInput {
        seller_identity_hash: u64,
    }

    pub struct DepositSplOutput {
        ack: u64,
    }

    #[instruction]
    pub fn interchain_origin_evm_deposit_seller_spl(
        input_ctxt: Enc<Shared, DepositSplInput>,
    ) -> Enc<Shared, DepositSplOutput> {
        let input = input_ctxt.to_arcis();
        let ack = input.seller_identity_hash;
        input_ctxt
            .owner
            .from_arcis(DepositSplOutput { ack })
    }

    pub struct DepositSellerNativeInput {
        seller_identity_hash: u64,
    }

    pub struct DepositSellerNativeOutput {
        ack: u64,
    }

    #[instruction]
    pub fn deposit_seller_native(
        input_ctxt: Enc<Shared, DepositSellerNativeInput>,
    ) -> Enc<Shared, DepositSellerNativeOutput> {
        let input = input_ctxt.to_arcis();
        let ack = input.seller_identity_hash;
        input_ctxt
            .owner
            .from_arcis(DepositSellerNativeOutput { ack })
    }

    pub struct DepositSellerSPLInput {
        seller_identity_hash: u64,
    }

    pub struct DepositSellerSPLOutput {
        ack: u64,
    }

    #[instruction]
    pub fn deposit_seller_spl(
        input_ctxt: Enc<Shared, DepositSellerSPLInput>,
    ) -> Enc<Shared, DepositSellerSPLOutput> {
        let input = input_ctxt.to_arcis();
        let ack = input.seller_identity_hash;
        input_ctxt
            .owner
            .from_arcis(DepositSellerSPLOutput { ack })
    }

    pub struct FinalizeInterchainInput {
        buyer_identity_hash: u64,
    }

    pub struct FinalizeInterchainOutput {
        ack: u64,
    }

    #[instruction]
    pub fn finalize_interchain_origin_evm_offer(
        input_ctxt: Enc<Shared, FinalizeInterchainInput>,
    ) -> Enc<Shared, FinalizeInterchainOutput> {
        let input = input_ctxt.to_arcis();
        let ack = input.buyer_identity_hash;
        input_ctxt
            .owner
            .from_arcis(FinalizeInterchainOutput { ack })
    }

    pub struct FinalizeIntrachainInput {
        buyer_identity_hash: u64,
    }

    pub struct FinalizeIntrachainOutput {
        ack: u64,
    }

    #[instruction]
    pub fn finalize_intrachain_offer(
        input_ctxt: Enc<Shared, FinalizeIntrachainInput>,
    ) -> Enc<Shared, FinalizeIntrachainOutput> {
        let input = input_ctxt.to_arcis();
        let ack = input.buyer_identity_hash;
        input_ctxt
            .owner
            .from_arcis(FinalizeIntrachainOutput { ack })
    }

    // ==========================
    // Perpetuals: Encrypted MPC
    // ==========================

    // Open position: compute notional, maintenance margin requirement (bps),
    // and liquidation price from encrypted inputs.
    // All numeric types are u64/u8 for transport simplicity.
    pub struct PerpOpenInput {
        // Entry oracle price (scaled, e.g. 1e6)
        price: u64,
        // Quantity in base units (e.g. contracts or token amount scaled)
        quantity: u64,
        // Leverage in basis points (e.g. 5000 = 5x)
        leverage_bps: u64,
        // Margin the trader posts (quote units)
        margin: u64,
        // 1 = long, 0 = short
        is_long: u8,
    }

    pub struct PerpOpenOutput {
        entry_price: u64,
        position_size: u64,
        notional: u64,
        // maintenance margin requirement in bps
        mmr_bps: u64,
        liquidation_price: u64,
    }

    #[instruction]
    pub fn perp_open_position(input_ctxt: Enc<Shared, PerpOpenInput>) -> Enc<Shared, PerpOpenOutput> {
        let input = input_ctxt.to_arcis();

        // Basic arithmetic (all integers with truncation)
        let price = input.price as u128;
        let qty = input.quantity as u128;
        let leverage_bps = if input.leverage_bps == 0 { 1 } else { input.leverage_bps } as u128; // avoid div-by-zero
        let margin = input.margin as u128;
        let is_long = input.is_long as u128;

    // Arcis DSL does not support intrinsic saturating_* methods; use plain arithmetic.
    // Overflow risk is minimal for test-scale values. If overflow occurs it will wrap; a future
    // enhancement could add manual clamping logic.
    let notional = price * qty;

        // If leverage provided, prefer it; otherwise infer L = notional / margin
        // leverage_bps represents x * 10000 (e.g., 5x = 50000 bps)
    let inferred_leverage_bps = if margin > 0 { (notional * 10_000) / margin } else { 10_000 };
    let inferred_floor = if inferred_leverage_bps > 10_000 { inferred_leverage_bps } else { 10_000 };
    let L_bps = if leverage_bps > 0 { leverage_bps } else { inferred_floor }; // min 1x

        // Maintenance requirement (bps). Simple heuristic: max(5%, 1/L * 0.5)
    let inv_L_bps = (10_000u128 * 10_000) / L_bps; // 1/L in bps (scaled by 10k)
        let mmr_bps_candidate = inv_L_bps / 2; // half of 1/L
    let mmr_bps = if mmr_bps_candidate > 500 { mmr_bps_candidate } else { 500 }; // at least 5%

        // initial_margin = notional / L
    let initial_margin = if L_bps > 0 { (notional * 10_000) / L_bps } else { 0 };
    let mmr = (notional * mmr_bps) / 10_000;

        // liquidation price
        // For long: p = entry + (mmr - initial_margin)/qty
        // For short: p = entry - (mmr - initial_margin)/qty
        let entry = price;
        let delta = if mmr > initial_margin { mmr - initial_margin } else { initial_margin - mmr } as u128;
        let signed = if mmr >= initial_margin { 1u128 } else { 0u128 };
        let per_unit = if qty > 0 { delta / qty } else { 0 };
        let entry_minus_per_unit = if entry >= per_unit { entry - per_unit } else { 0 };
        let liq_price = if is_long == 1u128 {
            if signed == 1u128 { entry + per_unit } else { entry_minus_per_unit }
        } else {
            if signed == 1u128 { entry_minus_per_unit } else { entry + per_unit }
        } as u64;

        let notional_capped = if notional > u64::MAX as u128 { u64::MAX as u128 } else { notional };

        input_ctxt.owner.from_arcis(PerpOpenOutput {
            entry_price: price as u64,
            position_size: qty as u64,
            notional: notional_capped as u64,
            mmr_bps: mmr_bps as u64,
            liquidation_price: liq_price,
        })
    }

    // Update health given current price; outputs margin ratio in bps and a liquidatability flag
    pub struct PerpHealthInput {
        entry_price: u64,
        quantity: u64,
        leverage_bps: u64,
        mmr_bps: u64,
        current_price: u64,
        is_long: u8,
    }

    pub struct PerpHealthOutput {
        margin_ratio_bps: u64,
        is_liquidatable: u8,
    }

    #[instruction]
    pub fn perp_update_health(input_ctxt: Enc<Shared, PerpHealthInput>) -> Enc<Shared, PerpHealthOutput> {
        let input = input_ctxt.to_arcis();

        let entry = input.entry_price as u128;
        let qty = input.quantity as u128;
        let L_bps = if input.leverage_bps == 0 { 10_000 } else { input.leverage_bps } as u128;
        let mmr_bps = input.mmr_bps as u128;
        let price = input.current_price as u128;
        let is_long = input.is_long as u128;

    let notional = entry * qty;
    let initial_margin = (notional * 10_000) / L_bps;
        let pnl = if is_long == 1u128 {
            // (p - entry) * qty
            if price >= entry { (price - entry) * qty } else { (entry - price) * qty }
        } else {
            // (entry - p) * qty
            if entry >= price { (entry - price) * qty } else { (price - entry) * qty }
        };

        // For simplicity, treat pnl as absolute contribution; real sign handling folded into is_long arithmetic above
        // equity = initial_margin +/- pnl. For long, equity = initial_margin + (price-entry)*qty
        let equity = if (is_long == 1u128 && price >= entry) || (is_long == 0u128 && entry >= price) {
            initial_margin + pnl
        } else if initial_margin >= pnl {
            initial_margin - pnl
        } else {
            0
        };

    let mmr = (notional * mmr_bps) / 10_000;
        let is_liq = if equity <= mmr { 1u8 } else { 0u8 };
    let mr_bps = if notional > 0 { (equity * 10_000) / notional } else { 0 };

        input_ctxt.owner.from_arcis(PerpHealthOutput {
            margin_ratio_bps: mr_bps as u64,
            is_liquidatable: is_liq,
        })
    }

    // Settle position: compute realized PnL, fees, and payout (clamped to zero)
    pub struct PerpSettleInput {
        entry_price: u64,
        close_price: u64,
        quantity: u64,
        leverage_bps: u64,
        fees_bps: u64,
        is_long: u8,
    }

    pub struct PerpSettleOutput {
        pnl_abs: u64,
        is_profit: u8,
        fees_paid: u64,
        payout: u64,
    }

    #[instruction]
    pub fn perp_settle_position(input_ctxt: Enc<Shared, PerpSettleInput>) -> Enc<Shared, PerpSettleOutput> {
        let input = input_ctxt.to_arcis();

        let entry = input.entry_price as u128;
        let close = input.close_price as u128;
        let qty = input.quantity as u128;
        let L_bps = if input.leverage_bps == 0 { 10_000 } else { input.leverage_bps } as u128;
        let fees_bps = input.fees_bps as u128;
        let is_long = input.is_long as u128;

    let notional = entry * qty;
    let initial_margin = (notional * 10_000) / L_bps;

        // PnL signed
        let pnl_signed = if is_long == 1u128 {
            // (close - entry) * qty
            if close >= entry { ((close - entry) * qty) as i128 } else { -(((entry - close) * qty) as i128) }
        } else {
            // (entry - close) * qty
            if entry >= close { ((entry - close) * qty) as i128 } else { -(((close - entry) * qty) as i128) }
        };

        let is_profit = if pnl_signed >= 0 { 1u8 } else { 0u8 };
        let pnl_abs_u128 = if pnl_signed >= 0 { pnl_signed as u128 } else { (-pnl_signed) as u128 };

        // Fees on notional
    let fees = (notional * fees_bps) / 10_000;

        // payout = initial_margin + pnl - fees, clamped to >= 0
        let payout_signed: i128 = (initial_margin as i128) + pnl_signed - (fees as i128);
        let payout = if payout_signed <= 0 { 0u128 } else { payout_signed as u128 };

        let pnl_abs_capped = if pnl_abs_u128 > u64::MAX as u128 { u64::MAX as u128 } else { pnl_abs_u128 };
        let fees_capped = if fees > u64::MAX as u128 { u64::MAX as u128 } else { fees };
        let payout_capped = if payout > u64::MAX as u128 { u64::MAX as u128 } else { payout };

        input_ctxt.owner.from_arcis(PerpSettleOutput {
            pnl_abs: pnl_abs_capped as u64,
            is_profit,
            fees_paid: fees_capped as u64,
            payout: payout_capped as u64,
        })
    }
}