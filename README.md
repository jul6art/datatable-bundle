<p align="center">
    <a href="https://devinthehood.com"><img src="https://github.com/jul6art/symfony-skeleton-generator/blob/master/public/img/logo.png?raw=true" alt="logo dev in the hood" width="400"></a>
</p>

Symfony datatable bundle
========================

<p align="left">
    <a href="https://opensource.org/licenses/MIT" target="_blank"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License"></a>
    <img src="https://img.shields.io/static/v1?label=stable&message=v3&color=0ea5e9" alt="Version">
</p>

A server-driven table over an API Platform collection: pagination, sorting, global search, column
filters, per-row and bulk actions, confirmation modals, and live refresh over Mercure — declared in
PHP, drawn by one Stimulus controller.

Extracted from an application that runs sixty of them.

Requirements
------------

- PHP ^8.6
- Symfony ^7.4 || ^8.0

Suggested, and what each unlocks:

| Package | Without it |
| --- | --- |
| `twig/twig` | the three Twig extensions and the two partials are not registered; only the PHP configuration providers are |
| `symfony/security-csrf` | `_csrf.html.twig` and `_preferences.html.twig` call `csrf_token()`, which does not exist — the partial fails at render. The preferences endpoint then skips its token check, `SameSite=Lax` remaining the baseline |
| `api-platform/core` | nothing to read: the filter conventions the helpers produce (`?param[after]=`) are API Platform's |
| `jul6art/api-bundle` | no `OrSearchFilter` for the global search, no `CaseInsensitiveOrderFilter` for the sort |

Front-end, in the application's own `package.json` or importmap: `datatables.net-dt` and
`datatables.net-responsive-dt`, plus `jquery` and `select2` for the autocomplete filters. DataTables 3.x with
Responsive 4 (and RowReorder 2), or DataTables 2.3 with Responsive 3 (and RowReorder 1).

Installation
------------

```shell
composer require jul6art/datatable-bundle
```

```php
// config/bundles.php — Flex does this for you
Jul6Art\DatatableBundle\DatatableBundle::class => ['all' => true],
```

Configuration
-------------

```yaml
# config/packages/datatable.yaml
datatable:
    # Leaves the bundle installed and inert when false.
    enabled: true

    # Where the `datatable.*` keys the SERVER renders live — column headers, filter labels, the
    # tenant column. Defaults to `messages`; a project that splits its catalogues by functional
    # domain sets its own.
    #
    # ⚠️ This is NOT the domain the browser reads. Since v2 the JavaScript resolves its keys
    # against the catalogue dumped by `symfony/ux-translator`, whose single domain is configured
    # by `core.js_translations.domain` — `javascript` by default. See “JavaScript translations”.
    translation_domain: messages

    # The Stimulus identifier the table controller answers to. It decides the data-attribute
    # prefix the shipped partials emit, so it has to match how the application registered the
    # controller — a build that derives identifiers from a path gives `core--datatable` to a
    # file living in `assets/controllers/core/`.
    stimulus_identifier: datatable

    csrf:
        single: datatable_action           # per-row POST actions
        bulk: bulk_action                  # the /bulk-* endpoints
        preferences: datatable_preferences # the per-user preferences endpoint (X-CSRF-Token header)

    # The enum catalogues the badge renderers read — DECLARED, so the project's translation guard
    # knows their keys are alive. Business vocabulary, hence configuration.
    status_maps:
        quote_status:
            keys: [draft, sent, accepted, rejected]   # → datatable.quote_status.<case>
        expense_status:
            key_prefix: 'hr.expense.status.'          # → hr.expense.status.<case>
            keys: [draft, submitted, approved]

    # Only for a multi-tenant back office. Leave the endpoint empty otherwise.
    tenant:
        endpoint: /api/organizations
        label_key: datatable.col.organization
```

`datatable.enabled`, `datatable.stimulus_identifier`, `datatable.translation_domain`,
`datatable.csrf.single`, `datatable.csrf.bulk` and `datatable.csrf.preferences` are exposed as
container parameters.

`tenant.label_domain` defaults to `translation_domain` rather than to `messages`, so moving the
catalogue does not mean repeating the domain.

Usage
-----

### 1. Declare the table in PHP

One subclass per listing. Use the helpers rather than literal arrays: every label goes through the
translator, and a hand-written array is how a table ends up with one translated header next to a
raw key — which no test catches, because a table configuration has no expected output.

```php
final class UserDataTableConfigProvider extends AbstractDataTableConfigProvider
{
    public function getColumns(): array
    {
        return [
            $this->column('id', 'datatable.col.id', responsivePriority: 10),
            $this->column('fullName', 'user.field.name', 'user', render: 'userNameWithAvatar', responsivePriority: 1),
            $this->column('email', 'user.field.email', 'user', responsivePriority: 2),
            $this->readOnlyColumn('isActive', 'user.field.status', 'user', render: 'statusBadge'),
        ];
    }

    public function getFilters(): array
    {
        return [
            $this->staticFilter('isActive', 'isActive', 'user.field.status', [
                ['value' => 'true',  'label' => $this->t('datatable.status.active')],
                ['value' => 'false', 'label' => $this->t('datatable.status.inactive')],
            ], 'user'),
            $this->dateRangeFilter('createdAt', 'createdAt', 'user.filter.created', 'user', granularity: 'datetime'),
            $this->apiFilter('team', 'team', 'user.filter.team', '/api/teams'),
        ];
    }

    public function getActions(): array
    {
        return [
            $this->linkAction('show', '/admin/users/{id}', 'eye', 'action.show'),
            $this->bulkDeleteAction('/admin/users/{id}/delete', '/admin/users/bulk-delete'),
        ];
    }
}
```

> ⚠️ **`sortField` is not optional on a computed column.** Without it the front sends
> `?order[fullName]=` and the API answers unsorted — in silence. A column that cannot be sorted
> says so with `readOnlyColumn()`.

> ⚠️ **An action's `icon` is a NAME from a fixed table, not a Font Awesome class.** `getFaIcon()`
> knows `eye`, `pencil`, `user-circle`, `ban`, `check-circle`, `circle-check`, `trash`,
> `rotate-left`, `shuffle`, `trophy`, `money-bill`, `money-check-dollar`, `paper-plane`,
> `file-invoice`, `truck-fast`, `columns`, `table-columns`, `folder-open`, `unlink`, `check`,
> `xmark`, `clock`, `rocket`, `bullhorn`, `lock`, `right-from-bracket`, `play`, `rotate-right`. Any
> other name renders the `fa-circle-question` fallback — no error, a working button showing a
> question mark. Add a missing name to the table rather than living with the fallback.

> **An action's `condition` is a JavaScript expression, read without `eval`** (since 2.11).
> `'condition' => '!row.deletedAt'` offers the action on a live row only; the expression reads
> `row` and `user` (`window.currentUser`). Before 2.11 it ran through `new Function`, which a
> Content-Security-Policy without `'unsafe-eval'` refuses — a violation per row, and every
> conditional action gone once the policy is enforced. `services/condition.js` now reads the
> subset the conditions use: literals and arrays, `row.a.b` and `row['x']`, `.includes(x)`,
> `.some(x => …)`, `.every(x => …)`, `!`, comparisons, `&&`, `||` and parentheses. An expression
> outside it still runs through `new Function`, with a console warning naming it: rewrite it
> inside the subset, or the policy refuses it.

> ⚠️ **`dateRangeFilter`'s `granularity` is not cosmetic.** `'date'` (the default) sends the civil
> date as picked, for a `date_immutable` column. `'datetime'` converts it to a UTC instant, for a
> `datetime` column. Getting it wrong shifts every result by one day for every user whose browser
> is not on UTC — an invoice dated the 1st stops matching a range starting the 1st.

### 2. Render the table

```twig
<div class="panel overflow-x-auto">
    <table class="min-w-full text-sm"
           data-controller="{{ datatable_stimulus() }}"
           data-{{ datatable_stimulus() }}-api-url-value="{{ path('_api_/users{._format}_get_collection') }}"
           data-{{ datatable_stimulus() }}-columns-value="{{ columns_config|json_encode|e('html_attr') }}"
           data-{{ datatable_stimulus() }}-filters-value="{{ filters_config|json_encode|e('html_attr') }}"
           data-{{ datatable_stimulus() }}-actions-value="{{ actions_config|json_encode|e('html_attr') }}"
           data-{{ datatable_stimulus() }}-searchable-fields-value='["email","firstName","lastName"]'
           data-{{ datatable_stimulus() }}-default-order-value='[[1, "asc"]]'
           {{ include('@Datatable/datatable/_csrf.html.twig') }}>
        <thead>
            <tr>
                {% for column in columns_config %}<th>{{ column.title }}</th>{% endfor %}
                <th>{{ 'action.actions'|trans }}</th>
            </tr>
        </thead>
        <tbody></tbody>
    </table>
</div>
```

Both partials are **required**, and both go *inside* the `<table>` tag — they emit attributes, not
elements. Without `_csrf` no POST action is authorised; without `_translations` the filter chrome
renders raw keys.

`searchable-fields-value` is the list the global search hits through `OrSearchFilter`. It is not
derived from the columns on purpose: a table often searches fields it does not display.

**Until its first rows are drawn, the table is a loader** (since 2.12.0). The server renders a bare
`<thead>`, and the stylesheet dresses `table.dataTable` — a class DataTables adds when it builds the
table, that is once the script has arrived *and* the preferences have been fetched. In between, the
header row used to paint with the browser's defaults (bold, centred, unpadded) in a forty-pixel
panel: five seconds on a 3G link. `_csrf` now marks the `<table>` with `data-datatable-pending`;
`datatable.css` hides it and paints a CSS-only copy of the blockUI overlay — same backdrop, same
three dots — on the enclosing `.panel` (or on the table itself when there is none, the choice
`block()` makes), from the first paint, before any script runs; the controller removes the mark at
the first draw and does not block during that first load, so the page shows one loader from the
first pixel to the first row. Nothing to write in a template: the mark travels with the partial
every table already includes. The panel stands `11rem` high until the rows arrive, which is the
height DataTables gives it before they do.

A page can hand the table a term to **open on** — a header search's "see all 47 results" link lands
on the list filtered by the same term:

```twig
data-{{ datatable_stimulus() }}-initial-search-value="{{ app.request.query.get('search', '') }}"
```

It wins over the term remembered in `sessionStorage`, on the first build only (a column drag does not
bring it back over what was typed since), and the search box shows it. The table then opens on that
term **alone** — no remembered filter, no starred view — so the count the link promised is the count
on screen. Empty — the default — changes
nothing.

### 3. Wire the front end

```js
// assets/app.js
import DataTable from 'datatables.net-dt';
import 'datatables.net-responsive-dt';
window.DataTable = DataTable;      // the controller waits for it rather than importing it
```

Register four Stimulus controllers under these identifiers — the markup the table renders names
them:

| File in this bundle's `assets/controllers/` | Identifier |
| --- | --- |
| `datatable_controller.js` | whatever `stimulus_identifier` says |
| `modal_controller.js` | `ui--modal` |
| `tooltip_controller.js` | `ui--tooltip` |
| `select2_controller.js` | `ui--select2` |

And the stylesheets, which use Tailwind's `@apply`:

```css
@import '@jul6art/datatable-bundle/styles/datatable.css';
@import '@jul6art/datatable-bundle/styles/datatable-custom.css';
@import '@jul6art/datatable-bundle/styles/select2.css';
@import '@jul6art/datatable-bundle/styles/tooltip.css';
@import '@jul6art/datatable-bundle/styles/blockui.css';
```

> ⚠️ **Add the bundle's `assets/` to the files Tailwind scans** (`@source` in the stylesheet, `content`
> in the configuration under Tailwind 3). A class used only in this bundle's JavaScript is otherwise
> purged from the production stylesheet — and only from the production one, which is the worst place
> to find out.
>
> Import them **before** the utilities, without `layer()`: outside a cascade layer, the order of the
> imports decides, and the plain stylesheets of Select2 and DataTables (imported before these) stay
> under them. The tokens these files need under Tailwind 4 (`accent-*`, `dark:`) come from
> admin-bundle's `styles/theme.css`; its README gives the whole entry file.

### 4. Register the badge renderers of your own domain

The controller ships twenty-two generic renderers: `statusBadge`, `activeBadge`, `booleanBadge`,
`iri`, `userIri`, `userNameWithAvatar`, `nameLink`, `date`, `dateOnly`, `monoCode`, `truncated`,
`colorSwatch`, `country`, `currency`, `number0`, `number2`, `quantity`, `percent0`, `fileSize`, `durationMs`,
`chipList`, `html`.

> ⚠️ **A renderer receives data someone typed, and returns HTML: it escapes every value it inserts**
> (since 3.1.1). DataTables writes a cell with `innerHTML`, so a first name chosen at sign-up as
> `<img src=x onerror=…>` used to run in the session of whoever opened the list. Three rules follow:
>
> - **a column without a renderer is drawn as escaped text** — it no longer reaches the cell raw;
>   an unknown renderer name falls back to the same text renderer;
> - **every renderer escapes** — the bundle's own ones do, and yours must, with the `escapeHtml()`
>   the `renderers` entry point exports (`encodePathSegment()` for a value in a URL,
>   `safeUrlPath()` for a stored path in a `src`);
> - **HTML the server produced and vouches for** asks for it by name: `render: 'html'`, with a comment
>   in the provider saying why the source is safe. It is the one renderer that writes its value as is.
>
> The confirmation modal and the row actions follow the same rule: titles, messages and labels are
> set as text, and a row value substituted in an action route (`{id}`, `{email}`) is
> percent-encoded.

> ⚠️ **Dates render as `DD/MM/YYYY HH:mm` (`dateOnly`: `DD/MM/YYYY`), in every language.** The
> format is deliberately NOT locale-driven: `Intl`'s short style renders `8/25/26` in English and
> `25/08/26` in French — the same digits in the opposite order, with nothing on screen to say
> which one you are reading. A `03/04/26` is unreadable without knowing the locale that produced
> it. The time part is still converted to the reader's timezone; only the layout is fixed.

> **A badge never wraps** (since 2.11.1): `badge()` renders its pill `whitespace-nowrap`, so a two-word
> label in a narrow column (« Au marché », « Partially filled ») stays on one line instead of breaking
> the pill in two. A long label widens the column; it does not fold.

Everything with business vocabulary in it is yours:

```js
// assets/datatable/renderers.js, imported once from the entry point
import { registerRenderers, badge, escapeHtml } from '@jul6art/datatable-bundle/renderers';

registerRenderers({
    quoteStatusBadge: badge('datatable.quote_status', {
        draft: 'slate', sent: 'sky', accepted: 'emerald', rejected: 'red',
    }),
    // Anything `badge()` does not cover is a plain factory — and escapes what it inserts:
    invoiceNumber: (c) => (data, type, row) => `<code>${escapeHtml(data)}</code> · ${escapeHtml(row.customerName)}`,
});
```

An entry is `(controller) => (data, type, row, meta) => string`. The extra hop exists because a
renderer needs the controller — `c.t()` for its labels, `c.columnsValue` to read its own column's
configuration — and an arrow function has no `this` to bind.

The labels a `badge()` reads come straight from the catalogue: `badge('datatable.quote_status', …)`
resolves `datatable.quote_status.<case>` through `c.t()`. The `labelPath` is therefore a **catalogue
key prefix**, and it is the same string as the `key_prefix` of the matching `datatable.status_maps`
entry — the two go in pairs, and {@see Translation\DeclaredTranslationKeys} is what tells the
project's translation guard that those keys are alive.

### 5. Per-row and bulk endpoints

A `postAction()` submits a form carrying the `single` CSRF token; a bulk action posts `ids[]` with
the `bulk` one. On the controller side:

```php
#[IsGranted(PermissionCodes::USER_DELETE)]
#[Route('/admin/users/{id}/delete', methods: ['POST'])]
public function delete(User $user, Request $request): Response
{
    if (!$this->isCsrfTokenValid('datatable_action', (string) $request->request->get('_token'))) {
        // …
    }
}
```

`jul6art/core-bundle` ships `BulkActionRunner` for the aggregate side: token, `ids[]`, one query to
load them, the voter per row, one transaction.

> ⚠️ **A bulk endpoint carries its own `#[IsGranted]`.** The per-row voter loop is the second
> guard, not the first — an aggregate route has to fail fast with a 403 rather than iterate.

### Cross-tenant listings

```php
$columns = $admin->decorateColumns($provider->getColumns());
$filters = [...$provider->getFilters(), $admin->tenantFilter()];
```

`AdminDataTableConfig` inserts the tenant column — second, right after `id` — and its autocomplete
filter, so a super-admin page reuses the *same* provider a tenant user sees instead of a parallel
copy that drifts one column at a time. Leave `datatable.tenant.endpoint` empty in a single-tenant
application and never call it.

Per-user preferences
--------------------

Each user arranges a table for themselves: which columns they see, in what order, and a handful of
named **views** — a saved set of filters, one of which can open the table. Two dropdowns in the
toolbar, one attribute in the template.

This bundle interprets the preferences, and since 3.3.0 it can store them with Doctrine. It ships no
entity of its own: the application keeps its table, names it, and extends a mapped superclass — so
adopting the store forces no migration on anyone.

### 1. Store them — with Doctrine (since 3.3.0)

The entity, in the application, carries only what is its own: the table and its unique constraint (a
mapped superclass cannot declare table-level constraints).

```php
use Doctrine\ORM\Mapping as ORM;
use Jul6Art\DatatableBundle\Preference\Doctrine\AbstractDatatablePreference;

#[ORM\Entity]
#[ORM\Table(name: 'datatable_preference')]
#[ORM\UniqueConstraint(name: 'uniq_datatable_preference_owner_key', columns: ['owner_id', 'datatable_key'])]
class DatatablePreference extends AbstractDatatablePreference
{
}
```

```yaml
# config/packages/datatable.yaml
datatable:
    preferences:
        storage:
            entity_class: App\Entity\DatatablePreference
            user_class: App\Entity\User
```

- The columns are `owner_id`, `datatable_key`, `payload`, `created_at`, `updated_at`: those of the
  stores the applications wrote before, so an existing table is adopted as is
  (`doctrine:migrations:diff` reports nothing).
- `owner` targets Symfony's `UserInterface`; the bundle has Doctrine resolve it to `user_class`, so the
  application's `User` does not change. An account of another class (a machine identity) reads and
  writes nothing.
- **One arrangement per account and per space**, in a multi-tenant application: the entity adds its
  space, and a service implementing `Preference\DatatablePreferenceScopeInterface` adds it to the
  lookup — autoconfigured, nothing to declare:

```php
final class OrganizationScope implements DatatablePreferenceScopeInterface
{
    public function criteria(UserInterface $user): array
    {
        return $user instanceof User ? ['organization' => $user->getOrganization()] : [];
    }
}
```

The entity sets its space when it is created (its constructor reads it from the owner).
`doctrine/orm` and `doctrine/doctrine-bundle` are suggestions; enabling the store without them fails
the build with a message that says so.

### 1 bis. Or store them yourself

```php
use Jul6Art\DatatableBundle\Preference\DatatablePreferenceStoreInterface;
use Symfony\Component\Security\Core\User\UserInterface;

final readonly class DatatablePreferenceStore implements DatatablePreferenceStoreInterface
{
    public function read(UserInterface $user, string $key): ?string { /* SELECT … */ }
    public function write(UserInterface $user, string $key, string $json): void { /* UPSERT … */ }
    public function delete(UserInterface $user, string $key): void { /* DELETE … */ }
}
```

Bind it with an alias of `DatatablePreferenceStoreInterface` in `config/services.yaml`; leave
`datatable.preferences.storage` unset.

Three guarantees an implementation owes:

- **one record per (user, key)** — `write()` is an upsert, never an insert. The endpoint is a `PUT`
  and the client replaces the whole blob on every save; a store that inserts blindly hits its own
  unique index and surfaces a 500 on the *second* save;
- **the value is opaque** — it is the JSON the interpreter produced, already bounded to 16 KB. Do
  not parse it, do not re-encode it;
- **`read()` answers `null` for "nothing stored yet"**, which is the state of every user on every
  table until their first save, not an error.

Until an implementation is registered, the endpoint **removes itself** from the container: the
feature is simply not there, rather than failing the build over a controller nobody asked for.

### 2. Import the route

Where it sits in the URL map is also what decides the firewall around it, so the bundle does not
declare it:

```yaml
# config/routes/datatable.yaml
datatable_preferences:
    resource: '@DatatableBundle/Controller/DatatablePreferenceController.php'
    type: attribute
    prefix: /datatable/preferences
```

```yaml
# config/packages/security.yaml
access_control:
    - { path: ^/datatable, roles: ROLE_USER }
```

One route serves **every** table: `GET`, `PUT` and `DELETE` on `/{key}`. That is what makes the
feature opt-in in one line of Twig instead of a controller per entity.

### 3. Opt a table in

```twig
<table data-controller="{{ datatable_stimulus() }}"
       …
       {{ include('@Datatable/datatable/_preferences.html.twig', { key: 'erp_product' }) }}></table>
```

The key names a **table**, not an entity: two screens listing the same entity with different columns
are two keys. Pattern: `[a-z0-9][a-z0-9_.-]{0,63}`.

Without the include, the table renders exactly as before — no request, no buttons. A table with
three columns does not need a column picker.

### Declaring wide, showing narrow

A column the reader can hide costs nothing to the reader who does not want it, so the arbitration
changed: the question is no longer "does this column deserve the width?" but "could anyone want to
see it?". Pass `hidden: true` for the second kind — the column is in the picker, absent from the
first paint, one tick away:

```php
$this->readOnlyColumn('parent', 'erp.product.fields.parent', 'erp', render: 'iri',
    extra: ['resolveField' => 'name'], responsivePriority: 10, hidden: true),
```

Three things worth knowing:

- the flag is honoured **only** when the table opted into preferences — without a picker a hidden
  column would be unreachable, so it is ignored and the column shows. A provider can therefore
  declare `hidden` before its template opts in;
- a column **declared since** a user's last save is added with the default the provider asked for,
  not visible. Shipping a batch of hidden columns does not widen the table of the people who had
  already arranged it;
- it is a DISPLAY default. A hidden column is still serialised, so `hidden: true` is never a reason
  to add a field to a `read` group.

### `resolveField` works on mobile too

An `iri` column reads its label from the field named by `extra: ['resolveField' => …]`, and until
1.4.1 that field was honoured on the desktop table but not in the mobile card list: the card looked
up its column descriptor by object identity, and `_columns` is a getter over a Stimulus value —
which re-parses its JSON attribute on every read, so no two reads are ever `===`. Every lookup
missed, and every renderer fell back to its default. `iri` defaults to `resolveField: 'name'`, so
tables whose relations expose `name` never noticed; a column resolving anything else (`label`,
`fullName`, `reference`) showed a dash on a phone and the right value on a laptop.

### What the user gets

| Panel | Actions |
| --- | --- |
| **Columns** | tick to show or hide, drag to reorder, one button back to the declared layout. The last visible column cannot be hidden |
| **Views** | apply a saved set of filters, sort *and* columns, name the current one, star one as the default, delete one |

The two buttons sit in the global search's own layout cell, immediately before it, and drop onto
their own line on a narrow viewport. The views button wears the name of the view currently applied —
the only place that is visible with the panel closed.

Precedence, decided once and worth knowing:

1. the **starred view** wins — filters, sort *and* columns. "Default view at opening" is an explicit,
   durable instruction; the session's sticky filters are an implicit convenience. The cost is stated
   rather than hidden: with a view starred, an ad-hoc filter does not survive a navigation. That is
   what starring one asks for, and un-starring it gives the sticky behaviour back;
2. **this session's state** (`sessionStorage`) — what keeps a filter across "open a row, come back"
   when nothing is starred;
3. the **saved sort preference**, then the template's `default-order`.

A view is a **seed, not a lock**: the next filter, sort or column change detaches it, and the panel
stops showing it as active. It never carries a page size — that is a preference of its own.

The **page number** the session remembers belongs to the query that produced it, and is kept only if
that query is the one about to run (since 2.4.1). Otherwise the table opens on page 1. Without that,
leaving a screen on page 5 of an unfiltered list and coming back to a starred view with three rows
opened page 5 of a three-row query: no rows on screen, a footer reading "101 to 3 of 3", and nothing
to say why.

### A view carries its columns (since 2.4.0)

A saved view stores the columns it shows, **in the order it shows them** — visible keys only, under
`columns`. What it hides is not stored: the client rebuilds that half from the columns the table
declares. The full `{key, visible}` shape would cost about four times the bytes for a layout nobody
can see, and twenty views on a wide table would then push the blob past its 16 KB ceiling, where
`encode()` drops saved views to fit — silently.

- **A view written before 2.4.0 has no `columns`**, and that is a meaning of its own: "says nothing
  about them, leave the layout alone". Nothing to migrate; the field is additive and an old blob
  stays valid.
- **Applying a view writes nothing.** Its columns go on screen, the table's own layout is untouched,
  so a view is something one looks *through*: leaving it, or reloading, gives back the arrangement
  the user made. Only a view that actually **moves** a column costs a rebuild — visibility has an
  API, order does not.
- **Changing a column while a view is up detaches it**, exactly as changing a filter does. What is
  on screen stays on screen and becomes the table's layout from there on; the view keeps the columns
  it was saved with. Nothing is flagged: which view is active is *compared*, and the columns are
  part of the comparison, so a view stops being active the moment it stops describing the screen.
- **A column declared since a view was saved is hidden by that view**, the opposite of what the
  table-level layout does with it. A view says "these columns, in this order", which is an answer
  about the whole table; a layout says "here is where I had got to", which a new column has to be
  able to join.
- The views panel marks the views that carry a column layout, so applying one is not a surprise.

Reordering columns saves and then **rebuilds the table in place** (since 2.3.0): visibility has a
DataTables API and changes without a redraw, order has none — ColReorder is a separate plugin, and
adopting it would add a third numbering of the columns to a system built on column keys. So the
table is destroyed and built again.

That used to reload the whole page. `destroy()` re-inserts the `<table>`, so Stimulus queues a
`disconnect()` / `connect()` pair on the element — and it was that `connect()` running the boot a
second time, building a second table on the same node, that made a reload look like the only way
out. Both callbacks land in a microtask, after the rebuild has returned, so a
`data-datatable-rebuilding` flag set for the length of the tick neutralises them. The flag is on the
**element**, not on the controller instance: Stimulus may hand the reconnection to a new instance,
which would otherwise re-subscribe to Mercure on top of the one still driving the table.

A rebuild is **not** a page load: the filters, the sort, the search and the page on screen are kept
as they are. Replaying the opening precedence would let a starred view reclaim them on every column
drag — the gesture would change what the table *shows*, not just the order of its columns.

### What the server does and does not validate

It bounds everything: counts, lengths, one default view at most, view ids derived from names and
deduplicated, 16 KB of JSON. It does **not** check that a column key or a filter parameter exists —
one route serves every table, so at that point there is no way to know which columns `erp_product`
has. The vocabulary is reconciled **client-side**, where the declared columns are in hand: an
unknown key is dropped, a column added since the last save is appended. Both happen every time a
`*DataTableConfigProvider` is edited, and neither may lose the rest of the layout.

The response is always the sanitised state, never an echo of the request — the client adopts it, so
a name that was cut or a duplicate that was suffixed shows immediately instead of coming back
changed on the next page load.

### Exporting a view

With `jul6art/dataflow-bundle` installed, `DatatableViewExporter` turns a table's declared columns,
a user's SAVED preferences, and the CURRENT request's filters into a real file — reusing that
bundle's report engine rather than a second writing pipeline:

```php
#[Route('/admin/users/export', name: 'admin_user_export')]
public function export(Request $request, DatatableViewExporter $exporter): StreamedResponse
{
    return $exporter->stream(
        new UserDataTableConfigProvider($this->translator),
        'admin_user',
        $this->getUser(),
        $request,
        new CsvWriter(CsvDialect::excelFr()),
        'users',
    );
}
```

⚠️ **There is no ONE export route the way there is one preferences route.** The entity, the URL and
the firewall around it are yours — exactly as they already are for the API Platform collection the
table itself reads. This service is the one piece that would otherwise be duplicated across every
such controller.

⚠️ **A table opts in with ONE method.** `AbstractDataTableConfigProvider::rootEntity()` returns
`null` by default — every existing config provider, unmodified, stays not exportable. Override it
with the entity the table already reads from:

```php
final class UserDataTableConfigProvider extends AbstractDataTableConfigProvider
{
    public function rootEntity(): ?string
    {
        return User::class;
    }

    // getColumns(), getFilters() — unchanged
}
```

⚠️ **No saved preferences is not "export nothing".** It is the state of every user before their
first visit to the column picker, and the export matches what the table itself shows by
default — every declared column, in declaration order, minus the ones marked `hidden: true`.

⚠️ **Filters translate from three declared shapes, not from the query string freely.** `static` and
`api` narrow by identity (one value becomes `eq`, several become `in`); `daterange` reads API
Platform's own `?param[after]=` / `?param[before]=` convention into `gte` / `lte` / `between`. A
project's own filter type does not translate: this service would have to guess its shape, and a
wrong guess is a silently wrong export rather than a missing one.

⚠️ **A `static`/`api` filter on a RELATION sends an IRI, and the export follows it, not the
declared column.** `stage.name` is the right path to export `stage` as a column, but it is the
wrong one to filter `stage` by identity against `/api/deal_stages/4` — a plain DQL `=` can never
match a name field to a URL. A value shaped like an IRI (`/…/<id>`) is read as that id, and the
filter's path is rewritten to `<relation>.id` (`stage.name` → `stage.id`) — not the BARE relation:
`FieldCatalog` only ever lists scalar fields, so a path with no leaf at all is refused as "not a
reportable field" even though `ReportRunner` would gladly compare it as a foreign key. A value that
is not shaped like an IRI — a plain `static` option (`true`, `electronics`) — keeps its own
declared path and value exactly.

⚠️ **An `iri` column exports the field it actually shows, not the bare relation.** A column reading
`render: 'iri'` displays a related entity through `resolveField` (default `name`, the same fallback
`datatable_controller.js` applies) — the export builds the path `<column>.<resolveField>` for it,
because the bare relation key is not something the report engine can select.

⚠️ **A column with no reportable equivalent has to say so.** A chip list built from a collection, a
badge computed in the API resource — `rootEntity()` opts a TABLE in, but the report engine still
needs a real Doctrine path for every exported column, and only the project knows which of its own
renderings are not one:

```php
$this->readOnlyColumn('tags', 'crm.deal.fields.tags', 'crm', render: 'chipList', extra: ['reportable' => false]),
```

Left out, such a column reaches `ReportRunner` as a phantom field and the WHOLE export fails with
"is not a reportable field" — found wiring the very first real table into this feature, not
predicted in advance. Marked `reportable: false`, it is dropped the same way a preference naming a
column removed since the last save already is: the export degrades, it does not fail whole.

⚠️ **`DatatableViewExporter` is removed** by `DatatableExportPass` when no
`DatatablePreferenceStoreInterface` is bound — the same reasoning `PreferenceControllerPass` applies
to the preferences endpoint, and the same reason `jul6art/dataflow-bundle` is a `suggest`, never a
`require`, of this bundle: an application that never installs it renders no export button at all.

### The toolbar button

The service above is reachable; nothing yet asks for it. One more include, inside the `<table>` tag,
next to the preferences one:

```twig
<table data-controller="{{ datatable_stimulus() }}"
       {{ include('@Datatable/datatable/_export.html.twig', { url: path('admin_user_export') }) }}
       …>
```

That renders a button in the same cluster as the column picker and the saved views — an icon and a
label, `datatable.export.button`, which `DeclaredTranslationKeys` now requires. It downloads exactly
what is on screen: the CURRENT filters (read from the same `_activeFilters` the live table already
sends), refreshed on every draw so a saved view, a cleared filter or a Select2 change updates the
button's target instead of only the next click's — a middle-click or "open in new tab" never fires a
`click` handler this controller could otherwise hook.

⚠️ **No CSRF value, unlike the preferences partial.** The route reads in GET — the filters travel in
the query string, the same as any other read — and a GET has no state to protect from another
origin. Nothing to configure beyond the URL.

⚠️ **Independent of `_preferences.html.twig`.** A table can be exportable without saving column
layouts, or the other way around; each partial keys off its own value, and either can be included
without the other.

Reordering rows (since 2.9.0)
-----------------------------

For a list whose order is the user's to decide — the street of a portfolio, the steps of a
checklist: a handle per row to drag, **Up** and **Down** buttons for the keyboard and screen
readers, and ONE call that saves the whole order.

### 1. Declare it on the config provider

```php
public function rootEntity(): ?string
{
    return Project::class;
}

public function rowReorder(): ?RowReorder
{
    // the key in the URL, the integer position field, the permission that guards the write
    return new RowReorder('projects', 'position', 'project:reorder');
}
```

The provider must declare a column on that field (it may be hidden) and the collection must expose
it: the handle only works while the table is sorted on it.

### 2. Import the route

```yaml
# config/routes/datatable.yaml
datatable_reorder:
    resource: '@DatatableBundle/Controller/DatatableReorderController.php'
    type: attribute
    prefix: /admin/datatable
```

It needs Doctrine ORM and SecurityBundle; without them it removes itself.

### 3. Opt the table in, and load the extension

```twig
<table data-controller="{{ datatable_stimulus() }}"
       {{ include('@Datatable/datatable/_reorder.html.twig', { key: 'projects', field: 'position' }) }}
       …>
```

```js
// assets/app.js — dragging, mouse and touch (the buttons work without it)
import 'datatables.net-rowreorder-dt';
```

### What the endpoint does

`POST …/{key}/reorder` with `{"ids": [3, 1, 2]}` — every row, in the new order:

1. a key no provider declares answers **404**;
2. the provider's permission, through `isGranted()` — **403** (reordering writes every row: reading
   the list is not enough);
3. the CSRF token in `X-CSRF-Token` (`datatable.csrf.reorder`, default `datatable_reorder`) — **403**;
4. the identifiers must be **exactly the set of rows**, each once — otherwise the page went stale,
   **409**, nothing is written and the table reloads;
5. one transaction, **through the ORM**: one query reads the rows, the flush writes the moved ones —
   so the application's listeners (a cache to ban, Mercure) see the change. A bulk `UPDATE` would
   not.

> ⚠️ **The handle shows only while the order on screen IS the stored order**: sorted on the
> position, ascending, no search, no filter, every row on one page. Dragging a row of a filtered or
> second page would write positions against rows the user cannot see.

Below 1024px the table gives way to cards: each card carries **Up** and **Down** in its header,
under the same conditions — no grip, a card is not a table row RowReorder can drag (since 2.9.2).

### Keys to translate

```yaml
# translations/javascript.<locale>.yaml
datatable:
    reorder:
        column: 'Ordre'
        up: 'Monter'
        down: 'Descendre'
        moved: 'Déplacé en position %position% sur %total%.'
        conflict: 'La liste a changé entre-temps : elle a été rechargée.'
        failed: "L'ordre n'a pas pu être enregistré."
```

Live refresh
------------

The controller subscribes to the Mercure feed through `services/mercure-bus.js`, a single shared
`EventSource` (browsers cap them at about six per domain). A change touching a visible row reloads
the page of data; a burst shows a "refresh" banner instead of reloading N times.

Two meta tags drive it, rendered by the application's layout:

```twig
<meta name="mercure-hub" content="{{ mercure_public_url }}">
<meta name="mercure-token-url" content="{{ path('app_mercure_token') }}">
```

An event concerns a table when its IRI starts with the table's `apiUrl`. A collection served at
another address than its items — a moderation list at `/api/moderation/galleries` whose rows are
`/api/galleries/{id}` — names the prefix to match instead (2.10):

```twig
data-{{ dt }}-feed-iri-value="{{ path('_api_/galleries{._format}_get_collection') }}"
```

The token endpoint sets the subscriber cookie and returns `{ subscribed: [...] }`, and
`subscribed[]` is authoritative for both the token's grant and the subscription list — so the topics
are decided in one place instead of drifting between a template and a claim. `jul6art/push-bundle`
(≥ 3.0) mints the token and its cookie (`SubscriberCookieFactory`) and publishes the changes
(`EntityChangePublisher`).

> ⚠️ **Since 3.0 the bus speaks the Mercure protocol 1.0**: `match=` for each topic, `last_event_id`
> on reconnection, and the token in the cookie only — a 1.x hub refuses it in the URL (RFC 9700).
> Serve the hub under the page's own host (relay `/.well-known/mercure`), or the cookie never
> reaches it. A 0.x hub does not understand `match=`: upgrade it first, or run a 1.x hub with
> `protocol_version_compatibility 8` while other applications still speak 0.x.
>
> A family of channels is a URL Pattern since 1.0, which dropped URI templates (3.1): the endpoint
> names them in `patterns` (`{ subscribed: [...], patterns: ['/organizations/:id/feed'] }`), granted
> as such by push-bundle ≥ 3.1 (`createToken($topics, $patterns)`), and the bus listens to each with
> `match_urlpattern=`.

> ⚠️ **The catch-up after a disconnect is bounded to 5 minutes.** The bus keeps the last event ID in
> `sessionStorage` and hands it back to the hub on reconnection, so a brief network drop loses
> nothing. A hub with history, though, replays *everything* that followed that ID: a tab idle for
> five hours was served five hours of stale events at once. Past the bound, the bus reconnects with
> no ID — the browser's own reconnect included. Override it in seconds:
>
> ```twig
> <meta name="mercure-replay-max-age" content="600">
> ```

> ⚠️ **After any interruption, the table re-reads its page of data (3.4).** Whatever was published
> while the feed was down may never arrive: the hub refused the connection, the replay was past its
> bound, the hub kept no history, the page came back from the back/forward cache or from a frozen
> tab. The bus tells its subscribers once the feed is back — `mercureBus.onResync(handler)` — and the
> table reloads as it would for an event. A connection the browser gives up on (an expired
> subscriber cookie answers 401, and an `EventSource` never retries a refusal) is opened again with
> a fresh token, backing off from 2 s to a minute; a signed-out session is left alone.
>
> An application's own real-time controller subscribes the same way: a list or a counter re-reads,
> whatever `{ replayed }` says; a controller that only reacts to one entity's events may trust the
> replay when `replayed` is true.
>
> ```js
> import mercureBus from '@jul6art/datatable-bundle/services/mercure-bus';
>
> this.stopFeed = mercureBus.onMessage((payload) => { /* … */ });
> this.stopResync = mercureBus.onResync(() => this.reload());
> ```
>
> A page that cannot use the bus — a public page with its own token endpoint, a family of channels
> the bus does not ask for — opens its own subscription with `services/live-feed.js`, which comes
> back the same way: `openLiveFeed({ connect, onMessage, onResync })`, where `connect()` asks the
> token endpoint and returns the hub URL (throw to be retried, null to give up).

JavaScript translations
-----------------------

Since **v2** the controller reads its labels from the catalogue `symfony/ux-translator` dumps into
the browser, through the registry of `jul6art/core-bundle`. There is no translation attribute on
the table any more.

### 3.9: the counter's word and the keys DataTables 2 reads

`getLanguageConfig()` now passes the word the counter agrees (`language.entries`) and the aria labels DataTables 2
reads — the 1.x `sortAscending` / `sortDescending` it passed until then were ignored, and a French page announced
« Reçu le: Activate to sort » and a « First / Previous / Next / Last » pagination. A project translates the new keys,
and writes `_ENTRIES-TOTAL_` where its counter said « éléments »:

```yaml
# translations/javascript.<locale>.yaml
datatable:
    dt:
        info: 'Affichage de _START_ à _END_ sur _TOTAL_ _ENTRIES-TOTAL_'
        info_empty: 'Affichage de 0 à 0 sur 0 élément'      # zero writes its own word (3.9.1)
        entries: { one: 'élément', other: 'éléments' }
        aria:
            orderable: ' : activer pour trier'
            orderable_reverse: ' : activer pour inverser le tri'
            orderable_remove: ' : activer pour retirer le tri'
            paginate: { first: 'Première page', previous: 'Page précédente', next: 'Page suivante', last: 'Dernière page' }
            paging: 'Pagination'
```

`datatable.dt.aria.sort_ascending` and `sort_descending` are no longer read: remove them.

### What a project has to do

1. Install the socle, as described in the `core-bundle` README (`symfony/ux-translator`, the
   `@symfony/ux-translator` alias, `registerTranslator()` in `assets/app.js`).
2. Add `core-bundle` to `FRONT_BUNDLES` in `bundle-assets.js`: the mixin now re-exports
   `@jul6art/core-bundle/mixins/translatable`, and without the alias the build fails to resolve.
3. Move the `datatable.*` keys the browser reads into the `javascript` domain — and with them the
   `modal.*` keys, **renamed** `datatable.modal.*` (see below).
4. Remove every `{{ include('@Datatable/datatable/_translations.html.twig') }}` from the templates.
5. Point `declaredKeys()` / `declaredPrefixes()` of the project's `AbstractJsTranslationTestCase`
   at `Translation\DeclaredTranslationKeys`.

### Breaking changes, and what each one was

| Gone | Why | What replaces it |
| --- | --- | --- |
| `@Datatable/datatable/_translations.html.twig` | it posted 8.7 kB of escaped JSON into every page carrying a table, re-sent on every request and never cached | the catalogue, dumped once into the JS bundle |
| `datatable_status_map()` | it TRANSPORTED enum labels; the browser now has them | `status_maps` stays, as a **declaration** read by `DeclaredTranslationKeys` |
| `datatable_bulk_translations()` | same, for the bulk bar and the modals | the keys are read directly |
| `|merge_recursive` | it existed to graft one translation tree onto another | — |
| `status_maps.*.path` | it said where to nest the dictionary in that tree | — |
| `status_maps.*.domain` | one domain now, for the whole browser | `core.js_translations.domain` |
| `bulk_actions` | it existed to enumerate which `modal.<type>.*` keys to translate and ship | the prefix `datatable.modal.` is declared instead |
| `modal.<type>.*` (key names) | the controller has always read them as `datatable.modal.<type>.*`; the Twig extension re-prefixed them on the way out | rename the catalogue keys to `datatable.modal.*` |

⚠️ **Two aria-labels were fixed on the way.** The controller read `bulk.select_all` while the
partial sent `datatable.bulk.select_all`, so every bulk-selection checkbox of every back office
carried the literal string `bulk.select_all` as its aria-label. Nothing could see it: the guard
checked each half in its own file. The keys are now `datatable.bulk.select_all` and
`datatable.bulk.select_row` on both sides — which, since there is only one side left, is simply
the key.

### New keys to translate

`getLanguageConfig()` no longer carries a `{ fr, en }` table of hard-coded sentences — eleven of
them in French, with English left almost empty, which is why a five-locale product fell back to a
half-filled English on three of its languages. They are now catalogue keys:

```yaml
# translations/javascript.<locale>.yaml
datatable:
    dt:
        processing: 'Traitement…'
        search: 'Rechercher :'
        length_menu: 'Afficher _MENU_ éléments'
        info: 'Affichage de _START_ à _END_ sur _TOTAL_ éléments'
        info_empty: 'Affichage de 0 à 0 sur 0 élément'
        info_filtered: '(filtré de _MAX_ éléments au total)'
        loading: 'Chargement…'
        zero_records: 'Aucun élément trouvé'
        empty_table: 'Aucune donnée disponible'
        aria:
            sort_ascending: ': activer pour trier la colonne par ordre croissant'
            sort_descending: ': activer pour trier la colonne par ordre décroissant'
```

⚠️ `_MENU_`, `_START_`, `_END_`, `_TOTAL_` and `_MAX_` are DataTables' own placeholders,
substituted long after the translator is done. They travel inside the translated string and must
survive translation untouched.

### Select2's messages (since 2.5.4)

The `select2` controller used to pass `language: document.documentElement.lang` — a locale code,
which Select2 only translates when the project has loaded `select2/dist/js/i18n/<locale>.js`.
Without it, "Please enter 1 or more characters" and "No results found" showed in English on a
French page. The controller now hands Select2 the messages themselves, from the catalogue, in
every locale the project declares:

```yaml
# translations/javascript.<locale>.yaml
datatable:
    select2:
        error_loading: 'Les résultats ne peuvent pas être chargés.'
        input_too_long: 'Supprimez %count% caractère(s)'
        input_too_short: 'Saisissez au moins %count% caractère(s)'
        loading_more: 'Chargement de résultats supplémentaires…'
        maximum_selected: 'Vous ne pouvez sélectionner que %count% élément(s)'
        no_results: 'Aucun résultat trouvé'
        searching: 'Recherche en cours…'
        remove_all_items: 'Supprimer tous les éléments'
        remove_item: "Supprimer l'élément"
        search: 'Rechercher'
```

The table's own filters start from the same messages since 2.5.5 (their `datatable.filter.*`
keys still win for the three they had), so "Loading more results…" and the clear button's label
follow the page too.

A Select2 the project initialises itself takes the same messages:

```js
import { select2Language } from '@jul6art/datatable-bundle/select2-language';

$(select).select2({ language: select2Language(), /* … */ });
```

A project that `require()`d Select2's locale files for the controller's sake can drop them.

⚠️ A key the catalogue does not translate is left out of the object, so Select2 keeps its own
message for it rather than printing the raw key: upgrading before adding the keys changes nothing.

### Sorted autocomplete suggestions (since 2.7.0)

Every Select2 autocomplete — a column filter, the mobile filter sheet, and a form picker
(`ui--select2` with a `url`) — now asks for its suggestions in **ascending order on the key it
displays**: the request carries `order[<textKey>]=asc`. Before, none of them sent an order, and the
collection answered in its own default order — the table's, most often "newest first".

```php
// the displayed key, by default
$this->apiFilter('site', 'site', 'asset.filter.site', '/api/sites', searchKey: 'search');
// another key — the label is computed, the sort runs on a real column
$this->apiFilter('asset', 'asset', 'defect.filter.asset', '/api/assets', textKey: 'label', orderKey: 'serialNumber');
// no order: the server's order IS the meaning (a rank, a priority)
$this->apiFilter('level', 'level', 'x.filter.level', '/api/levels', orderKey: 'none');
```

A form picker takes the same option as a Stimulus value: `data-ui--select2-order-key-value`.

⚠️ API Platform **silently ignores** an order on a property the resource does not declare: the
suggestions then keep the default order, nothing fails. The sorted key must be exposed —
`order[:property]` with the key in its `properties`, or a dedicated `order[<key>]` parameter. A
project should guard that correspondence with a test, the way it already guards `searchKey`.

The three request builders now share one function, `ajaxQuery()` from
`@jul6art/datatable-bundle/select2-config`; a project that builds its own Select2 request can use it
too.

### Labels the table draws on its own (since 2.5.6)

Five labels used to be written into the controller, two of them in French on pages of every
language: the API filter of the mobile sheet said "— Rechercher —", its static filters "— Tous —".
They are catalogue keys now:

```yaml
# translations/javascript.<locale>.yaml
datatable:
    actions: 'Actions'                # heading of the actions column
    action:
        default: 'Action %type%'      # an action declared without a label
    filter:
        all: 'Tous'                   # empty option of a static filter, mobile sheet
        search: 'Rechercher'          # placeholder of an API filter, mobile sheet
    dt:
        empty_table: 'Aucune donnée disponible'   # the card list of a phone, too
```

A filter's own `placeholder` still wins over `filter.all` and `filter.search`.

⚠️ A key the catalogue does not translate falls back to English ("Actions", "Action edit", "All",
"Search", "No data available in table") — the same rule as the Select2 messages: never the raw key,
never French. `HardCodedTextSourceTest` fails on any string the bundle's JavaScript draws as
written.

### Status tabs and the row preview (since 2.13.0)

Two things a listing of records with a status asks for, both declared on the config provider.

**Status tabs.** One static filter per table can be drawn as a row of tabs above it — « All », then
one tab per option, each with the number of rows it would show:

```php
$this->staticFilter('status', 'status', 'work_order.field.status', $options, 'work_order', tabs: true),
```

A tab writes the same filter the select would have written, so the remembered state, the saved
views and the export follow it with nothing to add; the select itself leaves the header and the
mobile sheet. Each tab counts under the search and the **other** filters — one request per tab
asking for a single row, read for its total —, again only when that query changes: a page turn or a
sort costs nothing. The row scrolls sideways on its own on a phone, never the page.

> ⚠️ **Each count is a request to the API.** A table with seven statuses sends eight requests when
> its query changes. Behind a per-tenant API quota, count that against it before turning tabs on.

**Row preview.** A link to the record that opens a panel on the right first:

```php
$this->previewAction('show', '/admin/work-orders/{id}', 'action.show'),   // icon: 'eye' by default
```

A plain click shows the page's summary — the list, its page and its filters stay where they are —
and the panel's « Open » goes to the page. It stays a real link: a middle click or a modifier key
opens a new tab, and without JavaScript it is the page. The panel shows the fetched page's
`[data-preview]` element minus its `[data-preview-exclude]` regions (except what they mark
`[data-preview-keep]`), its `<main>` when it has none, never its scripts; the Stimulus controllers in
it connect as they would anywhere. The record page of jul6art/admin-bundle ≥ 1.35 marks its own:
header and actions, alerts, figures, steps and column — not the breadcrumb, the tabs, the content.
Escape, the backdrop or ✕ close it, and focus goes back to the row.

New keys of the `javascript` domain — the tabs' « All » reuses `datatable.filter.all`, the panel's
loader `datatable.dt.loading`:

```yaml
datatable:
    preview:
        title: 'Aperçu'                                   # the panel's heading
        open: 'Ouvrir la fiche'                           # its link to the page
        close: 'Fermer'                                   # the ✕ button's name
        error: "L'aperçu n'a pas pu être chargé."         # a page that failed to load
```

### The page-length list is a Select2 (since 2.13.1)

DataTables builds « Show 25 entries » as a native `<select>`, and the stylesheet only dressed it: in
a back office whose every list is a Select2, one native list stood above each table. The table now
hands it to `ui--select2` once it is built — no clear button, a length is always chosen —, and a
length set by the code (a saved view) refreshes what the widget shows.

Nothing to declare. A project that mounted Select2 on `.dt-length select` itself can drop it.

### Selecting from the cards (since 2.13.1)

Below 1024px the table gives way to cards, and its checkbox column went with it: a bulk action could
only be run from a desktop. A table with a bulk action now puts a box in each card's header, and
the header's « select all » above the list. Both write the selection the table's column writes, so
a row ticked on a phone is still ticked once the screen widens, and the bulk bar is the same.

No new key: the card's box reuses `datatable.bulk.select_row`, and the list's « select all » shows
`datatable.bulk.select_all` as its text.

Since 2.13.2 the bulk bar follows the screen below 1024px, fixed at its foot: it used to sit above the
first card, so a row ticked further down changed a count nobody could see. The card list keeps room
for it while it shows. Its `z-index` is 10 (since 2.13.3): above the cards, under the back office's
own layers — admin-bundle's menu opens at 20 —, the mobile filter sheet and the row preview.

### A short list opens without a search field (since 2.13.2)

Select2 puts a search field above every list it opens: the page-length list offered one to filter
four numbers. `ui--select2` now takes Select2's `minimumResultsForSearch` — below that many options,
no field:

```html
<select data-controller="ui--select2" data-ui--select2-minimum-results-for-search-value="8">
```

`0`, the default, keeps a field on every list, as before; a negative number never shows one. It is
ignored with a `url`: an autocomplete is a search. The table sets it on its own short lists — never
a field for the page lengths, one from eight bulk actions on.

Since 3.8.1 its filters follow the same rule: a static filter of the filter row, like the same filter in the mobile
sheet, opens with a field from eight options on (3.8.0 never gave it one, whatever its length); an `api` filter always
keeps its field. The threshold is `SEARCH_FIELD_THRESHOLD`, exported by `@jul6art/datatable-bundle/select2-config` with
`filterSearchThreshold(filterType)`.

### A Select2 inside its label opens alone (since 3.8.2)

A `<select>` written inside its `<label>` is a plain implicit label:

```html
<label class="form-field">
    <span class="form-label">Store in</span>
    <select name="location" data-controller="ui--select2">…</select>
</label>
```

Select2 draws its container right after the `<select>`, so inside the label too, and a label forwards a click on
anything inside it to its control: up to 3.8.1 a click on the widget also reached the hidden `<select>`, and the
browser opened its native list over the Select2. `ui--select2` now cancels that forwarding — a click in the widget is
left to Select2, a click on the label's own text opens the Select2. Nothing to change in the markup. The decision is
`labelClickOutcome(target, select, container)`, exported by `@jul6art/datatable-bundle/select2-config`.

### A Select2 is announced by its label (since 3.9.4)

Select2 hides the `<select>` from assistive technology and names the box that takes the focus by the text it shows:
up to 3.9.3 a screen reader heard « Contract » for a « Type » field, « 25 » for the page length, « To pay » for the
« Status » filter, and never the help, the error or the invalid state the form theme ties to the `<select>`.

Every Select2 the bundle draws — `ui--select2` (forms, the page length, the bulk picker), the filter row, the mobile
sheet — now names its box by its label, then its value (« Type Contract », « Show 25 entries », « Status To pay »),
and carries the `<select>`'s `aria-describedby`, `aria-invalid` and `required`. The label is the `<select>`'s own
`<label>`, else its `aria-label`, else the words of a `<label>` that wraps it. Nothing to change in the markup: a form
field rendered with its label is announced by it. A filter is named by its placeholder; the date-range button by its
column too, and the mobile sheet ties each label to its field. Since 3.9.5 the action list of the bulk bar is named
by `datatable.bulk.choose`, and a bulk picker without a `label` by its prompt.

A Select2 the project initialises itself takes the same treatment, right after it is drawn:

```js
import { labelSelect2 } from '@jul6art/datatable-bundle/select2-config';

$(select).select2({ /* … */ });
labelSelect2(select);
```

Call it again when the field's state changes after the first draw (an error shown by the script, a help that
appears): a description hidden to the eye (`hidden`) is left out until it is shown.

The same version gives every Select2 and the mobile sheet 44 px under a finger (below `lg` or on a touch screen —
the box, an option of the list, its search field, the sheet's buttons and date fields); the desktop does not move.

Quality assurance
-----------------

```shell
composer qa            # cs-check + rector-check + twigcs + phpstan (level max) + phpunit
```

Run `composer qa`, not the single tool you have in mind: the CI's "Coding standards" job runs
Rector and twigcs too, and its `lowest deps` job installs the minimum of every constraint —
which is where this ecosystem has repeatedly found what a local run could not.

License
-------

The Datatable bundle is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).

&copy; 2027 [jul6art](https://devinthehood.com)
