// GET /api/names?day=YYYY-MM-DD&device=... -> {taken:[name keys used today by other travellers]}
const T = require('../public/game.js');
const db = require('../lib/db.js');
const { send } = require('../lib/http.js');

module.exports = async (req, res) => {
  const q = new URL(req.url, 'http://x').searchParams;
  const day = q.get('day') || T.todayUTC(), device = q.get('device') || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return send(res, 400, { error: 'bad day' });
  if (!db.configured()) return send(res, 200, { taken: [] });
  try { send(res, 200, { taken: [...new Set((await db.dayRuns(day)).filter(r => r.device !== device).map(r => r.name_key))] }); }
  catch (e) { console.error(e); send(res, 200, { taken: [] }); }
};
