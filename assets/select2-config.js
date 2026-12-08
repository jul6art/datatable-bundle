/**
 * What an application adds to a Select2 autocomplete request beyond the search term.
 *
 * The need is always the same shape and never the same vocabulary: a form publishes a value in its
 * dataset — the customer just picked, the warehouse selected above — and a picker further down has
 * to narrow its list by it, **live**, without being re-initialised when the parent changes.
 *
 * ```js
 * // assets/app.js, once
 * import { configureSelect2 } from '@jul6art/datatable-bundle/select2-config';
 *
 * configureSelect2([
 *     { datasetKey: 'eligibleCountry', queryKey: 'eligibleCountry[]', whenUrlIncludes: '/api/products' },
 * ]);
 * ```
 *
 * `datasetKey` is read on the closest `<form>` (`data-eligible-country` → `eligibleCountry`),
 * `queryKey` is what goes into the request, and `whenUrlIncludes` restricts the rule to the pickers
 * it concerns — without it the parameter would be appended to every autocomplete on the page,
 * including those whose endpoint has no such filter and answers an empty list.
 *
 * Declaring nothing is the normal case: most applications have no such coupling.
 */

/**
 * The number of options from which a list the table draws opens with a search field (Select2's
 * `minimumResultsForSearch`): the bulk actions, the filters of the mobile sheet and those of the filter row all start
 * at eight. A shorter list (a status, three cases) has nothing to search.
 */
export const SEARCH_FIELD_THRESHOLD = 8;

/**
 * The search threshold of a filter of the filter row, by its `data-filter-type`.
 *
 * ⚠️ An autocomplete (`api`) always keeps its field: it IS a search, and its first results are not there yet to be
 * counted. A static list searches from the threshold on — 3.8.0 gave it `Infinity`, so a 36-entry list opened without
 * a field while the same filter in the mobile sheet had one.
 *
 * @param {string|undefined} filterType
 * @returns {number}
 */
export function filterSearchThreshold(filterType) {
    return 'api' === filterType ? 0 : SEARCH_FIELD_THRESHOLD;
}

/**
 * What a click in a `<label>` that wraps a Select2 does.
 *
 * ⚠️ A label forwards a click on anything inside it to its control: Select2 draws its container right after the
 * `<select>`, so INSIDE the label, and a click on the widget reached the hidden `<select>` too — Chrome opened its own
 * list over the Select2, which lost the focus of its search field (cegeta, 2026-12-08). The controller cancels that
 * forwarding: a click in the widget is left to Select2, a click on the label's own text opens the Select2.
 *
 * @param {object} target the clicked node
 * @param {object} select the `<select>` the controller is mounted on
 * @param {{ contains: function(object): boolean }|null} container the Select2 container, once drawn
 * @returns {'native'|'select2'|'open'} `native`: the click is the `<select>`'s own, leave it
 */
export function labelClickOutcome(target, select, container) {
    if (target === select) {
        return 'native';
    }

    return container && container.contains(target) ? 'select2' : 'open';
}

/** @typedef {{ datasetKey: string, queryKey: string, whenUrlIncludes?: string }} LiveFormParam */

/** @type {LiveFormParam[]} */
let rules = [];

/**
 * @param {LiveFormParam[]} declared replaces the current set — an application declares once
 */
export function configureSelect2(declared) {
    rules = Array.isArray(declared) ? declared : [];
}

/** @returns {LiveFormParam[]} */
export function liveFormParams() {
    return rules;
}

/**
 * The query string of ONE autocomplete request — shared by the form picker and both filter builders
 * (the column filter and the mobile sheet), which were three copies of the same lines.
 *
 * `orderKey` asks for the suggestions in ascending order on that key (`order[<key>]=asc`). Without
 * it the collection answers in its own default order — the TABLE's, most often "newest first" —
 * and the user scrolls a list sorted by nothing they can see (cereezer, 2026-10-03).
 * `null` (or `'none'` resolved by the caller) sends no order.
 *
 * @param {{ searchParam: string, term?: string|null, orderKey?: string|null }} options
 * @returns {Record<string, string|number>}
 */
export function ajaxQuery({ searchParam, term, orderKey }) {
    const query = { [searchParam]: term || '', size: 20 };

    if (orderKey) {
        query[`order[${orderKey}]`] = 'asc';
    }

    return query;
}

/**
 * The order key a picker resolves: the explicit one, else the displayed key; `'none'` opts out.
 *
 * @param {string|null|undefined} orderKey
 * @param {string|null|undefined} textKey
 * @returns {string|null}
 */
export function resolveOrderKey(orderKey, textKey) {
    if ('none' === orderKey) {
        return null;
    }

    return orderKey || textKey || null;
}
