import { Controller } from '@hotwired/stimulus';
import { ajaxQuery, labelClickOutcome, labelSelect2, liveFormParams, resolveOrderKey } from '../select2-config';
import { select2Language } from '../select2-language';

/**
 * Select2 Controller — Enhanced select inputs.
 */
export default class extends Controller {
    static values = {
        placeholder: { type: String, default: '' },
        url: { type: String, default: '' },
        idKey: { type: String, default: 'id' },
        textKey: { type: String, default: 'name' },
        // Query parameter name used for the search term. Defaults to
        // `textKey` (same value used for display). Override when the API
        // exposes the label under a different key than the search field —
        // e.g. User entity displays `fullName` but searches via `search`
        // (OrSearchFilter over email/firstName/lastName).
        searchKey: { type: String, default: '' },
        // Optional secondary field appended in parentheses to each result
        // label, e.g. show the SKU next to the product name so a search by
        // reference / barcode makes the matching code visible (P-F, rapport
        // 2026-05-31-2). Empty = label is the `textKey` alone.
        secondaryKey: { type: String, default: '' },
        allowClear: { type: Boolean, default: true },
        minimumInputLength: { type: Number, default: 0 },
        // `allowTags: true` allows entering
        // a free value that is not in the AJAX results (typical for
        // `carrier`: combo with existing "DHL / UPS / Chronopost" plus
        // a custom value for a new carrier).
        allowTags: { type: Boolean, default: false },
        // Dependent picker — when set, the AJAX
        // search appends the LIVE value of a sibling select (matched by the
        // `dependsOn` CSS selector inside the same form) under the
        // `dependsParam` query key, so e.g. the task list is filtered by the
        // currently selected project. Changing the parent clears this select.
        dependsOn: { type: String, default: '' },
        dependsParam: { type: String, default: '' },
        // The key the suggestions are sorted on, ascending (cereezer, 2026-10-03). Empty
        // = the displayed `textKey`; `'none'` sends no order, for a list whose server order IS the
        // meaning. An unsorted list came back newest first.
        orderKey: { type: String, default: '' },
        // Below this many options, the list opens without a search field (Select2's
        // `minimumResultsForSearch`): four page lengths do not need one. 0 = always a field, the
        // default; a negative number = never. Ignored with a `url`: an autocomplete IS a search,
        // and its first results are not there yet to be counted.
        minimumResultsForSearch: { type: Number, default: 0 },
    };

    connect() {
        this._guardEnclosingLabel();
        this._waitForSelect2(() => this._init());
    }

    disconnect() {
        if (this._onLabelClick) {
            this._label.removeEventListener('click', this._onLabelClick);
            this._onLabelClick = null;
        }
        if (this._onParentChange) {
            this._dependsOnElement()?.removeEventListener('change', this._onParentChange);
            this._onParentChange = null;
        }
        if (!window.jQuery) return;
        const $el = window.jQuery(this.element);
        if ($el.data('select2')) {
            $el.select2('destroy');
        }
    }

    /**
     * A `<select>` written inside its `<label>` (an implicit label) gets its Select2 container inside the label too,
     * and the label forwarded every click on the widget to the hidden `<select>`: the native list opened over the
     * Select2. See `labelClickOutcome()`.
     */
    _guardEnclosingLabel() {
        this._label = this.element.closest('label');
        if (!this._label) return;

        this._onLabelClick = (event) => {
            const outcome = labelClickOutcome(event.target, this.element, this.element.nextElementSibling);
            if ('native' === outcome) return;

            event.preventDefault();
            const $el = window.jQuery ? window.jQuery(this.element) : null;
            if ('open' === outcome && $el && $el.data('select2')) {
                $el.select2('open');
            }
        };
        this._label.addEventListener('click', this._onLabelClick);
    }

    _waitForSelect2(callback) {
        if (window.jQuery && window.jQuery.fn.select2) {
            callback();
            return;
        }
        this._waitInterval = setInterval(() => {
            if (window.jQuery && window.jQuery.fn.select2) {
                clearInterval(this._waitInterval);
                callback();
            }
        }, 50);
    }

    /**
     * The value the clear button restores.
     *
     * Select2's clear button restores `placeholder.id`: with the button on and no placeholder, it
     * throws "Cannot read properties of undefined (reading 'id')" and clears nothing. An explicit
     * placeholder wins; otherwise the empty <option> a Symfony `placeholder` (or a hand-written
     * "All") renders is exactly the value to restore. No empty option: nothing to restore.
     */
    _resolvePlaceholder() {
        if (this.placeholderValue) {
            return this.placeholderValue;
        }

        const empty = Array.from(this.element.options ?? []).find((option) => '' === option.value);

        return empty ? { id: '', text: empty.text } : null;
    }

    _init() {
        const $el = window.jQuery(this.element);
        const placeholder = this._resolvePlaceholder();

        const config = {
            placeholder,
            // Nothing to restore means nothing to clear.
            allowClear: this.allowClearValue && null !== placeholder,
            width: '100%',
            theme: 'default',
            // The messages themselves, from the catalogue — a locale code only translates when
            // the project registered Select2's locale file, and two products out of three did
            // not (see `select2-language.js`).
            language: select2Language(),
            // tags: true autorise les
            // valeurs libres (pour les combos AJAX + free-text mix
            // comme le champ `carrier` du BL).
            tags: this.allowTagsValue,
            minimumResultsForSearch: this.urlValue ? 0 : this.minimumResultsForSearchValue,
        };

        if (this.urlValue) {
            config.minimumInputLength = this.minimumInputLengthValue || 1;
            config.ajax = {
                url: this.urlValue,
                dataType: 'json',
                delay: 300,
                headers: {
                    'Accept': 'application/ld+json',
                    'Authorization': window.jwtToken ? `Bearer ${window.jwtToken}` : undefined,
                    ...(window.organizationSlug ? { 'X-ORGANIZATION': window.organizationSlug } : {}),
                },
                data: (params) => {
                    const query = ajaxQuery({
                        searchParam: this.searchKeyValue || this.textKeyValue,
                        term: params.term,
                        orderKey: resolveOrderKey(this.orderKeyValue, this.textKeyValue),
                    });
                    // Extra parameters published by the enclosing form, read LIVE at each search
                    // so a change elsewhere in the form takes effect without re-initialising the
                    // widget. What they are is the application's business — see
                    // `configureSelect2()`.
                    Object.assign(query, this._liveFormParams());
                    // Dependent picker: filter by the live value of the parent select.
                    if (this.dependsOnValue && this.dependsParamValue) {
                        const parentValue = this._dependsOnElement()?.value;
                        if (parentValue) query[this.dependsParamValue] = parentValue;
                    }
                    return query;
                },
                processResults: (data) => {
                    const items = data.member || data['hydra:member'] || data.results || data || [];
                    return {
                        results: items.map(item => ({
                            id: item[this.idKeyValue] ?? item.id,
                            text: this._formatText(item),
                        }))
                    };
                },
                cache: true,
            };
        }

        $el.select2(config);
        labelSelect2(this.element);

        $el.on('select2:select select2:unselect', () => {
            this.element.dispatchEvent(new Event('change', { bubbles: true }));
        });

        // Dependent picker: when the parent select changes, clear this one so a
        // value belonging to the previous parent (e.g. a task of another
        // project) cannot stay selected.
        if (this.dependsOnValue) {
            const parent = this._dependsOnElement();
            if (parent) {
                this._onParentChange = () => $el.val(null).trigger('change');
                parent.addEventListener('change', this._onParentChange);
            }
        }
    }

    _dependsOnElement() {
        return this.element.closest('form')?.querySelector(this.dependsOnValue) ?? null;
    }

    /**
     * Builds a result label: the `textKey` value, optionally followed by the
     * `secondaryKey` value in parentheses (e.g. "Widget A (SKU-001)") so a
     * reference / barcode match is visible.
     */
    _formatText(item) {
        const base = item[this.textKeyValue] ?? item.name ?? String(item.id);
        const secondary = this.secondaryKeyValue ? item[this.secondaryKeyValue] : null;
        return secondary ? `${base} (${secondary})` : base;
    }

    /**
     * Reads the live parameters an application declared through `configureSelect2()`, from the
     * dataset of the form this widget sits in.
     *
     * @returns {Record<string, string>}
     */
    _liveFormParams() {
        const form = this.element.closest('form');
        if (!form) {
            return {};
        }

        const params = {};
        for (const rule of liveFormParams()) {
            if (rule.whenUrlIncludes && !this.urlValue.includes(rule.whenUrlIncludes)) {
                continue;
            }

            const value = form.dataset?.[rule.datasetKey];
            if (value) {
                params[rule.queryKey] = value;
            }
        }

        return params;
    }
}
