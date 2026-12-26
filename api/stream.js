// One poll per second per server, shared by every connected player.
const SB = process.env.SB_URL || 'https://aaipmnntowrguirifhxo.supabase.co';
const KEY = process.env.SB_KEY || 'sb_publishable_rMa18OFRy55LzbeOsUT-kA_G1Jx3GeK';
const rpc = async (f, b = {}) => { const r = await fetch(`${SB}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify(b), signal: AbortSignal.timeout(4000) }); if (!r.ok) throw new Error(f + ' ' + r.status); return r.text(); };
const subs = new Set(); let timer = null, n = 0, slow = '', hist = null, histAt = 0; const enc = new TextEncoder();
const send = (ev, d) => { const c = enc.encode(`event: ${ev}\ndata: ${d}\n\n`); for (const s of subs) try { s.enqueue(c); } catch { subs.delete(s); } };
async function beat() {
  timer = null; if (!subs.size) return;
  const jobs = [rpc('tick', { n: 4 }).then((d) => send('t', d))];
  if (n++ % 4 === 0) jobs.push(rpc('slow').then((d) => { if (d !== slow) send('s', slow = d); }));
  await Promise.allSettled(jobs).then((r) => r.forEach((x) => x.status === 'rejected' && console.log(String(x.reason))));
  arm();
}
const arm = () => { if (!timer && subs.size) timer = setTimeout(beat, 1000 - ((Date.now() - 250) % 1000)); };
export function GET(req) {
  let me, end;
  const off = () => { subs.delete(me); clearTimeout(end); };
  const body = new ReadableStream({
    async start(c) {
      me = c; c.enqueue(enc.encode('retry: 800\n\n'));
      try {
        if (!hist || Date.now() - histAt > 1500) { histAt = Date.now(); hist = rpc('tick', { n: 90 }); hist.catch(() => { hist = null; }); }
        const [h, s] = await Promise.all([hist, slow || rpc('slow')]); slow = slow || s;
        c.enqueue(enc.encode(`event: t\ndata: ${h}\n\nevent: s\ndata: ${s}\n\n`));
      } catch (e) { console.log(String(e)); }
      subs.add(c); arm(); end = setTimeout(() => { off(); try { c.close(); } catch {} }, 285000);
    }, cancel: off });
  req.signal?.addEventListener('abort', off);
  return new Response(body, { headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' } });
}
