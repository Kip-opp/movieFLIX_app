import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { Writable } from 'node:stream';
import { loadEnv } from 'vite';

const API_PREFIX = '/api/';

function createNodeRes(res) {
  const chunks = [];
  let status = 200;
  const headers = {};

  const nodeRes = new Writable({
    write(chunk, _enc, cb) {
      chunks.push(Buffer.from(chunk));
      cb();
    },
  });

  nodeRes.statusCode = 200;
  nodeRes.status = (code) => {
    status = code;
    nodeRes.statusCode = code;
    return nodeRes;
  };
  nodeRes.setHeader = (key, value) => {
    headers[key.toLowerCase()] = value;
    return nodeRes;
  };
  nodeRes.getHeader = (key) => headers[key.toLowerCase()];
  nodeRes.removeHeader = (key) => {
    delete headers[key.toLowerCase()];
    return nodeRes;
  };
  nodeRes.appendHeader = (key, value) => {
    const k = key.toLowerCase();
    if (headers[k]) headers[k] = `${headers[k]}, ${value}`;
    else headers[k] = value;
    return nodeRes;
  };
  nodeRes.write = (chunk) => {
    chunks.push(Buffer.from(chunk));
    return true;
  };
  nodeRes.send = (body) => {
    if (typeof body === 'object' && body !== null && !Buffer.isBuffer(body)) {
      if (!headers['content-type']) headers['content-type'] = 'application/json';
      chunks.push(Buffer.from(JSON.stringify(body)));
    } else if (body != null) {
      chunks.push(Buffer.from(String(body)));
    }
    nodeRes.end();
    return nodeRes;
  };
  nodeRes.json = (body) => {
    headers['content-type'] = 'application/json';
    chunks.push(Buffer.from(JSON.stringify(body)));
    nodeRes.end();
    return nodeRes;
  };
  nodeRes.end = (chunk) => {
    if (chunk) {
      if (typeof chunk === 'object' && !Buffer.isBuffer(chunk)) {
        chunks.push(Buffer.from(JSON.stringify(chunk)));
      } else {
        chunks.push(Buffer.from(String(chunk)));
      }
    }
    if (status) res.statusCode = status;
    for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
    res.end(Buffer.concat(chunks));
    return nodeRes;
  };

  return nodeRes;
}

function buildQuery(reqUrl, dynamicParams = {}) {
  const parsed = new URL(reqUrl, 'http://localhost');
  const query = {};
  parsed.searchParams.forEach((v, k) => { query[k] = v; });
  for (const [k, v] of Object.entries(dynamicParams)) {
    if (!(k in query)) query[k] = v;
  }
  return query;
}

function createNodeReq(req, dynamicParams) {
  const url = req.url || '/';
  return {
    method: req.method || 'GET',
    headers: req.headers || {},
    url,
    query: buildQuery(url, dynamicParams),
    body: req.body,
  };
}

function normalizeApiPath(urlPath) {
  let p = urlPath.split('?')[0];
  if (p.startsWith(API_PREFIX)) p = p.slice(API_PREFIX.length);
  if (p.startsWith('/')) p = p.slice(1);
  if (p.endsWith('/') && p.length > 1) p = p.slice(0, -1);
  return p;
}

function findHandlerFile(apiRoot, segments) {
  // Vercel convention: `api/foo/[id].js` matches `/api/foo/123` with id=123;
  // `api/foo/[id]/bar.js` matches `/api/foo/123/bar` with id=123.

  function tryMatch(filePath) {
    const rel = path.relative(apiRoot, filePath).replace(/\\/g, '/');
    const parts = rel.split('/');
    if (parts[parts.length - 1].endsWith('.js')) {
      parts[parts.length - 1] = parts[parts.length - 1].slice(0, -3);
    }
    if (parts.length !== segments.length) return null;

    const params = {};
    for (let i = 0; i < parts.length; i += 1) {
      const fp = parts[i];
      if (fp.startsWith('[') && fp.endsWith(']')) {
        const name = fp.slice(1, -1);
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) return null;
        if (name in params) return null;
        params[name] = segments[i];
      } else if (fp !== segments[i]) {
        return null;
      }
    }
    return params;
  }

  function visit(dir, depth) {
    if (depth > segments.length) return null;
    const entries = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
    const isLast = depth === segments.length - 1;

    // Try literal segment match first.
    if (isLast && entries.includes(`${segments[depth]}.js`)) {
      const filePath = path.join(dir, `${segments[depth]}.js`);
      const params = tryMatch(filePath);
      if (params) return { url: pathToFileURL(filePath).href, dynamicParams: params };
    }

    // Try [param].js for the current segment.
    for (const entry of entries) {
      if (!entry.startsWith('[') || !entry.endsWith('].js')) continue;
      const filePath = path.join(dir, entry);
      const params = tryMatch(filePath);
      if (params) return { url: pathToFileURL(filePath).href, dynamicParams: params };
    }

    // Recurse into a literal subdirectory matching the next segment.
    if (!isLast && entries.includes(segments[depth])) {
      const subdir = path.join(dir, segments[depth]);
      if (fs.existsSync(subdir) && fs.statSync(subdir).isDirectory()) {
        const found = visit(subdir, depth + 1);
        if (found) return found;
      }
    }

    // Recurse into a [param] subdirectory for the current segment.
    if (!isLast) {
      for (const entry of entries) {
        if (!entry.startsWith('[') || !entry.endsWith(']')) continue;
        const subdir = path.join(dir, entry);
        if (fs.existsSync(subdir) && fs.statSync(subdir).isDirectory()) {
          const found = visit(subdir, depth + 1);
          if (found) return found;
        }
      }
    }

    return null;
  }

  return visit(apiRoot, 0);
}

export default function apiDevPlugin() {
  return {
    name: 'movieflix-api-dev',
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.root, '');
      for (const [k, v] of Object.entries(env)) {
        if (k.startsWith('VITE_')) continue;
        process.env[k] = process.env[k] ?? v;
      }

      const handlerCache = new Map();
      const apiRoot = path.resolve(server.config.root, 'api');

      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith(API_PREFIX)) return next();

        const rel = normalizeApiPath(req.url);
        const segments = rel.split('/').filter(Boolean);

        let cacheKey = segments.join('/');
        let entry = handlerCache.get(cacheKey);
        if (!entry) {
          entry = findHandlerFile(apiRoot, segments);
          if (!entry) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: `No handler for /api/${segments.join('/')}` }));
            return;
          }
          handlerCache.set(cacheKey, entry);
        }

        try {
          const mod = await import(entry.url);
          const handler = mod.default || mod.handler;
          if (typeof handler !== 'function') {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: `No default export at ${entry.url}` }));
            return;
          }

          const nodeRes = createNodeRes(res);
          const nodeReq = createNodeReq(req, entry.dynamicParams);

          await handler(nodeReq, nodeRes);

          if (!res.writableEnded && !res.destroyed) {
            res.end();
          }
        } catch (err) {
          server.config.logger.error(`[api] ${rel} → ${err.message}`);
          if (!res.headersSent) {
            res.statusCode = err.status || 500;
            res.setHeader('Content-Type', 'application/json');
          }
          res.end(JSON.stringify({ error: err.message || 'Internal error' }));
        }
      });
    },
  };
}