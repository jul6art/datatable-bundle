<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;

/**
 * Both confirmation dialogs are dialogs (devinthedocs, 2026-12-15): Escape closed nothing, a click on the text gave the
 * focus back to the page behind, and neither had a role. The behaviour is `wireConfirmDialog()` of
 * `services/confirm-dialog.js` (its keys tested by `Tests/js/confirm-dialog.test.mjs`); this case holds that `ui--modal`
 * and the bulk dialog call it once in the document, and release it on every way out.
 */
#[CoversNothing]
final class ConfirmDialogSourceTest extends TestCase
{
    public function testTheRowConfirmationIsADialog(): void
    {
        $source = self::source('modal_controller.js');

        self::assertStringContainsString("import { wireConfirmDialog } from '../services/confirm-dialog.js';", $source);
        self::assertStringContainsString(' data-dialog>', $source);
        self::assertMatchesRegularExpression('/document\.body\.appendChild\(overlay\);\s*release = wireConfirmDialog\(overlay, \{ onCancel: close \}\);/', $source, 'Dans le document d\'abord : le focus ne se pose pas hors de lui.');
        self::assertMatchesRegularExpression('/const close = \(\) => \{\s*release\(\);\s*overlay\.remove\(\);/', $source);
    }

    public function testTheBulkConfirmationIsADialog(): void
    {
        $source = self::source('datatable_controller.js');

        self::assertStringContainsString('markBulkInputInvalid, wireConfirmDialog } from \'../services/confirm-dialog.js\';', $source);
        self::assertStringContainsString('max-w-md p-6 border border-slate-200 dark:border-slate-700" data-dialog>', $source);
        self::assertStringContainsString('mb-1" data-title>', $source);
        self::assertStringContainsString('dark:text-slate-400" data-message>', $source);
        self::assertMatchesRegularExpression('/document\.body\.appendChild\(overlay\);\s*release = wireConfirmDialog\(overlay, \{ onCancel: \(\) => close\(onCancel\) \}\);/', $source, 'Échap annule : jamais onConfirm.');
        self::assertMatchesRegularExpression('/const close = \(cb, arg\) => \{\s*release\(\);\s*overlay\.remove\(\);/', $source);
    }

    public function testTheDialogListensOnItsOverlayAndGivesTheFocusBack(): void
    {
        $source = self::source('../services/confirm-dialog.js');

        self::assertStringContainsString("panel.setAttribute('role', 'dialog');", $source);
        self::assertStringContainsString("panel.setAttribute('aria-modal', 'true');", $source);
        self::assertStringContainsString("overlay.addEventListener('keydown', onKeydown);", $source, 'Pas sur le document : l\'Échap d\'un Select2 ouvert ferme sa liste, pas la boîte.');
        self::assertStringContainsString('opener.focus();', $source);
    }

    private static function source(string $file): string
    {
        return (string) file_get_contents(\dirname(__DIR__, 2).'/assets/controllers/'.$file);
    }
}
