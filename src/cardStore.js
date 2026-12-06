const { randomBytes } = require('crypto');

const store = new Map();

function saveCard(buffer) {
  const id = randomBytes(12).toString('hex');
  store.set(id, buffer);
  setTimeout(() => store.delete(id), 120000); // 2 min TTL
  return id;
}

function getCard(id) {
  return store.get(id) || null;
}

module.exports = { saveCard, getCard };
