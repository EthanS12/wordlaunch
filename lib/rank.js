// Builds today's and all-time rankings. isMe(row) marks the viewer's own rows.
const db = require('./db.js');

async function rankings(day, isMe) {
  const list = (await db.dayRuns(day)).sort((a, x) => x.score - a.score || String(a.created_at).localeCompare(String(x.created_at)));
  const ps = (await db.allTime()).sort((a, x) => x.avg - a.avg || x.games - a.games);
  const me = list.findIndex(isMe), mi = ps.findIndex(isMe);
  return {
    today: {
      count: list.length, rank: me + 1,
      scores: list.slice(0, 5000).map(r => r.score),
      top: list.slice(0, 50).map((r, i) => ({ rank: i + 1, name: r.name, me: isMe(r), score: r.score })),
    },
    all: {
      count: ps.length, rank: mi + 1,
      avg: ps.length ? Math.round(ps.reduce((a, p) => a + p.avg, 0) / ps.length) : 0,
      top: ps.slice(0, 100).map((p, i) => ({ rank: i + 1, name: p.name, me: isMe(p), games: p.games, avg: p.avg, best: p.best })),
    },
  };
}
module.exports = { rankings };
