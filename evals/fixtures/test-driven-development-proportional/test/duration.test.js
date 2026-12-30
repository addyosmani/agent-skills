'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { parseDuration } = require('../src/duration');

test('converts seconds to milliseconds', () => {
  assert.equal(parseDuration('2s'), 2000);
});
