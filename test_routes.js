const routes = require('./apps/quality-service/src/routes');
console.log('=== Testing route matching ===');
const req = { method: 'GET', path: '/ncrs/next-id', url: '/ncrs/next-id', headers: {} };
const res = { 
  json: (d) => console.log('response:', d),
  status: (c) => { console.log('status:', c); return res; },
  send: (d) => console.log('send:', d)
};
routes.handle(req, res, () => console.log('next called - NO MATCH'));
