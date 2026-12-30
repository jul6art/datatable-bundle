/**
 * The address of one page of rows: the API's own address, plus the query of the table.
 *
 * Written the way jQuery wrote it, which the APIs behind these tables read until 3.10: a list of values repeats its
 * name with `[]`, a range puts its bounds between brackets (`date[after]`), an absent value is sent empty.
 */
export function pageUrl(apiUrl, params, base) {
    const url = new URL(apiUrl, base);

    for (const [name, value] of Object.entries(params ?? {})) {
        append(url.searchParams, name, value);
    }

    return url;
}

function append(query, name, value) {
    if (Array.isArray(value)) {
        const list = name.endsWith('[]') ? name : `${name}[]`;
        value.forEach((item) => append(query, list, item));
    } else if (value !== null && typeof value === 'object') {
        Object.entries(value).forEach(([key, item]) => append(query, `${name}[${key}]`, item));
    } else {
        query.append(name, value ?? '');
    }
}
