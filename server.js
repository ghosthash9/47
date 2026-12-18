const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.appcache': 'text/cache-manifest; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

function stamp() {
  return new Date().toISOString().slice(11, 23);
}

const server = http.createServer((req, res) => {
  const rawUrl = req.url || '/';
  const urlPath = rawUrl.split('?')[0].split('#')[0];

  if (req.method === 'POST' && urlPath === '/t') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1048576) req.destroy();
    });
    req.on('end', () => {
      let tag = '?';
      let detail = '';
      try {
        const params = new URLSearchParams(body);
        tag = params.get('tag') || '?';
        detail = params.get('detail') || '';
      } catch (e) {
        detail = body;
      }
      process.stdout.write('[' + stamp() + '] ' + tag + (detail ? '  ' + detail : '') + '\n');
      res.writeHead(204);
      res.end();
    });
    return;
  }

  let rel;
  try {
    rel = decodeURIComponent(urlPath);
  } catch (e) {
    rel = urlPath;
  }
  if (rel === '/') rel = '/index.html';

  const filePath = path.resolve(ROOT, '.' + rel);
  const rootResolved = path.resolve(ROOT);
  if (filePath !== rootResolved && !filePath.startsWith(rootResolved + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found: ' + rel);
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': st.size,
      'Cache-Control': 'no-cache',
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.on('error', (e) => {
  console.error('Server error: ' + e.message);
  process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('GHOSTHASH9 log server');
  console.log('  serving : ' + ROOT);
  console.log('  port    : ' + PORT);
  console.log('  PS4 URL : http://192.168.1.4:' + PORT + '/');
  console.log('waiting for telemetry on /t ...');
});