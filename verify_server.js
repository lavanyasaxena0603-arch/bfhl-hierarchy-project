const http = require('http');
const payload = JSON.stringify({ data: ['A->B'] });
const options = {
  hostname: '127.0.0.1',
  port: 3000,
  path: '/bfhl',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payload)
  }
};
const req = http.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    console.log('STATUS', res.statusCode);
    console.log('BODY', body);
  });
});
req.on('error', (err) => {
  console.error('ERROR', err.message);
});
req.write(payload);
req.end();
