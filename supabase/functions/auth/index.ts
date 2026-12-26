// Wallet login by signed message, and refresh of $TAPE balance + wallet history. No transaction is ever requested.
const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, RPC = Deno.env.get("RPC_URL") || "https://api.mainnet-beta.solana.com";
const H = { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json" };
const C = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, apikey, authorization", "content-type": "application/json" };
const db = async (q: string, o: RequestInit = {}) => { const r = await fetch(`${URL_}/rest/v1/${q}`, { ...o, headers: { ...H, ...(o.headers as object || {}) } }); const t = await r.text(); if (!r.ok) throw new Error(t); return t ? JSON.parse(t) : null; };
const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: C });
const A = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function b58(s: string) { let n = 0n; for (const c of s) { const i = A.indexOf(c); if (i < 0) throw new Error("b58"); n = n * 58n + BigInt(i); } const o: number[] = []; while (n) { o.unshift(Number(n & 255n)); n >>= 8n; } for (const c of s) { if (c !== "1") break; o.unshift(0); } return new Uint8Array(o); }
const hex = (b: ArrayBuffer) => "\\x" + [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = (s: string) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
const sol = async (method: string, params: unknown[]) => { const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(6000) }).then((r) => r.json()); if (r.error) throw new Error(r.error.message); return r.result; };
async function check(w: string) {
  const up: Record<string, unknown> = { checked: new Date().toISOString() };
  const ca = (await db("config?k=eq.ca&select=v"))[0]?.v;
  try { if (ca) { const r = await sol("getTokenAccountsByOwner", [w, { mint: ca }, { encoding: "jsonParsed" }]); up.bal = r.value.reduce((a: number, x: any) => a + (x.account.data.parsed.info.tokenAmount.uiAmount || 0), 0); } } catch (e) { console.log("bal", String(e)); }
  try { const p = (await db(`players?wallet=eq.${w}&select=eligible`))[0]; if (!p?.eligible) { const s = await sol("getSignaturesForAddress", [w, { limit: 1000 }]); const old = s.at(-1)?.blockTime; up.eligible = s.length >= 1000 || (s.length >= 10 && !!old && old < Date.now() / 1000 - 7 * 86400); } } catch (e) { console.log("hist", String(e)); }
  await db(`players?wallet=eq.${w}`, { method: "PATCH", body: JSON.stringify(up) });
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: C });
  try {
    const b = await req.json();
    if (b.tok) {
      const s = (await db(`sessions?th=eq.${encodeURIComponent(hex(await sha(String(b.tok))))}&expires=gt.${new Date().toISOString()}&select=wallet`))[0]; if (!s) return out({ err: "login" }, 401);
      const p = (await db(`players?wallet=eq.${s.wallet}&select=checked`))[0];
      if (!p.checked || Date.now() - Date.parse(p.checked) > 60000) await check(s.wallet);
      return out({ ok: true });
    }
    const w = String(b.wallet), msg = String(b.msg), sig = String(b.sig), pk = b58(w), raw = Uint8Array.from(atob(sig), (c) => c.charCodeAt(0));
    if (pk.length !== 32 || raw.length !== 64) return out({ err: "bad" }, 400);
    const m = msg.match(/^TAPE\nSign to play\. This is free and is not a transaction\.\n\nWallet: (\S+)\nTime: (\S+)$/);
    if (!m || m[1] !== w || !(Math.abs(Date.now() - Date.parse(m[2])) < 300000)) return out({ err: "Check that your phone's clock is right, then try again." }, 400);
    const key = await crypto.subtle.importKey("raw", pk, "Ed25519", false, ["verify"]);
    if (!(await crypto.subtle.verify("Ed25519", key, raw, new TextEncoder().encode(msg)))) return out({ err: "Signature did not match." }, 401);
    try { await db("used_sigs", { method: "POST", body: JSON.stringify({ sig }) }); } catch { return out({ err: "Sign again to log in." }, 401); }
    await db("players", { method: "POST", headers: { prefer: "resolution=ignore-duplicates" }, body: JSON.stringify({ wallet: w }) });
    const tok = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, "0")).join("");
    await db("sessions", { method: "POST", body: JSON.stringify({ th: hex(await sha(tok)), wallet: w, expires: new Date(Date.now() + 30 * 864e5).toISOString() }) });
    await check(w);
    return out({ tok });
  } catch (e) { console.log(String(e)); return out({ err: "Could not log in. Try again." }, 500); }
});
