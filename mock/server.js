const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.MOCK_PORT) || 4000;
const db = JSON.parse(fs.readFileSync(path.join(__dirname, 'db.json'), 'utf8'));

const users = db.users;
const songs = db.songs;
const posts = db.posts;
let nextUserId = users.reduce((max, user) => Math.max(max, user.id), 0) + 1;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function sendJson(res, status, payload) {
  res.writeHead(status, { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    age: user.age,
    genre: user.genre,
    photo: user.photo,
    created_at: user.created_at,
  };
}

function findUserByToken(token) {
  return users.find((user) => user.token === token);
}

const routes = {
  'POST /api/user/login': async (req, res) => {
    const { email, password } = await readBody(req);
    const user = users.find(
      (item) => item.email.toLowerCase() === String(email || '').toLowerCase() && item.password === password
    );
    if (!user) {
      return sendJson(res, 401, { error: 'Неверная почта или пароль.' });
    }
    return sendJson(res, 200, user.token);
  },

  'POST /api/user/register': async (req, res) => {
    const body = await readBody(req);
    const username = String(body.username || '').trim();
    const email = String(body.email || '').trim();
    const password = String(body.password || '');

    const errors = {};
    if (users.some((item) => item.name.toLowerCase() === username.toLowerCase())) {
      errors.username = 'Имя пользователя уже занято.';
    }
    if (users.some((item) => item.email.toLowerCase() === email.toLowerCase())) {
      errors.email = 'Почта уже занята.';
    }
    if (Object.keys(errors).length > 0) {
      return sendJson(res, 200, errors);
    }

    const token = `mock-token-${nextUserId}-${Date.now()}`;
    users.push({
      id: nextUserId++,
      name: username,
      email,
      password,
      age: 18,
      genre: 'Не указан',
      photo: '/bom/img1.jpg',
      created_at: new Date().toISOString().slice(0, 10),
      token,
    });
    return sendJson(res, 200, token);
  },

  'POST /api/user/get': async (req, res) => {
    const { token } = await readBody(req);
    const user = findUserByToken(token);
    if (!user) {
      return sendJson(res, 401, { error: 'Недействительный токен.' });
    }
    return sendJson(res, 200, publicUser(user));
  },

  'POST /api/songs/all': async (req, res) => {
    const { token } = await readBody(req);
    if (!findUserByToken(token)) {
      return sendJson(res, 401, { error: 'Недействительный токен.' });
    }
    return sendJson(res, 200, songs);
  },

  'GET /api/posts/music': async (req, res) => sendJson(res, 200, posts),
  'GET /api/posts': async (req, res) => sendJson(res, 200, songs),
};

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    return res.end();
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const key = `${req.method} ${url.pathname.replace(/\/+$/, '') || '/'}`;
  const handler = routes[key];

  if (!handler) {
    return sendJson(res, 404, { error: `Mock route not found: ${key}` });
  }

  try {
    await handler(req, res);
  } catch (error) {
    console.error(error);
    sendJson(res, 500, { error: 'Mock server error' });
  }
});

server.listen(PORT, () => {
  console.log(`Mock API running at http://localhost:${PORT}/api`);
  console.log('Test accounts:');
  users.forEach((user) => console.log(`  ${user.email} / ${user.password}`));
});
