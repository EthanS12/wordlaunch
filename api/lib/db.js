// Leaderboard storage. In production this talks to Supabase over its REST API with the secret key,
// which only ever lives in Vercel's environment variables. With no Supabase settings and
// TETHER_LOCAL=1 it keeps everything in memory, for testing on your own computer.
// Accept the URL with or without a trailing /rest/v1 (Supabase shows it both ways).
const URL_ = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
const KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const local = !URL_ && process.env.TETHER_LOCAL === '1';

function headers(extra) {
  const h = { apikey: KEY, 'Content-Type': 'application/json', ...extra };
  // Older "service_role" keys are JWTs and also go in Authorization; new "sb_secret_" keys go in apikey only.
  if (!KEY.startsWith('sb_')) h.Authorization = 'Bearer ' + KEY;
  return h;
}
async function rest(path, opts = {}) {
  if (!URL_ || !KEY) throw new Error('Supabase is not configured (SUPABASE_URL / SUPABASE_SECRET_KEY)');
  const r = await fetch(`${URL_}/rest/v1/${path}`, { ...opts, headers: headers(opts.headers) });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
const enc = encodeURIComponent;
const inList = arr => '(' + arr.map(v => '"' + String(v).replace(/["\\]/g, '') + '"').join(',') + ')';

// ---- memory store for local testing ----
const mem = global.__tetherMem || (global.__tetherMem = { judg: new Map(), runs: [] });

module.exports = {
  configured: () => local || (!!URL_ && !!KEY),
  async getJudgments(target, keys) {
    if (!keys.length) return {};
    if (local) { const o = {}; for (const k of keys) { const v = mem.judg.get(target + '|' + k); if (v != null) o[k] = v; } return o; }
    const rows = await rest(`judgments?select=word_key,tier&target=eq.${enc(target)}&word_key=in.${enc(inList(keys))}`);
    const o = {}; for (const r of rows || []) o[r.word_key] = r.tier; return o;
  },
  async saveJudgments(target, map) {
    const rows = Object.entries(map).map(([word_key, tier]) => ({ target, word_key, tier }));
    if (!rows.length) return;
    if (local) { for (const r of rows) if (!mem.judg.has(target + '|' + r.word_key)) mem.judg.set(target + '|' + r.word_key, r.tier); return; }
    // First judgment wins, so a word always scores the same for everyone.
    await rest('judgments?on_conflict=target,word_key', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(rows) });
  },
  async getRun(day, device, name_key) {
    if (local) return mem.runs.find(r => r.day === day && r.device === device && r.name_key === name_key) || null;
    const rows = await rest(`runs?select=name,score,words,rounds,created_at&day=eq.${day}&device=eq.${enc(device)}&name_key=eq.${enc(name_key)}`);
    return rows && rows[0] || null;
  },
  async insertRun(run) {
    if (local) { if (!mem.runs.some(r => r.day === run.day && r.name_key === run.name_key)) mem.runs.push({ ...run, created_at: new Date().toISOString() }); return; }
    await rest('runs?on_conflict=day,name_key', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(run) });
  },
  async dayRuns(day) {
    if (local) return mem.runs.filter(r => r.day === day).map(({ device, name_key, name, score, created_at }) => ({ device, name_key, name, score, created_at }));
    return rest(`runs?select=device,name_key,name,score,created_at&day=eq.${day}&order=score.desc,created_at.asc&limit=20000`);
  },
  async allTime() {
    if (local) {
      const m = new Map();
      for (const r of mem.runs) { const k = r.device + '|' + r.name_key; const p = m.get(k) || { device: r.device, name_key: r.name_key, name: r.name, games: 0, total: 0, best: 0 }; p.games++; p.total += r.score; p.best = Math.max(p.best, r.score); p.name = r.name; m.set(k, p); }
      return [...m.values()].map(p => ({ ...p, avg: Math.round(p.total / p.games) }));
    }
    return rest('players?select=device,name_key,name,games,avg,best&order=avg.desc,games.desc&limit=20000');
  },
};
