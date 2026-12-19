const entries = new Map();

function put(key, value, ttl, now = Date.now()) {
  entries.set(key, { value, expiresAt: now + ttl });
}

function get(key, now = Date.now()) {
  const entry = entries.get(key);
  if (!entry) return undefined;
  if (now >= entry.expiresAt) {
    entries.delete(key);
    return undefined;
  }
  return entry.value;
}

module.exports = { put, get };
