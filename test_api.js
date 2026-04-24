const http = require('http');
const payload = JSON.stringify({
  data: [
    'A->B', 'A->C', 'B->D', 'C->E', 'E->F',
    'X->Y', 'Y->Z', 'Z->X',
    'P->Q', 'Q->R',
    'G->H', 'G->H', 'G->I',
    'hello', '1->2', 'A->'
  ]
});
const opts = {
  hostname: '127.0.0.1',
  port: 4000,
  path: '/bfhl',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payload)
  }
};
const req = http.request(opts, (res) => {
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    console.log(body);
  });
});
req.on('error', (err) => {
  console.error('ERROR', err.message);
});
req.write(payload);
req.end();
