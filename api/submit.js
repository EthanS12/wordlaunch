// POST /api/submit {day, device, name, rounds:[{t, w:[answers]}]}
// Saves a finished daily run (first finished run per device+name per day counts), re-scoring every
// answer on the server so nobody can just post a big number. Returns today's and all-time rankings.
const T = require('../public/game.js');
const db = require('../lib/db.js');
const { judge } = require('../lib/judge.js');
const { body, send } = require('../lib/http.js');
const { rankings } = require('../lib/rank.js');

const cleanName = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20) || 'Traveller';

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  if (!db.configured()) return send(res, 503, { error: 'leaderboard not configured' });
  const b = await body(req);
  const today = T.todayKey(), yest = T.todayKey(Date.now() - 864e5);
  const day = String(b.day || '');
  if (day !== today && day !== yest) return send(res, 400, { error: 'that daily has closed' });
  const device = String(b.device || '');
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(device)) return send(res, 400, { error: 'bad device' });
  const name = cleanName(b.name), name_key = T.norm(name) || 'traveller';
  const words = T.wordsFor(day);
  const rounds = Array.isArray(b.rounds) ? b.rounds : [];
  if (rounds.length !== 5 || rounds.some((r, i) => !r || r.t !== words[i])) return send(res, 400, { error: 'those are not the daily words' });

  try {
    let run = await db.getRun(day, device, name_key);
    let finalName = name, finalKey = name_key, renamed = false;
    if (!run) {
      // One name per traveller per day. If someone else finished under this name first, use the next free one.
      const others = new Set((await db.dayRuns(day)).filter(r => r.device !== device).map(r => r.name_key));
      if (others.has(name_key)) {
        const base = name.replace(/\s*\d+$/, '') || 'Traveller';
        for (let i = 1; i < 1000; i++) { const c = base.slice(0, 20 - String(i).length) + i; if (!others.has(T.norm(c))) { finalName = c; break; } }
        finalKey = T.norm(finalName); renamed = true;
        run = await db.getRun(day, device, finalKey);
      }
    }
    if (!run) {
      const scored = await Promise.all(rounds.map(async r => {
        const seen = new Set(), list = [];
        for (const w0 of Array.isArray(r.w) ? r.w : []) {
          const w = T.norm(w0).slice(0, 30), k = T.key(w);
          if (!w || seen.has(k)) continue; seen.add(k); list.push(w);
          if (list.length >= 40) break;
        }
        const v = await judge(r.t, list);
        const w = list.map(x => [x, v[x] ?? 0]);
        return { t: r.t, s: w.reduce((a, x) => a + T.PTS[x[1]], 0), w };
      }));
      run = { day, device, name_key: finalKey, name: finalName, score: scored.reduce((a, r) => a + r.s, 0), words: scored.reduce((a, r) => a + r.w.length, 0), rounds: scored };
      await db.insertRun(run);
      run = (await db.getRun(day, device, finalKey)) || run; // if two tabs raced, keep whichever landed first
    }

    const r = await rankings(day, x => x.device === device && x.name_key === finalKey);
    send(res, 200, { official: { score: run.score, rounds: run.rounds, name: run.name || finalName, renamed }, ...r });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'leaderboard unavailable' });
  }
};
