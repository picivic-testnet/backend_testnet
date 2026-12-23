'use strict';
/*
  Test helper: loads server.js with a FAKE Pi Platform (no network, no real Pi).
  - axios is always faked.
  - express/cors are always replaced by a tiny recorder, so tests call the route
    handlers directly and need no installed packages.
  Each test file runs in its own process (node --test), so the environment set
  here cannot leak into another file.
*/
const Module = require('module');
const path = require('path');

function loadServer(opts) {
  const o = Object.assign({ network: 'mainnet', pilot: false, contributions: false }, opts || {});

  process.env.PI_API_KEY = 'test-key-not-real';
  process.env.NETWORK = o.network;
  delete process.env.DATABASE_URL;
  delete process.env.PI_WALLET_SEED;
  if (o.pilot) process.env.PILOT_AUTO_REFUND = 'true'; else delete process.env.PILOT_AUTO_REFUND;
  if (o.contributions) process.env.MAINNET_CONTRIBUTIONS_ENABLED = 'true';
  else delete process.env.MAINNET_CONTRIBUTIONS_ENABLED;

  const piPayments = new Map();
  const piCalls = [];
  const routes = new Map();
  let counter = 0;

  const fakeAxios = {
    get(url, config) {
      piCalls.push({ method: 'GET', url });
      if (/\/me$/.test(url)) {
        const auth = (config && config.headers && config.headers.Authorization) || '';
        const m = auth.match(/^Bearer t-(.+)$/);
        if (!m) return Promise.reject(Object.assign(new Error('bad token'), { response: { status: 401 } }));
        return Promise.resolve({ data: { uid: m[1], username: 'user_' + m[1] } });
      }
      return paymentCall(url, 'GET');
    },
    post(url, body) {
      piCalls.push({ method: 'POST', url, body });
      return paymentCall(url, 'POST');
    }
  };

  function paymentCall(url, method) {
    const m = url.match(/\/payments\/([^/]+)(\/(approve|complete|cancel))?$/);
    const p = m && piPayments.get(decodeURIComponent(m[1]));
    if (!p) return Promise.reject(Object.assign(new Error('not found ' + url), { response: { status: 404 } }));
    if (method === 'POST' && m[3] === 'approve') p.status.developer_approved = true;
    if (method === 'POST' && m[3] === 'complete') p.status.developer_completed = true;
    if (method === 'POST' && m[3] === 'cancel') p.status.cancelled = true;
    return Promise.resolve({ data: JSON.parse(JSON.stringify(p)) });
  }

  function recorderApp() {
    const app = () => {};
    app.use = () => app;
    app.set = () => app;
    app.disable = () => app;
    app.listen = () => app;
    app.options = () => app;
    app.get = (p, ...h) => { routes.set('GET ' + p, h[h.length - 1]); return app; };
    app.post = (p, ...h) => { routes.set('POST ' + p, h[h.length - 1]); return app; };
    return app;
  }
  const expressStub = () => recorderApp();
  expressStub.json = () => () => {};
  expressStub.static = () => () => {};

  const realLoad = Module._load;
  Module._load = function (request) {
    if (request === 'axios') return fakeAxios;
    if (request === 'express') return expressStub;
    if (request === 'cors') return () => () => {};
    return realLoad.apply(this, arguments);
  };

  const serverFile = process.env.SERVER_FILE || 'server.js';
  const server = require(path.join(__dirname, '..', serverFile));

  function addPayment(p) {
    const id = 'pay_' + (++counter);
    piPayments.set(id, {
      identifier: id,
      user_uid: p.uid || 'uid-1',
      amount: p.amount == null ? 5 : p.amount,
      memo: 'test',
      metadata: { projectId: p.projectId || 'a1' },
      created_at: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      status: {
        developer_approved: !!p.approved,
        transaction_verified: !!p.verified,
        developer_completed: !!p.completed,
        cancelled: false,
        user_cancelled: false
      },
      transaction: p.txid ? { txid: p.txid, verified: true } : null
    });
    return id;
  }

  async function call(method, route, opts) {
    const handler = routes.get(method + ' ' + route);
    if (!handler) throw new Error('route not registered: ' + method + ' ' + route);
    const headers = {};
    if (opts && opts.uid) headers.authorization = 'Bearer t-' + opts.uid;
    const req = {
      get: h => headers[String(h).toLowerCase()],
      body: (opts && opts.body) || {},
      ip: '10.0.0.1',
      path: route,
      method
    };
    const res = {
      statusCode: 200, body: undefined, headers: {},
      set(k, v) { this.headers[k] = v; return this; },
      status(c) { this.statusCode = c; return this; },
      json(b) { this.body = b; return this; }
    };
    await handler(req, res);
    return res;
  }

  const pilotRefunds = id =>
    Array.from(server.payoutRecords.values())
      .filter(r => r.kind === 'pilot-refund' && (!id || r.relatedPaymentId === id));

  return { server, piPayments, piCalls, routes, addPayment, call, pilotRefunds };
}

module.exports = { loadServer };
