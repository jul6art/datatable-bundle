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
