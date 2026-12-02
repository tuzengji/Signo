// The managed Nginx route strips /Handingo before forwarding to this adapter.
const http = require('node:http');
const basePath = '/Handingo';
http.createServer((request, response) => {
  const upstream = http.request({
    host: '127.0.0.1', port: 19062,
    path: basePath + request.url,
    method: request.method, headers: request.headers,
  }, (result) => {
    response.writeHead(result.statusCode, result.headers);
    result.pipe(response);
  });
  upstream.on('error', () => {
    if (!response.headersSent) response.writeHead(502);
    response.end('Handingo is restarting. Please retry.');
  });
  response.on('close', () => upstream.destroy());
  request.pipe(upstream);
}).listen(19061, '127.0.0.1');
