<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;

/**
 * A search or a filter that matches nothing says « No matching records », not « No data available » (devinthedocs,
 * 2026-12-15): the API's total is already filtered, so DataTables always wrote `emptyTable`. The rule is
 * `services/empty-message.js`, tested by `Tests/js/empty-message.test.mjs`; this case holds that the controller uses
 * it in the table and on the cards.
 */
#[CoversNothing]
final class EmptyMessageSourceTest extends TestCase
{
    public function testTheTableAndTheCardsAskTheRule(): void
    {
        $source = (string) file_get_contents(\dirname(__DIR__, 2).'/assets/controllers/datatable_controller.js');

        self::assertStringContainsString("import { emptyMessageKey } from '../services/empty-message.js';", $source);
        self::assertMatchesRegularExpression('/onDraw\(\) \{.*?this\._emptyMessageKey = emptyMessageKey\(this\.dataTable\.search\(\), this\._activeFilters\);.*?this\._renderCards\(\);/s', $source, 'Avant les cartes, qui le lisent.');
        self::assertStringContainsString("querySelectorAll('tbody td.dt-empty')", $source, 'La cellule vide du tableau.');
        self::assertSame(2, substr_count($source, 'this._emptyMessage()'), 'La cellule du tableau et les cartes.');
        self::assertStringNotContainsString("<p>\${this._orEnglish(this.t('datatable.dt.empty_table')", $source, 'Plus de « Aucune donnée » écrit sans condition.');
    }
}
