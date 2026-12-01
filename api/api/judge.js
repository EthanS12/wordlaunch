// POST /api/judge {target, words:[...]} -> {scores:{word:tier}}
const T = require('../public/game.js');
const { judge } = require('../lib/judge.js');
const { body, send } = require('../lib/http.js');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  const b = await body(req);
  const target = String(b.target || '');
  // Only real game words can be judged, which keeps strangers from using the judge for anything else.
  if (!T.ALLSET.has(target)) return send(res, 400, { error: 'unknown word' });
  const words = [...new Set((Array.isArray(b.words) ? b.words : []).map(w => T.norm(w).slice(0, 30)).filter(Boolean))].slice(0, 40);
  try { send(res, 200, { scores: await judge(target, words) }); }
  catch (e) { console.error(e); send(res, 500, { error: 'judge unavailable' }); }
};
