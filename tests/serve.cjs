const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const assets = new Map([
  ['/', ['test-page.html', 'text/html']],
  ['/test-page.html', ['test-page.html', 'text/html']],
  ['/test-page.js', ['test-page.js', 'text/javascript']]
]);
const port = Number(process.env.SALLI_TEST_PORT ?? 8765);
http.createServer((request, response) => {
  const asset = assets.get(request.url);
  if (!asset) { response.writeHead(404).end(); return; }
  response.writeHead(200, { 'Content-Type': asset[1] + '; charset=utf-8' });
  fs.createReadStream(path.join(__dirname, asset[0])).pipe(response);
}).listen(port, '127.0.0.1', () => console.log('Salli fixture at http://127.0.0.1:' + port + '/'));
