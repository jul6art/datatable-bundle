// What a click in a <label> that wraps a Select2 does.
//
// Run with Node alone, no dependency: `node --test Tests/js/*.mjs`.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { labelClickOutcome } from '../../assets/select2-config.js';

/** A stand-in for a DOM node: `contains()` is all the decision reads. */
const node = (...children) => ({ contains: (other) => children.includes(other) });

const select = { name: 'select' };
const rendered = { name: 'select2-selection__rendered' };
const arrow = { name: 'select2-selection__arrow' };
const container = node(rendered, arrow);
const caption = { name: 'form-label' };

test('a click in the Select2 cancels the label\'s activation: the native list must not open over it', () => {
    // The label used to forward the click to the hidden <select>: Chrome opened its own list on top of the Select2,
    // and the Select2 lost the focus of its search field (cegeta, « Store in », 2026-12-08).
    assert.equal(labelClickOutcome(rendered, select, container), 'select2');
    assert.equal(labelClickOutcome(arrow, select, container), 'select2');
});

test('a click on the label\'s own text opens the Select2, not the native list', () => {
    assert.equal(labelClickOutcome(caption, select, container), 'open');
});

test('a click that reaches the <select> itself is left alone', () => {
    assert.equal(labelClickOutcome(select, select, container), 'native');
});

test('before Select2 has drawn its container, the label\'s text still opens nothing native', () => {
    assert.equal(labelClickOutcome(caption, select, null), 'open');
});
