// Which rows may join the bulk selection (3.6.2).
//
// Run with Node alone, no dependency: `node --test Tests/js/*.mjs`.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { isBulkSelectable } from '../../assets/services/bulk-selectable.js';
import { evaluateCondition } from '../../assets/services/condition.js';

const evaluate = (condition, row) => evaluateCondition(condition, { row, user: {} });

test('a row is selectable when one bulk action at least applies to it', () => {
    const actions = [{ condition: '!row.isDeleted' }, { condition: 'row.isActive' }];

    assert.equal(isBulkSelectable(actions, { isDeleted: false, isActive: false }, evaluate), true);
    assert.equal(isBulkSelectable(actions, { isDeleted: true, isActive: true }, evaluate), true);
});

test('a row no bulk action applies to cannot be ticked', () => {
    // The soft-deleted account of a table whose every bulk action reads `!row.isDeleted` (cegeta, 2026-12-06): ticked,
    // each gesture then skipped it in silence.
    const actions = [{ condition: '!row.isDeleted' }, { condition: '!row.isDeleted && !row.isActive' }];

    assert.equal(isBulkSelectable(actions, { isDeleted: true, isActive: false }, evaluate), false);
});

test('a bulk action without a condition applies to every row', () => {
    assert.equal(isBulkSelectable([{ condition: '!row.isDeleted' }, {}], { isDeleted: true }, evaluate), true);
    assert.equal(isBulkSelectable([], { isDeleted: false }, evaluate), false);
});
