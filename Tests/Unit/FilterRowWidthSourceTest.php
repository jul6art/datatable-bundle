<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;

/**
 * ⚠️ **A table never runs out of its card** (3.7). Reported by a cegeta audit on 2026-12-07: at 1,280 px a table of
 * eight columns was 1,008 px wide in a 942 px card, its actions column scrolled out of view, and Responsive hid
 * nothing. Two causes, both measured in a browser:
 *
 * - Responsive sizes the columns on a CLONE of the header row and the body rows. The filter row is appended after
 *   initialisation and is not in that clone, so a date-range filter of 157 px widened its column without Responsive
 *   knowing. The filters now take their column's width and add none of their own (`width: 0; min-width: 100%`); the
 *   floor they need to stay legible sits on the column TITLE, which Responsive does measure.
 * - Responsive compares the columns with the width of `.dt-container`; the table row of the layout took 2 × 16 px off
 *   that width (`.dt-layout-row` is `px-4`). The table row is now flush, so the table gets exactly what is measured.
 *
 * A source guard: this bundle ships no browser runner. The widths themselves were measured in Chromium on seven
 * tables of cegeta at 1,100, 1,280, 1,440 and 1,920 px.
 */
#[CoversNothing]
final class FilterRowWidthSourceTest extends TestCase
{
    public function testTheTableRowOfTheLayoutIsFlush(): void
    {
        self::assertMatchesRegularExpression(
            '/\.dt-layout-row\.dt-layout-table \{\s*@apply px-0;/',
            self::file('assets/styles/datatable.css'),
            'La rangée de la table garde son retrait : Responsive mesure 32 px de plus que la place de la table.',
        );
    }

    public function testAFilterAddsNoWidthOfItsOwnToItsColumn(): void
    {
        self::assertMatchesRegularExpression(
            '/\.dt-filter-row th > \.dt-filter-daterange,\s*\.dt-filter-row th > \.select2-container \{\s*width: 0 !important;\s*min-width: 100%;/',
            self::file('assets/styles/datatable.css'),
            'Un filtre élargit encore sa colonne, sans que Responsive le sache.',
        );
    }

    public function testTheFloorOfAFilteredColumnSitsOnItsTitle(): void
    {
        self::assertMatchesRegularExpression(
            '/table\.dataTable thead th\.dt-column--filtered \.dt-column-header \{\s*min-width: 7rem;/',
            self::file('assets/styles/datatable.css'),
            'Une colonne filtrée n\'a plus de largeur minimale mesurable : ses filtres deviennent illisibles.',
        );

        $controller = self::file('assets/controllers/datatable_controller.js');
        self::assertStringContainsString("classList.toggle('dt-column--filtered'", $controller, 'Le contrôleur ne marque plus le titre des colonnes filtrées.');
        self::assertMatchesRegularExpression('/_markFilteredColumns\(\)[\s\S]{0,1200}responsive\??\.recalc\(\)/', $controller, 'Responsive n\'est plus recalculé une fois les colonnes filtrées marquées.');
    }

    /**
     * DataTables only watches its container when the table has a `width` attribute or scrolls, and the controller sets
     * `autoWidth: false`: narrowed from 1,440 to 1,280 px without a reload, a table kept every column and ran out of
     * its card (1,124 px in 974) until `responsive.recalc()` was called. The controller watches the container itself.
     */
    public function testResponsiveIsToldWhenTheTablesRoomChanges(): void
    {
        $controller = self::file('assets/controllers/datatable_controller.js');

        self::assertMatchesRegularExpression('/this\._containerObserver = new ResizeObserver\([\s\S]{0,800}responsive\?\.recalc\(\)/', $controller, 'Rien ne prévient Responsive quand la place de la table change.');
        self::assertStringContainsString('this._containerObserver.observe(this.dataTable.table().container())', $controller);
        self::assertMatchesRegularExpression('/disconnect\(\) \{[\s\S]{0,2000}this\._containerObserver\?\.disconnect\(\)/', $controller, 'L\'observateur survit au contrôleur.');

        // ⚠️ Building the table wraps the `<table>`, so Stimulus disconnects then reconnects the controller: the
        // reconnection must install the watchers again — the window listener died there too, before 3.7.
        self::assertMatchesRegularExpression(
            '/if \(this\.element\.dataset\.datatableInitialized\) \{[^}]*this\._installResizeWatchers\(\);/',
            $controller,
            'La reconnexion qui suit la construction de la table ne réinstalle pas la surveillance de sa largeur.',
        );
    }

    public function testAnEmptySelectFilterReservesRoomForItsArrowOnly(): void
    {
        self::assertMatchesRegularExpression(
            '/\.dt-filter-row \.select2-container--default \.select2-selection--single:not\(:has\(\.select2-selection__clear\)\) \.select2-selection__rendered \{\s*padding-right: 1\.75rem;/',
            self::file('assets/styles/select2.css'),
            'Un filtre vide réserve encore la place d\'un bouton d\'effacement absent : son libellé se coupe.',
        );
    }

    private static function file(string $path): string
    {
        $contents = file_get_contents(\dirname(__DIR__, 2).'/'.$path);
        self::assertIsString($contents);

        return $contents;
    }
}
