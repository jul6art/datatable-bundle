<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;

/**
 * A Select2 is announced by its label, then its value, with the help and the error of its field (devinthedocs,
 * 2026-12-16): Select2 named its box by the value alone — « Contract » for « Type », « 25 » for the page length — and
 * the `aria-describedby` and `aria-invalid` of the hidden `<select>` reached nobody. The behaviour is `labelSelect2()`
 * of `select2-config.js` (its decisions tested by `Tests/js/select2-aria.test.mjs`); this case holds that every Select2
 * the bundle draws calls it, and that every filter has a name to give.
 */
#[CoversNothing]
final class Select2NameSourceTest extends TestCase
{
    public function testTheFieldControllerNamesItsSelect2(): void
    {
        $source = self::source('controllers/select2_controller.js');

        self::assertStringContainsString('labelSelect2, liveFormParams, resolveOrderKey } from \'../select2-config\';', $source);
        self::assertMatchesRegularExpression('/\$el\.select2\(config\);\s*labelSelect2\(this\.element\);/', $source, 'Les formulaires, la taille de page, le sélecteur groupé.');
    }

    public function testEveryFilterSelect2OfTheTableIsNamed(): void
    {
        $source = self::source('controllers/datatable_controller.js');

        self::assertStringContainsString('labelSelect2, resolveOrderKey } from \'../select2-config\';', $source);
        self::assertSame(3, substr_count($source, 'labelSelect2(select);'), 'La ligne de filtres et les deux sortes de filtres du volet.');
        self::assertMatchesRegularExpression('/\$\(select\)\.select2\(config\);\s*labelSelect2\(select\);/', $source);
        self::assertSame(substr_count($source, '$(select).select2({') + 1, substr_count($source, 'labelSelect2(select);'), 'Un montage sans nom de plus.');
    }

    public function testAFilterCarriesItsName(): void
    {
        $source = self::source('controllers/datatable_controller.js');

        self::assertMatchesRegularExpression('/select\.className = \'dt-filter-select\';\s*(?:\/\/[^\n]*\n\s*)*if \(config\.placeholder\) \{\s*select\.setAttribute\(\'aria-label\', config\.placeholder\);/', $source);
        self::assertMatchesRegularExpression('/select\.id = fieldId;\s*label\.htmlFor = fieldId;/', $source, 'Le libellé du volet est relié à son champ.');
        self::assertStringContainsString("wrapper.setAttribute('aria-labelledby', label.id);", $source);
        self::assertStringContainsString("fromInput.setAttribute('aria-label', this.t('datatable.daterange.from'));", $source);
        self::assertStringContainsString("toInput.setAttribute('aria-label', this.t('datatable.daterange.to'));", $source);
        self::assertMatchesRegularExpression('/name\.className = \'dt-filter-daterange__name\';\s*name\.textContent = config\.placeholder;/', $source, 'Le bouton de dates dit sa colonne.');
        self::assertStringContainsString("field.setAttribute('aria-labelledby', name.id + ' ' + label.id);", $source, 'Deux morceaux séparés : lu depuis le contenu, le nom collait à la plage.');
    }

    public function testTheBulkBarNamesItsActionList(): void
    {
        // 3.9.5 : la liste des actions de la barre groupée se lisait « Ranger » — l'action seule, sans dire ce qu'elle est.
        self::assertMatchesRegularExpression('/<select class="dt-bulk-bar__select"\s*aria-label="\$\{this\._escAttr\(this\.t\(\'datatable\.bulk\.choose\'\)\)\}"\s*data-bulk-select\s*data-controller="ui--select2"/', self::source('controllers/datatable_controller.js'));
    }

    public function testTheBulkPickerTellsItsStateWhereTheFocusIs(): void
    {
        $source = self::source('services/confirm-dialog.js');

        self::assertStringContainsString("import { labelSelect2 } from '../select2-config.js';", $source);
        self::assertMatchesRegularExpression('/message\.hidden = false;\s*\}\s*labelSelect2\(field\);\s*shown\.focus\?\.\(\);/', $source, 'L\'état d\'abord, puis le focus : il est annoncé en arrivant.');
        self::assertMatchesRegularExpression('/message\.hidden = true;\s*\}\s*labelSelect2\(field\);\s*\}/', $source);
    }

    public function testTheHiddenNamesAreHiddenToTheEyeOnly(): void
    {
        self::assertMatchesRegularExpression('/\.dt-select2-name \{\s*@apply sr-only;\s*\}/', self::style('select2.css'));
        self::assertMatchesRegularExpression('/\.dt-filter-daterange__name \{\s*@apply sr-only;\s*\}/', self::style('datatable.css'));
    }

    private static function source(string $file): string
    {
        return (string) file_get_contents(\dirname(__DIR__, 2).'/assets/'.$file);
    }

    private static function style(string $file): string
    {
        return (string) file_get_contents(\dirname(__DIR__, 2).'/assets/styles/'.$file);
    }
}
