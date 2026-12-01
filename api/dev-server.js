// Run the whole site on your own computer: `npm run dev`, then open http://localhost:3000
// With no Supabase settings it keeps the leaderboard in memory (TETHER_LOCAL=1 is set for you).
// Add TETHER_MOCK_JUDGE=1 to skip real Claude calls while testing.
process.env.TETHER_LOCAL = process.env.SUPABASE_URL ? '' : '1';
const http = require('http'), fs = require('fs'), path = require('path');
const routes = { '/api/judge': require('./api/judge.js'), '/api/submit': require('./api/submit.js'), '/api/seo': require('./api/seo.js'), '/api/names': require('./api/names.js'), '/api/leaderboard': require('./api/leaderboard.js') };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.css': 'text/css' };
http.createServer((req, res) => {
  let p = new URL(req.url, 'http://x').pathname;
  if (p === '/robots.txt') { req.url = '/api/seo?f=robots'; p = '/api/seo'; }
  if (p === '/sitemap.xml') { req.url = '/api/seo?f=sitemap'; p = '/api/seo'; }
  if (routes[p]) return Promise.resolve(routes[p](req, res)).catch(e => { console.error(e); res.statusCode = 500; res.end(); });
  const f = path.join(__dirname, 'public', p === '/' ? 'index.html' : p);
  if (!f.startsWith(path.join(__dirname, 'public')) || !fs.existsSync(f)) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log('Wordlaunch running at http://localhost:' + (process.env.PORT || 3000)));
