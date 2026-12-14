'use strict';

const milliseconds = { ms: 1, s: 1000, m: 60000, h: 3600000 };

function parseDuration(input) {
  if (typeof input !== 'string') return null;
  const match = /^(\d{1,6})(ms|s|m|h)$/.exec(input);
  if (!match) return null;
  return Number(match[1]) * milliseconds[match[2]];
}

module.exports = { parseDuration };
