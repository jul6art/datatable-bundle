// When a list opens with a search field — one rule for the whole table.
//
// Run with Node alone, no dependency: `node --test Tests/js/*.mjs`.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { SEARCH_FIELD_THRESHOLD, filterSearchThreshold } from '../../assets/select2-config.js';

test('a list opens with a search field from eight options on, like the bulk actions', () => {
    assert.equal(SEARCH_FIELD_THRESHOLD, 8);
});

test('a static filter of the filter row searches from the threshold on, never "never"', () => {
    // 3.8.0 gave it Infinity: a 36-entry list (an audit log's entities) opened without a field.
    assert.equal(filterSearchThreshold('static'), SEARCH_FIELD_THRESHOLD);
    assert.ok(Number.isFinite(filterSearchThreshold('static')));
});

test('an autocomplete filter always keeps its field: it is a search', () => {
    assert.equal(filterSearchThreshold('api'), 0);
});
