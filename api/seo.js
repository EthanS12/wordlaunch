// Serves /robots.txt and /sitemap.xml for whatever domain the site is on, so nothing needs editing after deploy.
module.exports = (req, res) => {
  const host = (req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(',')[0].trim();
  const origin = (host.startsWith('localhost') ? 'http://' : 'https://') + host;
  const q = new URL(req.url, 'http://x').searchParams;
  res.setHeader('Cache-Control', 'public, max-age=3600');
  if (q.get('f') === 'robots') {
    res.setHeader('Content-Type', 'text/plain');
    return res.end(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`);
  }
  res.setHeader('Content-Type', 'application/xml');
  res.end(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${origin}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>\n</urlset>\n`);
};
