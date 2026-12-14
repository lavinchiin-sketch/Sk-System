// Local presentation server. Only the bundled demo is served.
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const { gunzipSync } = require('node:zlib');

const host = '127.0.0.1';
const file = path.join(__dirname, 'SK-Offline.html.gz');
let html;
try {
  html = gunzipSync(fs.readFileSync(file));
} catch (error) {
  console.error('Cannot read the demo. Extract the complete project folder first.', error.message);
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const port = server.address().port;
  if (![host + ':' + port, 'localhost:' + port].includes(req.headers.host)) {
    return res.writeHead(403).end();
  }
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
  const target = req.url.split('?')[0];
  if (target === '/favicon.ico') return res.writeHead(204).end();
  if (!['/', '/SK-Offline.html', '/index.html'].includes(target)) return res.writeHead(404).end();
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': html.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer'
  });
  res.end(req.method === 'GET' ? html : undefined);
});

let port = 4173;
server.on('error', error => {
  if (error.code === 'EADDRINUSE' && port === 4173) {
    console.log('Port 4173 is busy. Choosing another local port.');
    port = 0;
    return server.listen(port, host);
  }
  console.error('Could not start the local demo.', error.message);
  process.exitCode = 1;
});

server.on('listening', () => {
  const url = 'http://' + host + ':' + server.address().port + '/';
  console.log('\n  SK LUCERO    |    LOCAL PRESENTATION\n');
  console.log('  Open', url, 'in Chrome or Edge.');
  console.log('  Switch roles in one tab with the Offline demo menu.');
  console.log('  Refresh resets the data. Keep this window open. Press Ctrl+C to stop.\n');
  if (process.platform === 'win32' && process.argv.includes('--open')) {
    require('node:child_process').execFile('cmd.exe', ['/d', '/c', 'start', '', url],
      { windowsHide: true }, error => {
        if (error) console.log('Open the address above manually.');
      });
  }
});
server.listen(port, host);
