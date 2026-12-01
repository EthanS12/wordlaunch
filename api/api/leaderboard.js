// GET /api/leaderboard?device=... -> today's and all-time rankings, without submitting anything.
const T = require('../public/game.js');
const db = require('../lib/db.js');
const { rankings } = require('../lib/rank.js');
const { send } = require('../lib/http.js');

module.exports = async (req, res) => {
  if (!db.configured()) return send(res, 503, { error: 'leaderboard not configured' });
  const q = new URL(req.url, 'http://x').searchParams;
  const device = q.get('device') || '';
  try {
    const day = T.todayKey();
    send(res, 200, { day, ...(await rankings(day, r => !!device && r.device === device)) });
  } catch (e) { console.error(e); send(res, 500, { error: 'leaderboard unavailable' }); }
};
