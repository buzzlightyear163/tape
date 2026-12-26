// Pays yesterday's top 10 in one transaction. The signature is stored before sending, so a day can never be paid twice.
import { ComputeBudgetProgram, Connection, Keypair, PublicKey, SystemProgram, Transaction } from "npm:@solana/web3.js@1.98.4";
import bs58 from "npm:bs58@6.0.0";
const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, RPC = Deno.env.get("RPC_URL") || "https://api.mainnet-beta.solana.com";
const H = { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json", prefer: "return=representation" };
const db = async (q: string, o: RequestInit = {}) => { const r = await fetch(`${URL_}/rest/v1/${q}`, { ...o, headers: { ...H, ...(o.headers as object || {}) } }); const t = await r.text(); if (!r.ok) throw new Error(t); return t ? JSON.parse(t) : null; };
const patch = (q: string, b: unknown) => db(q, { method: "PATCH", body: JSON.stringify(b) });
export const SHARE = [25, 18, 14, 10, 8, 6, 6, 5, 4, 4], KEEP = 10_000_000, MIN = 50_000_000;
const tier = (b: number) => b >= 5e6 ? 600 : b >= 1e6 ? 300 : b >= 1e5 ? 150 : 50;
const c = new Connection(RPC, "confirmed");
const build = (from: PublicKey, rows: { wallet: string; lamports: number }[], bh: { blockhash: string; lastValidBlockHeight: number }) => {
  const tx = new Transaction({ feePayer: from, ...bh }).add(ComputeBudgetProgram.setComputeUnitLimit({ units: 20000 }), ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 200000 }));
  for (const r of rows) tx.add(SystemProgram.transfer({ fromPubkey: from, toPubkey: new PublicKey(r.wallet), lamports: r.lamports })); return tx; };
async function settle(day: string, sig: string, lvbh: number) {
  for (let i = 0; i < 20; i++) {
    const s = (await c.getSignatureStatuses([sig], { searchTransactionHistory: true })).value[0];
    if (s?.err) { await patch(`payout_runs?day=eq.${day}`, { st: "new", note: "failed " + JSON.stringify(s.err) }); return "failed"; }
    if (s && s.confirmationStatus !== "processed") { await patch(`payouts?day=eq.${day}`, { st: "paid", sig }); await patch(`payout_runs?day=eq.${day}`, { st: "paid" }); return "paid"; }
    if (!s && (await c.getBlockHeight("finalized")) > lvbh + 20) { await patch(`payout_runs?day=eq.${day}`, { st: "new", note: "expired" }); return "expired"; }
    await new Promise((r) => setTimeout(r, 2500));
  } return "waiting";
}
async function run() {
  const raw = Deno.env.get("PAYOUT_SECRET")?.trim(); if (!raw) return "no payout wallet yet";
  const kp = Keypair.fromSecretKey(raw.startsWith("[") ? Uint8Array.from(JSON.parse(raw)) : bs58.decode(raw)), me = kp.publicKey.toBase58();
  await patch("config?k=eq.payout_wallet", { v: me });
  const now = new Date(), day = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  if (now.getUTCHours() !== 0 || now.getUTCMinutes() < 4) return "wallet set";
  await db("payout_runs", { method: "POST", headers: { prefer: "resolution=ignore-duplicates,return=representation" }, body: JSON.stringify({ day, st: "new" }) });
  const st = (await db(`payout_runs?day=eq.${day}`))[0];
  if (st.st === "paid" || st.st === "skip") return st.st;
  if (st.st === "sent") return settle(day, st.sig, st.lvbh);
  // "sending" without a stored signature means nothing left the server, so it is safe to start over
  const old = new Date(Date.now() - 180000).toISOString();
  const lock = await patch(`payout_runs?day=eq.${day}&or=(st.eq.new,and(st.eq.sending,at.lt.%22${old}%22))`, { st: "sending", at: now.toISOString() });
  if (!lock.length) return "busy";
  const ca = (await db("config?k=eq.ca&select=v"))[0]?.v, pot = (await c.getBalance(kp.publicKey)) - KEEP;
  if (pot < MIN) { await patch(`payout_runs?day=eq.${day}`, { st: "skip", note: "pot below 0.05 SOL, carried over" }); return "carried over"; }
  const top = await db(`scores?day=eq.${day}&pts=gt.0&select=wallet,pts,used,players!inner(eligible,banned)&players.eligible=eq.true&players.banned=eq.false&order=pts.desc,at.asc&limit=30`), win: any[] = [];
  for (const t of top) {
    if (win.length === 10) break;
    if (t.used > 50 && ca) { const r = await c.getParsedTokenAccountsByOwner(new PublicKey(t.wallet), { mint: new PublicKey(ca) }); const b = r.value.reduce((a, x) => a + (x.account.data.parsed.info.tokenAmount.uiAmount || 0), 0); if (tier(b) < t.used) continue; }
    win.push({ wallet: t.wallet, pts: t.pts, lamports: Math.floor(pot * SHARE[win.length] / 100) });
  }
  if (!win.length) { await patch(`payout_runs?day=eq.${day}`, { st: "skip", note: "no winners, carried over" }); return "no winners"; }
  const bh = await c.getLatestBlockhash("confirmed"), tx = build(kp.publicKey, win, bh); tx.sign(kp);
  const sig = bs58.encode(tx.signature!);
  await db(`payouts?day=eq.${day}`, { method: "DELETE" });
  await db("payouts", { method: "POST", body: JSON.stringify(win.map((w, i) => ({ day, rank: i + 1, ...w }))) });
  const mine = await patch(`payout_runs?day=eq.${day}&st=eq.sending&at=eq.${encodeURIComponent(now.toISOString())}`, { st: "sent", sig, lvbh: bh.lastValidBlockHeight });
  if (!mine.length) return "lost lock";
  const wire = tx.serialize(); for (let i = 0; i < 3; i++) await c.sendRawTransaction(wire, { skipPreflight: i > 0, maxRetries: 5 }).catch((e) => console.log("send", String(e)));
  return settle(day, sig, bh.lastValidBlockHeight);
}
Deno.serve(async (req) => {
  const ok = await fetch(`${URL_}/rest/v1/rpc/cron_ok`, { method: "POST", headers: H, body: JSON.stringify({ s: req.headers.get("x-cron") || "" }) }).then((r) => r.json());
  if (ok !== true) return new Response("no", { status: 401 });
  const dry = new URL(req.url).searchParams.get("dry");
  try {
    if (dry) { const from = new PublicKey(dry), rows = SHARE.map((s) => ({ wallet: Keypair.generate().publicKey.toBase58(), lamports: s * 1e6 })); const tx = build(from, rows, await c.getLatestBlockhash()); const r = await c.simulateTransaction(tx.compileMessage() as any).catch(async () => (await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "simulateTransaction", params: [tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString("base64"), { encoding: "base64", sigVerify: false, replaceRecentBlockhash: true }] }) })).json()); return Response.json(r); }
    const r = await run(); console.log("payout:", r); return new Response(r);
  } catch (e) { console.log("payout error", String(e)); return new Response(String(e), { status: 500 }); }
});
