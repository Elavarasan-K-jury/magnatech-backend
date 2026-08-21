const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { config } = require('./apps/quality-service/src/config');
const { errorHandler } = require('./apps/quality-service/src/middleware');
const routes = require('./apps/quality-service/src/routes');

const app = express()

app.use(cors())
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(morgan('dev'))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/api', routes)

app.use(errorHandler)

const server = app.listen(4013, async () => {
  const http = require('http');
  
  async function test(path) {
    return new Promise((resolve) => {
      const req = http.request({
        hostname: 'localhost',
        port: 4013,
        path: path,
        method: 'GET',
        headers: { 'Authorization': 'Bearer test' }
      }, (res) => {
        let data = '';
        res.on('data', d => data += d);
        res.on('end', () => {
          resolve({ status: res.statusCode, data });
        });
      });
      req.on('error', e => resolve({ error: e.message }));
      req.end();
    });
  }
  
  const r1 = await test('/api/non-conformance/test');
  console.log('non-conformance/test:', r1.status, r1.data?.substring(0, 100));
  
  const r2 = await test('/api/quality-plans');
  console.log('quality-plans:', r2.status, r2.data?.substring(0, 100));
  
  server.close();
});
