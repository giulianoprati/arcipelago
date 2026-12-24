// Server minimo per provare il file costruito (non serve per usarlo).
import { createServer } from 'node:http';
import { bundle } from './build.mjs';

createServer((_, res) => {
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.end(bundle());
}).listen(4173, '127.0.0.1', () => console.log('http://localhost:4173'));
