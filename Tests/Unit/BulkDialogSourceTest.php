<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;

/**
 * The bulk confirmation dialog (3.6): its picker was a native `<select>`, and every bulk dialog showed the warning
 * triangle — filing twenty boxes looked like deleting them.
 *
 * ## Why source guards, and Node for the rest
 *
 * This bundle ships no browser runner (see `Select2ClearSourceTest`). The two pieces that need no DOM — the dialog's
 * icon and its picker — live in `assets/services/confirm-dialog.js` and are tested with Node (`Tests/js/`), run here
 * when a `node` binary is on the PATH. The wiring is pinned in the controller.
 */
#[CoversNothing]
final class BulkDialogSourceTest extends TestCase
{
    public function testTheBulkDialogTakesItsIconAndItsPickerFromTheService(): void
    {
        $source = self::file('assets/controllers/datatable_controller.js');

        self::assertStringContainsString("import { bulkInputMarkup, confirmDialogIcon, markBulkInputInvalid, wireConfirmDialog } from '../services/confirm-dialog.js';", $source);
        // Un choix vide dit ce qui manque (3.8) : le refus passe par le service, qui pose le message et l'état.
        self::assertStringContainsString('markBulkInputInvalid(field, true);', $source, 'Le refus d\'un choix vide ne dit plus ce qui manque.');
        self::assertStringContainsString('markBulkInputInvalid(event.target, false);', $source, 'Le message ne part plus quand un choix est fait.');
        self::assertStringContainsString('${confirmDialogIcon(variant, icon)}', $source, 'Le dialogue de masse dessine encore son icône lui-même.');
        self::assertStringContainsString("return bulkInputMarkup(input, this.t('datatable.bulk.choose'));", $source);
        self::assertStringContainsString("icon:    action.icon ? this.getFaIcon(action.icon) : '',", $source, 'L\'icône de l\'action n\'atteint pas le dialogue.');
    }

    public function testTheNodeTestsPass(): void
    {
        $node = trim((string) shell_exec('command -v node 2>/dev/null'));
        if ('' === $node) {
            self::markTestSkipped('No node binary on the PATH: Tests/js/ is not run.');
        }

        $files = glob(__DIR__.'/../js/*.test.mjs') ?: [];
        self::assertNotEmpty($files);

        exec(escapeshellarg($node).' --test '.implode(' ', array_map(escapeshellarg(...), $files)).' 2>&1', $output, $status);
        self::assertSame(0, $status, implode("\n", $output));
    }

    private static function file(string $path): string
    {
        $contents = file_get_contents(\dirname(__DIR__, 2).'/'.$path);
        self::assertIsString($contents);

        return $contents;
    }
}
