<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;

/**
 * A row no bulk action applies to cannot be ticked (3.6.2) — in the table and on the cards, and « select all » leaves
 * it out. The rule itself is `services/bulk-selectable.js`, tested by `Tests/js/bulk-selectable.test.mjs`; this case
 * holds that the controller uses it on both surfaces.
 */
#[CoversNothing]
final class BulkSelectableSourceTest extends TestCase
{
    public function testBothBoxesAskTheRuleAndSelectAllSkipsTheDisabledOnes(): void
    {
        $source = self::source();

        self::assertStringContainsString("import { isBulkSelectable } from '../services/bulk-selectable.js';", $source);
        self::assertSame(2, substr_count($source, "\${this._isBulkSelectable(row) ? '' : ' disabled'}"), 'La case du tableau ET celle de la carte demandent la règle.');
        self::assertStringContainsString("querySelectorAll('.dt-bulk-select-row:not(:disabled)')", $source, '« Tout sélectionner » cocherait une ligne inapplicable.');
        self::assertStringContainsString("querySelectorAll('.dt-card-select:not(:disabled)')", $source);
        self::assertStringContainsString('querySelectorAll(`${row}:not(:disabled)`)', $source, 'Une case désactivée empêcherait « tout » d\'être atteint.');
    }

    private static function source(): string
    {
        return (string) file_get_contents(\dirname(__DIR__, 2).'/assets/controllers/datatable_controller.js');
    }
}
