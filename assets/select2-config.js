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

/**
 * Where the focus box of a Select2 takes its name from (3.9.4).
 *
 * ⚠️ Select2 hides the `<select>` (`aria-hidden="true"`) and names its own box by the text it shows: at `bind`, the
 * box's `aria-labelledby` points to the rendered value (`selection/single.js`), over the one it had just copied from the
 * `<select>`. A form field read « Contract » for « Type », a filter « To pay » for « Status », the page length « 25 »;
 * a help or an error tied to the `<select>` by `aria-describedby`, and its `aria-invalid`, never reached the box that
 * takes the focus (devinthedocs, 2026-12-16).
 *
 * In this order: a `<label>` outside the `<select>` (`for`, a form field); the `<select>`'s own `aria-label` (a filter,
 * named by the table); a `<label>` that wraps it — DataTables' page length, « Show [25] entries », whose text around
 * the `<select>` frames the value. None: Select2's default stays.
 *
 * @param {{ labels?: ArrayLike<{ contains: function(object): boolean }>, getAttribute: function(string): ?string }} select
 * @returns {{ kind: 'label', label: object }|{ kind: 'text', text: string }|{ kind: 'wrap', label: object }|null}
 */
export function selectionLabelSource(select) {
    const labels = Array.from(select.labels ?? []);
    const outside = labels.find((label) => !label.contains(select));
    if (outside) {
        return { kind: 'label', label: outside };
    }

    const text = (select.getAttribute('aria-label') ?? '').trim();
    if ('' !== text) {
        return { kind: 'text', text };
    }

    const wrapping = labels.find((label) => label.contains(select));

    return wrapping ? { kind: 'wrap', label: wrapping } : null;
}

/**
 * The ARIA attributes of the box that takes a Select2's focus — the box of a single select, the inline search field of
 * a multiple one (3.9.4).
 *
 * Its name is the label, then the value: « Type Contract », « Show 25 entries ». A multiple select's chosen items are
 * already its description (Select2's own `aria-describedby` on the search field), kept ahead of the field's help and
 * error. `aria-invalid` and `aria-required` follow the `<select>`.
 *
 * @param {{ before: string[], after?: string[], renderedId?: ?string, describedBy?: ?string, ownDescribedBy?: ?string, invalid?: ?string, required?: boolean }} field
 * @returns {Object<string, ?string>} attribute → value; `null` removes it
 */
export function selectionAria({ before, after = [], renderedId = null, describedBy = null, ownDescribedBy = null, invalid = null, required = false }) {
    const ids = (list) => list.flatMap((value) => String(value ?? '').split(/\s+/)).filter((id) => '' !== id);
    const name = ids([...before, renderedId, ...after]);
    const described = [...new Set(ids([ownDescribedBy, describedBy]))];

    return {
        'aria-labelledby': name.length > 0 ? name.join(' ') : null,
        'aria-describedby': described.length > 0 ? described.join(' ') : null,
        'aria-invalid': 'true' === invalid ? 'true' : null,
        'aria-required': required ? 'true' : null,
    };
}

let generatedIds = 0;

/**
 * Gives the focus box of the Select2 drawn on `select` the name, the descriptions and the state of the field it
 * replaces (3.9.4) — see `selectionLabelSource()` and `selectionAria()`. Called right after every `.select2(config)` of
 * the bundle: the field controller (`ui--select2`, the page length included), the filter row, the mobile sheet. Select2
 * writes none of these attributes after its `bind`: once is enough, and a second call changes nothing.
 *
 * @param {HTMLSelectElement} select
 */
export function labelSelect2(select) {
    const container = select.nextElementSibling;
    const selection = container?.querySelector('.select2-selection');
    const source = selection ? selectionLabelSource(select) : null;
    if (null === source) {
        return;
    }

    const prefix = select.id || 'dt-select2';
    const idOf = (element, hint) => {
        if (!element.id) {
            generatedIds += 1;
            element.id = `${prefix}-${hint}-${generatedIds}`;
        }

        return element.id;
    };
    const before = [];
    const after = [];

    if ('label' === source.kind) {
        before.push(idOf(source.label, 'label'));
    } else if ('text' === source.kind) {
        // Hidden to the eye, read by assistive technology: the name of a filter, inside the Select2 it names.
        let name = container.querySelector(':scope > .dt-select2-name');
        if (!name) {
            name = document.createElement('span');
            name.className = 'dt-select2-name';
            container.prepend(name);
        }
        name.textContent = source.text;
        before.push(idOf(name, 'name'));
    } else {
        // DataTables' page length: « Show » [select][Select2] « entries » — the words around become named spans.
        let side = before;
        for (const node of Array.from(source.label.childNodes)) {
            if (node === select || node === container) {
                side = after;
            } else if ('' !== node.textContent.trim()) {
                let words = node;
                if (Node.TEXT_NODE === node.nodeType) {
                    words = document.createElement('span');
                    words.textContent = node.textContent;
                    node.replaceWith(words);
                }
                side.push(idOf(words, 'text'));
            }
        }
    }

    const multiple = select.multiple;
    const target = (multiple ? container.querySelector('.select2-search__field') : null) ?? selection;
    // A description hidden to the eye is not read either: the message of the bulk picker stays in the DOM, `hidden`,
    // until a choice is missing — `markBulkInputInvalid()` calls this again when it shows it.
    const fieldIds = (select.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => '' !== id);
    const shown = fieldIds.filter((id) => true !== document.getElementById(id)?.hidden);
    // Select2's own description of a multiple select's search field (its chosen items), without the field's own ids a
    // previous call added: a message hidden since then leaves it.
    const own = multiple ? (target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => '' !== id && !fieldIds.includes(id)) : [];
    const attributes = selectionAria({
        before,
        after,
        renderedId: multiple ? null : (selection.querySelector('.select2-selection__rendered')?.id ?? null),
        describedBy: shown.join(' '),
        ownDescribedBy: own.join(' '),
        invalid: select.getAttribute('aria-invalid'),
        required: select.required,
    });

    for (const [attribute, value] of Object.entries(attributes)) {
        if (null === value) {
            target.removeAttribute(attribute);
        } else {
            target.setAttribute(attribute, value);
        }
    }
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
