// Runs every 30 s from pg_cron. Records one price per second per market until the next run takes over.
const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, JUP = Deno.env.get("JUPITER_API_KEY");
const RPC = Deno.env.get("RPC_URL") || "https://api.mainnet-beta.solana.com";
const SOL = "So11111111111111111111111111111111111111112";
const H = { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json" };
const jh: Record<string, string> = JUP ? { "x-api-key": JUP } : {};
const rpc = async (f: string, b: unknown) => { const r = await fetch(`${URL_}/rest/v1/rpc/${f}`, { method: "POST", headers: H, body: JSON.stringify(b), signal: AbortSignal.timeout(4000) }); const t = await r.text(); if (!r.ok) throw new Error(f + t); return t ? JSON.parse(t) : null; };
const db = async (q: string, o: RequestInit = {}) => { const r = await fetch(`${URL_}/rest/v1/${q}`, { ...o, headers: { ...H, ...(o.headers as object || {}) } }); const t = await r.text(); if (!r.ok) throw new Error(q + t); return t ? JSON.parse(t) : null; };
const get = async (u: string, h = {}) => { const r = await fetch(u, { headers: h, signal: AbortSignal.timeout(1800) }); if (!r.ok) { await r.body?.cancel(); throw new Error(u.slice(0, 50) + r.status); } return r.json(); };

const BAD = /usd|eur|btc|eth|sol$|^sol|jup|jlp|^tapp$|nig|fag|hitler|nazi|rape|jew|kike|porn|cunt|epstein/i;
async function pick(cur: any[]) {
  const today = new Date().toISOString().slice(0, 10), hot = cur.filter((m) => m.id > 1);
  if (hot.length === 2 && hot.every((m) => m.picked === today)) return cur;
  // look for new coins at most every ten minutes, so the free price quota is left for prices
  const at = (await db("config?k=eq.pick_at&select=v"))[0]?.v; if (at && Date.now() - +at < 600000) return cur;
  await db("config", { method: "POST", headers: { prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ k: "pick_at", v: String(Date.now()) }) });
  const ca = (await db("config?k=eq.ca&select=v"))[0]?.v;
  const a = await get("https://api.jup.ag/tokens/v2/toptrending/24h?limit=100", jh);
  const want = (liq: number, org: number, vol: number, ch: number, tr: number) => a.filter((t: any) => t.launchpad && t.id !== ca && t.liquidity >= liq && t.mcap >= 2e6 && t.organicScore >= org && /^[\x21-\x7e]{2,10}$/.test(t.symbol) && !BAD.test(t.symbol) && !BAD.test(t.name) && !/stock/i.test((t.tags || []).join()) &&
    ((t.stats24h?.buyVolume || 0) + (t.stats24h?.sellVolume || 0)) > vol && Math.abs(t.stats24h?.priceChange || 0) > ch && (t.stats1h?.numTraders || 0) > tr);
  const act = (t: any) => (t.stats1h?.numBuys || 0) + (t.stats1h?.numSells || 0);
  const by = (l: any[]) => l.sort((x, y) => act(y) - act(x)); // the busiest coins make the liveliest tape
  const top: any[] = []; for (const t of [...by(want(250000, 40, 5e5, 2, 30)), ...by(want(200000, 25, 1.5e5, 1, 8))]) if (top.length < 2 && !top.some((q) => q.id === t.id)) top.push(t);
  console.log("trending:", top.map((t) => t.symbol).join() || "none", "of", a.length);
  const fresh = top.filter((t) => !hot.some((m) => m.mint === t.id));
  for (const id of [2, 3]) { // a coin that is still trending keeps its place, and an old one stays until there is something better
    const old = hot.find((m) => m.id === id), t = top.find((q) => q.id === old?.mint) || fresh.shift(); if (!t) continue; const swap = old?.mint !== t.id;
    if (swap) await db(`prices?market=eq.${id}`, { method: "DELETE" });
    await db("markets", { method: "POST", headers: { prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ id, mint: t.id, sym: t.symbol.replace(/^\$/, "").toUpperCase(), name: t.name.slice(0, 24), icon: t.icon, liq: t.liquidity, picked: today, ...(swap ? { step: 0, sig: 0, raw: null, ratio: null } : {}) }) });
  }
  return db("markets?select=*&order=id");
}
async function pot() {
  const w = (await db("config?k=eq.payout_wallet&select=v"))[0]?.v; if (!w) return;
  const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getBalance", params: [w] }), signal: AbortSignal.timeout(4000) }).then((r) => r.json());
  if (typeof r?.result?.value === "number") await db("pot?id=eq.1", { method: "PATCH", body: JSON.stringify({ lamports: Math.max(0, r.result.value - 10_000_000), at: new Date().toISOString() }) });
}
async function run() {
  const me = crypto.randomUUID(); let ms = await db("markets?select=*&order=id");
  if (!ms.find((m: any) => m.id === 1)) { await db("markets", { method: "POST", body: JSON.stringify({ id: 1, mint: SOL, sym: "SOL", name: "Solana" }) }); ms = await db("markets?select=*&order=id"); }
  try { ms = await pick(ms); } catch (e) { console.log("pick", String(e)); }
  pot().catch((e) => console.log("pot", String(e)));
  const ids = ms.map((m: any) => m.mint).join(), last: Record<string, [number, number]> = {}; // market -> price, fetched at
  const raw: Record<string, number> = {}, ratio: Record<string, number> = {}; // coins trade against SOL, so their dollar price follows SOL between swaps
  let n = 0, claim = true, busy = false; const t0 = Date.now();
  const jup = async () => { if (busy) return; busy = true; try { const j = await get(`https://api.jup.ag/price/v3?ids=${ids}`, jh); for (const m of ms) { const p = j[m.mint]?.usdPrice; if (!p) continue; if (m.id === 1) { if (!last[1] || Date.now() - last[1][1] > 3000) last[1] = [p, Date.now()]; } else { if (raw[m.id] !== p && last[1]) { raw[m.id] = p; ratio[m.id] = p / last[1][0]; if (!claim) db(`markets?id=eq.${m.id}`, { method: "PATCH", body: JSON.stringify({ raw: p, ratio: ratio[m.id] }) }).catch(() => {}); } last[m.id] = [p, Date.now()]; } } } catch (e) { console.log(String(e)); } finally { busy = false; } };
  // SOL is the size-weighted mid price averaged over three exchanges. Slow offsets keep USDT books in line with dollars.
  const mid = (b: any, a: any) => { const [bp, bs, ap, as] = [+b[0], +b[1], +a[0], +a[1]]; return (bp * as + ap * bs) / (as + bs); };
  const src: [string, (j: any) => number][] = [
    ["https://api.exchange.coinbase.com/products/SOL-USD/book?level=1", (j) => mid(j.bids[0], j.asks[0])],
    ["https://data-api.binance.vision/api/v3/ticker/bookTicker?symbol=SOLUSDT", (j) => mid([j.bidPrice, j.bidQty], [j.askPrice, j.askQty])],
    ["https://www.okx.com/api/v5/market/ticker?instId=SOL-USDT", (j) => mid([j.data[0].bidPx, j.data[0].bidSz], [j.data[0].askPx, j.data[0].askSz])]];
  const offs: number[] = [0], miss = [0, 0, 0];
  const cb = async () => {
    const r = await Promise.all(src.map(([u, f], i) => miss[i] > 5 && n % 20 ? null : Promise.race([get(u).then(f), new Promise<null>((z) => setTimeout(() => z(null), 700))]).then((v) => { miss[i] = v ? 0 : miss[i] + 1; return v; }).catch((e) => { if (miss[i]++ === 0) console.log(String(e)); return null; })));
    const base = r[0]; if (base) for (let i = 1; i < 3; i++) if (r[i]) offs[i] = offs[i] == null ? base / r[i]! : offs[i] + (base / r[i]! - offs[i]) * .01;
    const v = r.map((x, i) => x && (i === 0 || offs[i] != null) ? x * (i ? offs[i] : 1) : null).filter((x): x is number => !!x && x > 0);
    if (v.length) last[1] = [v.reduce((x, y) => x + y) / v.length, Date.now()];
  };
  for (const m of ms) if (m.id > 1 && m.raw && m.ratio) { raw[m.id] = m.raw; ratio[m.id] = m.ratio; last[m.id] = [m.raw, Date.now()]; } // carry on where the last run stopped
  await cb(); if (ms.some((m: any) => m.id > 1 && !last[m.id])) await jup();
  while (Date.now() - t0 < 62000) {
    const now = Date.now(), sec = Math.ceil(now / 1000); // aim to write just after the whole second
    await new Promise((r) => setTimeout(r, Math.max(0, sec * 1000 - 260 - now)));
    if (!claim && (JUP || n % 3 === 0)) jup();
    await cb(); n++;
    await new Promise((r) => setTimeout(r, Math.max(0, sec * 1000 - Date.now())));
    const ps: Record<string, number> = {}; for (const k in last) if (Date.now() - last[k][1] < 9000) ps[k] = +k > 1 && ratio[k] && last[1] ? ratio[k] * last[1][0] : last[k][0];
    try { if (!(await rpc("ingest", { w: me, s: sec, ps, claim }))) break; claim = false; } catch (e) { console.log(String(e)); }
    if (n === 12) rpc("regrid", {}).catch((e) => console.log(String(e)));
  }
}
Deno.serve(async (req) => {
  if (!(await rpc("cron_ok", { s: req.headers.get("x-cron") || "" }))) return new Response("no", { status: 401 });
  // @ts-ignore supabase runtime
  EdgeRuntime.waitUntil(run().catch((e) => console.log("run", String(e))));
  return new Response("ok");
});
