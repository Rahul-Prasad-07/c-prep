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
  uploadCircuit,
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

// Helpers to await specific events
function awaitEvent<E>(program: Program<any>, eventName: string): Promise<E> {
  return new Promise(async (resolve) => {
    const listenerId = await program.addEventListener(eventName as any, (ev: any) => {
      resolve(ev as E);
    });
    // We intentionally don't remove the listener immediately; tests are serial
    // and the program removes listeners on process exit.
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

// Comp def init helpers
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

  // Finalize locally compiled circuit (arcium build) without upload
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

// Test suite
describe("Private Perps (Arcium)", () => {
  anchor.setProvider(anchor.AnchorProvider.env());
  const program = anchor.workspace
    .CPrep as Program<CPrep>;
  const provider = anchor.getProvider();
  const arciumEnv = getArciumEnv();

  it("perp_open_position computes notional and liq price confidentially", async () => {
    const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);
    await initPerpOpenCompDef(program, owner);

    const mxePublicKey = await getMXEPublicKeyWithRetry(provider as anchor.AnchorProvider, program.programId);
    const sk = x25519.utils.randomSecretKey();
    const pk = x25519.getPublicKey(sk);
    const shared = x25519.getSharedSecret(sk, mxePublicKey);
    const cipher = new RescueCipher(shared);

    // Example inputs
    const price = BigInt(50_000); // arbitrary units
    const qty = BigInt(2);
    const L_bps = BigInt(50_000); // 5x leverage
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

    const tx = await program.methods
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
    expect(positionSize).to.equal(qty);
    expect(entryPrice).to.equal(price);
    expect(Number(mmrBps)).to.be.greaterThan(0);
    expect(Number(liqPrice)).to.be.greaterThan(0);
  });

  it("perp_update_health returns margin ratio and liq flag", async () => {
    const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);
    await initPerpUpdateHealthCompDef(program, owner);

    const mxePublicKey = await getMXEPublicKeyWithRetry(provider as anchor.AnchorProvider, program.programId);
    const sk = x25519.utils.randomSecretKey();
    const pk = x25519.getPublicKey(sk);
    const shared = x25519.getSharedSecret(sk, mxePublicKey);
    const cipher = new RescueCipher(shared);

    const entry = BigInt(50_000);
    const qty = BigInt(2);
    const L_bps = BigInt(50_000); // 5x
    const mmr_bps = BigInt(500); // 5%
    const current = entry; // unchanged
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

    // At entry price, margin ratio should be ~ 1/L * 10_000 = 2000 bps for 5x
    expect(Number(mrBps)).to.be.greaterThan(1500);
    expect(Number(isLiq)).to.equal(0);
  });

  it("perp_settle_position returns payout and pnl", async () => {
    const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);
    await initPerpSettleCompDef(program, owner);

    const mxePublicKey = await getMXEPublicKeyWithRetry(provider as anchor.AnchorProvider, program.programId);
    const sk = x25519.utils.randomSecretKey();
    const pk = x25519.getPublicKey(sk);
    const shared = x25519.getSharedSecret(sk, mxePublicKey);
    const cipher = new RescueCipher(shared);

    const entry = BigInt(50_000);
    const close = BigInt(55_000); // +10%
    const qty = BigInt(2);
    const L_bps = BigInt(50_000); // 5x
    const fees_bps = BigInt(10); // 0.10%
    const isLong = BigInt(1);

    const notional = entry * qty;
    const initial_margin = notional * BigInt(10_000) / L_bps;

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

    expect(Number(isProfit)).to.equal(1);
    expect(Number(payout)).to.be.greaterThan(Number(initial_margin));
    expect(Number(feesPaid)).to.be.greaterThan(0);
  });
});

function readKpJson(path: string): anchor.web3.Keypair {
  const file = fs.readFileSync(path);
  return anchor.web3.Keypair.fromSecretKey(
    new Uint8Array(JSON.parse(file.toString()))
  );
}
