// The address of one page of rows.
//
// Run with Node alone, no dependency: `node --test Tests/js/*.mjs`.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { pageUrl } from '../../assets/services/page-url.js';

const BASE = 'https://app.test/admin/users';
const query = (url) => decodeURIComponent(url.search);

test('the page, the sort, the search and a filter', () => {
    const url = pageUrl('/api/users', { page: 2, size: 25, 'order[fullName]': 'asc', search: 'a b&c', enabled: true }, BASE);
    assert.equal(url.origin + url.pathname, 'https://app.test/api/users');
    assert.deepEqual([...url.searchParams], [['page', '2'], ['size', '25'], ['order[fullName]', 'asc'], ['search', 'a b&c'], ['enabled', 'true']]);
});

test('an address that already carries a query keeps it', () => {
    assert.equal(query(pageUrl('/api/items?archived=1', { page: 1 }, BASE)), '?archived=1&page=1');
});

test('a list repeats its name, with brackets once', () => {
    assert.equal(query(pageUrl('/api/items', { status: ['new', 'sold'], 'tag[]': [3] }, BASE)), '?status[]=new&status[]=sold&tag[]=3');
});

test('a range puts its bounds between brackets', () => {
    assert.equal(query(pageUrl('/api/items', { bought: { after: '2026-01-01', before: '2026-12-31' } }, BASE)), '?bought[after]=2026-01-01&bought[before]=2026-12-31');
});

test('an absent value is sent empty, and no query is no question mark too many', () => {
    assert.equal(query(pageUrl('/api/items', { search: null, year: undefined }, BASE)), '?search=&year=');
    assert.equal(pageUrl('/api/items', null, BASE).href, 'https://app.test/api/items');
});
