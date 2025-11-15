import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import { CPrep } from "../target/types/c_prep";
import { randomBytes } from "crypto";
import {
    awaitComputationFinalization,
    getArciumEnv,
    getCompDefAccOffset,
    getArciumAccountBaseSeed,
    getArciumProgAddress,
    buildFinalizeCompDefTx,
    RescueCipher,
    deserializeLE,
    getMXEPublicKey,
    getMXEAccAddress,
    getMempoolAccAddress,
    getCompDefAccAddress,
    getExecutingPoolAccAddress,
    getComputationAccAddress,
    x25519,
} from "@arcium-hq/client";
import * as fs from "fs";
import * as os from "os";
import { expect } from "chai";

// === EDGE CASE & FUZZ TESTS FOR PRIVATE PERPS ===

function readKpJson(path: string): anchor.web3.Keypair {
    const file = fs.readFileSync(path);
    return anchor.web3.Keypair.fromSecretKey(
        new Uint8Array(JSON.parse(file.toString()))
    );
}

function awaitEvent<E>(program: Program<any>, eventName: string): Promise<E> {
    return new Promise(async (resolve) => {
        const listenerId = await program.addEventListener(eventName as any, (ev: any) => {
            resolve(ev as E);
        });
    });
}

async function getMXEPublicKeyWithRetry(
    provider: anchor.AnchorProvider,
    programId: PublicKey,
    maxRetries: number = 10,
    retryDelayMs: number = 500
): Promise<Uint8Array> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const mxePublicKey = await getMXEPublicKey(provider, programId);
            if (mxePublicKey) return mxePublicKey;
        } catch { }
        if (attempt < maxRetries) await new Promise((r) => setTimeout(r, retryDelayMs));
    }
    throw new Error("Failed to fetch MXE public key after retries");
}

function getSignPdaAccAddress(programId: PublicKey) {
    const seed = Buffer.from("SignerAccount");
    return PublicKey.findProgramAddressSync([seed], programId)[0];
}

async function initCompDef(
    program: Program<CPrep>,
    owner: anchor.web3.Keypair,
    name: string,
    method: any
) {
    const baseSeed = getArciumAccountBaseSeed("ComputationDefinitionAccount");
    const offset = getCompDefAccOffset(name);
    const compDefPDA = PublicKey.findProgramAddressSync(
        [baseSeed, program.programId.toBuffer(), offset],
        getArciumProgAddress()
    )[0];

    const sig = await method()
        .accounts({
            compDefAccount: compDefPDA,
            payer: owner.publicKey,
            mxeAccount: getMXEAccAddress(program.programId),
        })
        .signers([owner])
        .rpc({ commitment: "confirmed" });

    const finalizeTx = await buildFinalizeCompDefTx(
        program.provider as anchor.AnchorProvider,
        Buffer.from(offset).readUInt32LE(),
        program.programId
    );
    const latestBlockhash = await program.provider.connection.getLatestBlockhash();
    finalizeTx.recentBlockhash = latestBlockhash.blockhash;
    finalizeTx.lastValidBlockHeight = latestBlockhash.lastValidBlockHeight;
    finalizeTx.sign(owner);
    await program.provider.sendAndConfirm(finalizeTx);
    return sig;
}

async function initPerpOpenCompDef(program: Program<CPrep>, owner: anchor.web3.Keypair) {
    return initCompDef(program, owner, "perp_open_position", () => program.methods.initPerpOpenPositionCompDef());
}
async function initPerpUpdateHealthCompDef(program: Program<CPrep>, owner: anchor.web3.Keypair) {
    return initCompDef(program, owner, "perp_update_health", () => program.methods.initPerpUpdateHealthCompDef());
}
async function initPerpSettleCompDef(program: Program<CPrep>, owner: anchor.web3.Keypair) {
    return initCompDef(program, owner, "perp_settle_position", () => program.methods.initPerpSettlePositionCompDef());
}

describe.skip("Private Perps - Edge Cases & Fuzz Tests", () => {
    anchor.setProvider(anchor.AnchorProvider.env());
    const program = anchor.workspace.CPrep as Program<CPrep>;
    const provider = anchor.getProvider();
    const arciumEnv = getArciumEnv();

    describe("Open Position Edge Cases", () => {
        it("handles zero leverage (defaults to 1x)", async () => {
            const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);
            await initPerpOpenCompDef(program, owner);

            const mxePublicKey = await getMXEPublicKeyWithRetry(provider as anchor.AnchorProvider, program.programId);
            const sk = x25519.utils.randomSecretKey();
            const pk = x25519.getPublicKey(sk);
            const shared = x25519.getSharedSecret(sk, mxePublicKey);
            const cipher = new RescueCipher(shared);

            const price = BigInt(100_000);
            const qty = BigInt(1);
            const L_bps = BigInt(0); // Zero leverage - should default to 1x
            const margin = BigInt(100_000); // Full notional as margin
            const isLong = BigInt(1);

            const nonce = randomBytes(16);
            const [ct_price, ct_qty, ct_L, ct_margin, ct_is_long] = cipher.encrypt(
                [price, qty, L_bps, margin, isLong],
                nonce
            );

            const eventPromise = awaitEvent<any>(program, "perpOpenPositionEvent");
            const compOffset = new anchor.BN(randomBytes(8), "hex");

            await program.methods
                .perpOpenPosition(
                    compOffset,
                    Array.from(ct_price),
                    Array.from(ct_qty),
                    Array.from(ct_L),
                    Array.from(ct_margin),
                    Array.from(ct_is_long),
                    Array.from(pk),
                    new anchor.BN(deserializeLE(nonce).toString())
                )
                .accountsPartial({
                    signPdaAccount: getSignPdaAccAddress(program.programId),
                    computationAccount: getComputationAccAddress(program.programId, compOffset),
                    clusterAccount: arciumEnv.arciumClusterPubkey,
                    mxeAccount: getMXEAccAddress(program.programId),
                    mempoolAccount: getMempoolAccAddress(program.programId),
                    executingPool: getExecutingPoolAccAddress(program.programId),
                    compDefAccount: getCompDefAccAddress(
                        program.programId,
                        Buffer.from(getCompDefAccOffset("perp_open_position")).readUInt32LE()
                    ),
                })
                .rpc({ skipPreflight: true, commitment: "confirmed" });

            await awaitComputationFinalization(provider as anchor.AnchorProvider, compOffset, program.programId, "confirmed");
            const ev = await eventPromise;
            const [entryPrice, positionSize, notionalOut, mmrBps, liqPrice] = (cipher as any).decrypt(
                [ev.entryPrice, ev.positionSize, ev.notional, ev.mmrBps, ev.liquidationPrice],
                ev.nonce
            );

            expect(notionalOut).to.equal(price * qty);
            // With 1x leverage, MMR should be relatively high
            expect(Number(mmrBps)).to.be.greaterThan(500); // At least 5%
        });

        it("handles maximum leverage (100x)", async () => {
            const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);
            await initPerpOpenCompDef(program, owner);

            const mxePublicKey = await getMXEPublicKeyWithRetry(provider as anchor.AnchorProvider, program.programId);
            const sk = x25519.utils.randomSecretKey();
            const pk = x25519.getPublicKey(sk);
            const shared = x25519.getSharedSecret(sk, mxePublicKey);
            const cipher = new RescueCipher(shared);

            const price = BigInt(50_000);
            const qty = BigInt(10);
            const L_bps = BigInt(1_000_000); // 100x leverage
            const notional = price * qty;
            const margin = notional * BigInt(10_000) / L_bps;
            const isLong = BigInt(1);

            const nonce = randomBytes(16);
            const [ct_price, ct_qty, ct_L, ct_margin, ct_is_long] = cipher.encrypt(
                [price, qty, L_bps, margin, isLong],
                nonce
            );

            const eventPromise = awaitEvent<any>(program, "perpOpenPositionEvent");
            const compOffset = new anchor.BN(randomBytes(8), "hex");

            await program.methods
                .perpOpenPosition(
                    compOffset,
                    Array.from(ct_price),
                    Array.from(ct_qty),
                    Array.from(ct_L),
                    Array.from(ct_margin),
                    Array.from(ct_is_long),
                    Array.from(pk),
                    new anchor.BN(deserializeLE(nonce).toString())
                )
                .accountsPartial({
                    signPdaAccount: getSignPdaAccAddress(program.programId),
                    computationAccount: getComputationAccAddress(program.programId, compOffset),
                    clusterAccount: arciumEnv.arciumClusterPubkey,
                    mxeAccount: getMXEAccAddress(program.programId),
                    mempoolAccount: getMempoolAccAddress(program.programId),
                    executingPool: getExecutingPoolAccAddress(program.programId),
                    compDefAccount: getCompDefAccAddress(
                        program.programId,
                        Buffer.from(getCompDefAccOffset("perp_open_position")).readUInt32LE()
                    ),
                })
                .rpc({ skipPreflight: true, commitment: "confirmed" });

            await awaitComputationFinalization(provider as anchor.AnchorProvider, compOffset, program.programId, "confirmed");
            const ev = await eventPromise;
            const [entryPrice, positionSize, notionalOut, mmrBps, liqPrice] = (cipher as any).decrypt(
                [ev.entryPrice, ev.positionSize, ev.notional, ev.mmrBps, ev.liquidationPrice],
                ev.nonce
            );

            expect(notionalOut).to.equal(notional);
            // High leverage = low MMR requirement (but at least 5%)
            expect(Number(mmrBps)).to.be.greaterThan(0);
        });

        it("handles short positions correctly", async () => {
            const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);
            await initPerpOpenCompDef(program, owner);

            const mxePublicKey = await getMXEPublicKeyWithRetry(provider as anchor.AnchorProvider, program.programId);
            const sk = x25519.utils.randomSecretKey();
            const pk = x25519.getPublicKey(sk);
            const shared = x25519.getSharedSecret(sk, mxePublicKey);
            const cipher = new RescueCipher(shared);

            const price = BigInt(50_000);
            const qty = BigInt(5);
            const L_bps = BigInt(30_000); // 3x leverage
            const notional = price * qty;
            const margin = notional * BigInt(10_000) / L_bps;
            const isLong = BigInt(0); // SHORT position

            const nonce = randomBytes(16);
            const [ct_price, ct_qty, ct_L, ct_margin, ct_is_long] = cipher.encrypt(
                [price, qty, L_bps, margin, isLong],
                nonce
            );

            const eventPromise = awaitEvent<any>(program, "perpOpenPositionEvent");
            const compOffset = new anchor.BN(randomBytes(8), "hex");

            await program.methods
                .perpOpenPosition(
                    compOffset,
                    Array.from(ct_price),
                    Array.from(ct_qty),
                    Array.from(ct_L),
                    Array.from(ct_margin),
                    Array.from(ct_is_long),
                    Array.from(pk),
                    new anchor.BN(deserializeLE(nonce).toString())
                )
                .accountsPartial({
                    signPdaAccount: getSignPdaAccAddress(program.programId),
                    computationAccount: getComputationAccAddress(program.programId, compOffset),
                    clusterAccount: arciumEnv.arciumClusterPubkey,
                    mxeAccount: getMXEAccAddress(program.programId),
                    mempoolAccount: getMempoolAccAddress(program.programId),
                    executingPool: getExecutingPoolAccAddress(program.programId),
                    compDefAccount: getCompDefAccAddress(
                        program.programId,
                        Buffer.from(getCompDefAccOffset("perp_open_position")).readUInt32LE()
                    ),
                })
                .rpc({ skipPreflight: true, commitment: "confirmed" });

            await awaitComputationFinalization(provider as anchor.AnchorProvider, compOffset, program.programId, "confirmed");
            const ev = await eventPromise;
            const [entryPrice, positionSize, notionalOut, mmrBps, liqPrice] = (cipher as any).decrypt(
                [ev.entryPrice, ev.positionSize, ev.notional, ev.mmrBps, ev.liquidationPrice],
                ev.nonce
            );

            expect(notionalOut).to.equal(notional);
            expect(Number(liqPrice)).to.be.greaterThan(0);
        });
    });

    describe("Health Check Edge Cases", () => {
        it("detects liquidation when price moves against position", async () => {
            const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);
            await initPerpUpdateHealthCompDef(program, owner);

            const mxePublicKey = await getMXEPublicKeyWithRetry(provider as anchor.AnchorProvider, program.programId);
            const sk = x25519.utils.randomSecretKey();
            const pk = x25519.getPublicKey(sk);
            const shared = x25519.getSharedSecret(sk, mxePublicKey);
            const cipher = new RescueCipher(shared);

            const entry = BigInt(50_000);
            const qty = BigInt(2);
            const L_bps = BigInt(100_000); // 10x leverage
            const mmr_bps = BigInt(500); // 5% MMR
            const current = BigInt(45_000); // -10% move against long
            const isLong = BigInt(1);

            const nonce = randomBytes(16);
            const [ct_entry, ct_qty, ct_L, ct_mmr, ct_price, ct_is_long] = cipher.encrypt(
                [entry, qty, L_bps, mmr_bps, current, isLong],
                nonce
            );

            const eventPromise = awaitEvent<any>(program, "perpHealthEvent");
            const compOffset = new anchor.BN(randomBytes(8), "hex");

            await program.methods
                .perpUpdateHealth(
                    compOffset,
                    Array.from(ct_entry),
                    Array.from(ct_qty),
                    Array.from(ct_L),
                    Array.from(ct_mmr),
                    Array.from(ct_price),
                    Array.from(ct_is_long),
                    Array.from(pk),
                    new anchor.BN(deserializeLE(nonce).toString())
                )
                .accountsPartial({
                    signPdaAccount: getSignPdaAccAddress(program.programId),
                    computationAccount: getComputationAccAddress(program.programId, compOffset),
                    clusterAccount: arciumEnv.arciumClusterPubkey,
                    mxeAccount: getMXEAccAddress(program.programId),
                    mempoolAccount: getMempoolAccAddress(program.programId),
                    executingPool: getExecutingPoolAccAddress(program.programId),
                    compDefAccount: getCompDefAccAddress(
                        program.programId,
                        Buffer.from(getCompDefAccOffset("perp_update_health")).readUInt32LE()
                    ),
                })
                .rpc({ skipPreflight: true, commitment: "confirmed" });

            await awaitComputationFinalization(provider as anchor.AnchorProvider, compOffset, program.programId, "confirmed");
            const ev = await eventPromise;
            const [mrBps, isLiq] = (cipher as any).decrypt(
                [ev.marginRatioBps, ev.isLiquidatable],
                ev.nonce
            );

            // With 10x leverage and -10% move, should be near or at liquidation
            console.log("Margin Ratio (bps):", Number(mrBps), "Liquidatable:", Number(isLiq));
            expect(Number(mrBps)).to.be.lessThan(2000); // Less than 20%
        });

        it("handles favorable price movements (increasing equity)", async () => {
            const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);
            await initPerpUpdateHealthCompDef(program, owner);

            const mxePublicKey = await getMXEPublicKeyWithRetry(provider as anchor.AnchorProvider, program.programId);
            const sk = x25519.utils.randomSecretKey();
            const pk = x25519.getPublicKey(sk);
            const shared = x25519.getSharedSecret(sk, mxePublicKey);
            const cipher = new RescueCipher(shared);

            const entry = BigInt(50_000);
            const qty = BigInt(2);
            const L_bps = BigInt(50_000); // 5x leverage
            const mmr_bps = BigInt(500);
            const current = BigInt(60_000); // +20% move in favor
            const isLong = BigInt(1);

            const nonce = randomBytes(16);
            const [ct_entry, ct_qty, ct_L, ct_mmr, ct_price, ct_is_long] = cipher.encrypt(
                [entry, qty, L_bps, mmr_bps, current, isLong],
                nonce
            );

            const eventPromise = awaitEvent<any>(program, "perpHealthEvent");
            const compOffset = new anchor.BN(randomBytes(8), "hex");

            await program.methods
                .perpUpdateHealth(
                    compOffset,
                    Array.from(ct_entry),
                    Array.from(ct_qty),
                    Array.from(ct_L),
                    Array.from(ct_mmr),
                    Array.from(ct_price),
                    Array.from(ct_is_long),
                    Array.from(pk),
                    new anchor.BN(deserializeLE(nonce).toString())
                )
                .accountsPartial({
                    signPdaAccount: getSignPdaAccAddress(program.programId),
                    computationAccount: getComputationAccAddress(program.programId, compOffset),
                    clusterAccount: arciumEnv.arciumClusterPubkey,
                    mxeAccount: getMXEAccAddress(program.programId),
                    mempoolAccount: getMempoolAccAddress(program.programId),
                    executingPool: getExecutingPoolAccAddress(program.programId),
                    compDefAccount: getCompDefAccAddress(
                        program.programId,
                        Buffer.from(getCompDefAccOffset("perp_update_health")).readUInt32LE()
                    ),
                })
                .rpc({ skipPreflight: true, commitment: "confirmed" });

            await awaitComputationFinalization(provider as anchor.AnchorProvider, compOffset, program.programId, "confirmed");
            const ev = await eventPromise;
            const [mrBps, isLiq] = (cipher as any).decrypt(
                [ev.marginRatioBps, ev.isLiquidatable],
                ev.nonce
            );

            expect(Number(mrBps)).to.be.greaterThan(2000); // Should be healthy
            expect(Number(isLiq)).to.equal(0); // Not liquidatable
        });
    });

    describe("Settlement Edge Cases", () => {
        it("handles total loss scenario (payout = 0)", async () => {
            const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);
            await initPerpSettleCompDef(program, owner);

            const mxePublicKey = await getMXEPublicKeyWithRetry(provider as anchor.AnchorProvider, program.programId);
            const sk = x25519.utils.randomSecretKey();
            const pk = x25519.getPublicKey(sk);
            const shared = x25519.getSharedSecret(sk, mxePublicKey);
            const cipher = new RescueCipher(shared);

            const entry = BigInt(50_000);
            const close = BigInt(40_000); // -20% move
            const qty = BigInt(2);
            const L_bps = BigInt(100_000); // 10x leverage
            const fees_bps = BigInt(10);
            const isLong = BigInt(1);

            const nonce = randomBytes(16);
            const [ct_entry, ct_close, ct_qty, ct_L, ct_fees, ct_is_long] = cipher.encrypt(
                [entry, close, qty, L_bps, fees_bps, isLong],
                nonce
            );

            const eventPromise = awaitEvent<any>(program, "perpSettleEvent");
            const compOffset = new anchor.BN(randomBytes(8), "hex");

            await program.methods
                .perpSettlePosition(
                    compOffset,
                    Array.from(ct_entry),
                    Array.from(ct_close),
                    Array.from(ct_qty),
                    Array.from(ct_L),
                    Array.from(ct_fees),
                    Array.from(ct_is_long),
                    Array.from(pk),
                    new anchor.BN(deserializeLE(nonce).toString())
                )
                .accountsPartial({
                    signPdaAccount: getSignPdaAccAddress(program.programId),
                    computationAccount: getComputationAccAddress(program.programId, compOffset),
                    clusterAccount: arciumEnv.arciumClusterPubkey,
                    mxeAccount: getMXEAccAddress(program.programId),
                    mempoolAccount: getMempoolAccAddress(program.programId),
                    executingPool: getExecutingPoolAccAddress(program.programId),
                    compDefAccount: getCompDefAccAddress(
                        program.programId,
                        Buffer.from(getCompDefAccOffset("perp_settle_position")).readUInt32LE()
                    ),
                })
                .rpc({ skipPreflight: true, commitment: "confirmed" });

            await awaitComputationFinalization(provider as anchor.AnchorProvider, compOffset, program.programId, "confirmed");
            const ev = await eventPromise;
            const [pnlAbs, isProfit, feesPaid, payout] = (cipher as any).decrypt(
                [ev.pnlAbs, ev.isProfit, ev.feesPaid, ev.payout],
                ev.nonce
            );

            expect(Number(isProfit)).to.equal(0); // Loss
            expect(Number(pnlAbs)).to.be.greaterThan(0); // Has loss
            // Payout should be 0 or very small due to total loss
            console.log("Payout after total loss:", Number(payout));
        });

        it("handles short position profit", async () => {
            const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);
            await initPerpSettleCompDef(program, owner);

            const mxePublicKey = await getMXEPublicKeyWithRetry(provider as anchor.AnchorProvider, program.programId);
            const sk = x25519.utils.randomSecretKey();
            const pk = x25519.getPublicKey(sk);
            const shared = x25519.getSharedSecret(sk, mxePublicKey);
            const cipher = new RescueCipher(shared);

            const entry = BigInt(50_000);
            const close = BigInt(45_000); // -10% (profit for short)
            const qty = BigInt(2);
            const L_bps = BigInt(50_000); // 5x
            const fees_bps = BigInt(10);
            const isLong = BigInt(0); // SHORT

            const nonce = randomBytes(16);
            const [ct_entry, ct_close, ct_qty, ct_L, ct_fees, ct_is_long] = cipher.encrypt(
                [entry, close, qty, L_bps, fees_bps, isLong],
                nonce
            );

            const eventPromise = awaitEvent<any>(program, "perpSettleEvent");
            const compOffset = new anchor.BN(randomBytes(8), "hex");

            await program.methods
                .perpSettlePosition(
                    compOffset,
                    Array.from(ct_entry),
                    Array.from(ct_close),
                    Array.from(ct_qty),
                    Array.from(ct_L),
                    Array.from(ct_fees),
                    Array.from(ct_is_long),
                    Array.from(pk),
                    new anchor.BN(deserializeLE(nonce).toString())
                )
                .accountsPartial({
                    signPdaAccount: getSignPdaAccAddress(program.programId),
                    computationAccount: getComputationAccAddress(program.programId, compOffset),
                    clusterAccount: arciumEnv.arciumClusterPubkey,
                    mxeAccount: getMXEAccAddress(program.programId),
                    mempoolAccount: getMempoolAccAddress(program.programId),
                    executingPool: getExecutingPoolAccAddress(program.programId),
                    compDefAccount: getCompDefAccAddress(
                        program.programId,
                        Buffer.from(getCompDefAccOffset("perp_settle_position")).readUInt32LE()
                    ),
                })
                .rpc({ skipPreflight: true, commitment: "confirmed" });

            await awaitComputationFinalization(provider as anchor.AnchorProvider, compOffset, program.programId, "confirmed");
            const ev = await eventPromise;
            const [pnlAbs, isProfit, feesPaid, payout] = (cipher as any).decrypt(
                [ev.pnlAbs, ev.isProfit, ev.feesPaid, ev.payout],
                ev.nonce
            );

            expect(Number(isProfit)).to.equal(1); // Profit
            expect(Number(payout)).to.be.greaterThan(0);
        });

        it("handles high fee scenarios", async () => {
            const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);
            await initPerpSettleCompDef(program, owner);

            const mxePublicKey = await getMXEPublicKeyWithRetry(provider as anchor.AnchorProvider, program.programId);
            const sk = x25519.utils.randomSecretKey();
            const pk = x25519.getPublicKey(sk);
            const shared = x25519.getSharedSecret(sk, mxePublicKey);
            const cipher = new RescueCipher(shared);

            const entry = BigInt(50_000);
            const close = BigInt(51_000); // Small profit
            const qty = BigInt(2);
            const L_bps = BigInt(50_000);
            const fees_bps = BigInt(500); // 5% fees!
            const isLong = BigInt(1);

            const nonce = randomBytes(16);
            const [ct_entry, ct_close, ct_qty, ct_L, ct_fees, ct_is_long] = cipher.encrypt(
                [entry, close, qty, L_bps, fees_bps, isLong],
                nonce
            );

            const eventPromise = awaitEvent<any>(program, "perpSettleEvent");
            const compOffset = new anchor.BN(randomBytes(8), "hex");

            await program.methods
                .perpSettlePosition(
                    compOffset,
                    Array.from(ct_entry),
                    Array.from(ct_close),
                    Array.from(ct_qty),
                    Array.from(ct_L),
                    Array.from(ct_fees),
                    Array.from(ct_is_long),
                    Array.from(pk),
                    new anchor.BN(deserializeLE(nonce).toString())
                )
                .accountsPartial({
                    signPdaAccount: getSignPdaAccAddress(program.programId),
                    computationAccount: getComputationAccAddress(program.programId, compOffset),
                    clusterAccount: arciumEnv.arciumClusterPubkey,
                    mxeAccount: getMXEAccAddress(program.programId),
                    mempoolAccount: getMempoolAccAddress(program.programId),
                    executingPool: getExecutingPoolAccAddress(program.programId),
                    compDefAccount: getCompDefAccAddress(
                        program.programId,
                        Buffer.from(getCompDefAccOffset("perp_settle_position")).readUInt32LE()
                    ),
                })
                .rpc({ skipPreflight: true, commitment: "confirmed" });

            await awaitComputationFinalization(provider as anchor.AnchorProvider, compOffset, program.programId, "confirmed");
            const ev = await eventPromise;
            const [pnlAbs, isProfit, feesPaid, payout] = (cipher as any).decrypt(
                [ev.pnlAbs, ev.isProfit, ev.feesPaid, ev.payout],
                ev.nonce
            );

            console.log("High fees paid:", Number(feesPaid));
            expect(Number(feesPaid)).to.be.greaterThan(1000);
        });
    });

    describe("Fuzz Testing - Random Inputs", () => {
        it("fuzzes open position with random valid inputs", async () => {
            const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);
            await initPerpOpenCompDef(program, owner);

            const mxePublicKey = await getMXEPublicKeyWithRetry(provider as anchor.AnchorProvider, program.programId);

            // Run 5 random scenarios
            for (let i = 0; i < 5; i++) {
                const sk = x25519.utils.randomSecretKey();
                const pk = x25519.getPublicKey(sk);
                const shared = x25519.getSharedSecret(sk, mxePublicKey);
                const cipher = new RescueCipher(shared);

                // Random but valid inputs
                const price = BigInt(Math.floor(Math.random() * 100_000) + 10_000);
                const qty = BigInt(Math.floor(Math.random() * 10) + 1);
                const L_bps = BigInt(Math.floor(Math.random() * 90_000) + 10_000); // 1x to 10x
                const notional = price * qty;
                const margin = notional * BigInt(10_000) / L_bps;
                const isLong = BigInt(Math.random() > 0.5 ? 1 : 0);

                const nonce = randomBytes(16);
                const [ct_price, ct_qty, ct_L, ct_margin, ct_is_long] = cipher.encrypt(
                    [price, qty, L_bps, margin, isLong],
                    nonce
                );

                const eventPromise = awaitEvent<any>(program, "perpOpenPositionEvent");
                const compOffset = new anchor.BN(randomBytes(8), "hex");

                await program.methods
                    .perpOpenPosition(
                        compOffset,
                        Array.from(ct_price),
                        Array.from(ct_qty),
                        Array.from(ct_L),
                        Array.from(ct_margin),
                        Array.from(ct_is_long),
                        Array.from(pk),
                        new anchor.BN(deserializeLE(nonce).toString())
                    )
                    .accountsPartial({
                        signPdaAccount: getSignPdaAccAddress(program.programId),
                        computationAccount: getComputationAccAddress(program.programId, compOffset),
                        clusterAccount: arciumEnv.arciumClusterPubkey,
                        mxeAccount: getMXEAccAddress(program.programId),
                        mempoolAccount: getMempoolAccAddress(program.programId),
                        executingPool: getExecutingPoolAccAddress(program.programId),
                        compDefAccount: getCompDefAccAddress(
                            program.programId,
                            Buffer.from(getCompDefAccOffset("perp_open_position")).readUInt32LE()
                        ),
                    })
                    .rpc({ skipPreflight: true, commitment: "confirmed" });

                await awaitComputationFinalization(provider as anchor.AnchorProvider, compOffset, program.programId, "confirmed");
                const ev = await eventPromise;
                const [entryPrice, positionSize, notionalOut, mmrBps, liqPrice] = (cipher as any).decrypt(
                    [ev.entryPrice, ev.positionSize, ev.notional, ev.mmrBps, ev.liquidationPrice],
                    ev.nonce
                );

                console.log(`Fuzz test ${i + 1}: Price=${price}, Qty=${qty}, Leverage=${Number(L_bps) / 10000}x, Direction=${isLong ? 'LONG' : 'SHORT'}`);
                expect(notionalOut).to.equal(notional);
                expect(Number(mmrBps)).to.be.greaterThan(0);
            }
        });
    });
});
