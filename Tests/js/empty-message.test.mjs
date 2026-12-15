// The words of an empty table: nothing at all, or nothing that matches.
//
// Run with Node alone, no dependency: `node --test Tests/js/*.mjs`.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { emptyMessageKey, isNarrowed } from '../../assets/services/empty-message.js';

test('no search and no filter: the table is empty', () => {
    assert.equal(isNarrowed('', {}), false);
    assert.equal(isNarrowed('   ', { status: '', type: null, year: undefined, tags: [] }), false);
    assert.equal(emptyMessageKey('', {}), 'datatable.dt.empty_table');
});

test('a search narrowed the list to nothing: no record matches', () => {
    assert.equal(isNarrowed('zzzaucun', {}), true);
    assert.equal(emptyMessageKey('zzzaucun', {}), 'datatable.dt.zero_records');
});

test('a column filter narrowed the list to nothing: no record matches', () => {
    assert.equal(isNarrowed('', { status: 'duplicate' }), true);
    assert.equal(isNarrowed('', { 'documentDate[before]': '2026-12-01' }), true);
    assert.equal(isNarrowed('', { tags: ['3'] }), true);
    assert.equal(isNarrowed('', { amount: 0 }), true, 'Zéro est une valeur de filtre.');
    assert.equal(emptyMessageKey('', { status: 'duplicate' }), 'datatable.dt.zero_records');
});
