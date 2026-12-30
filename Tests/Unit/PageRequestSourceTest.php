<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;

/**
 * The table asks for its rows itself: DataTables 3.1 writes its own `Accept` over the one it is given, and API Platform
 * then answers without a total — an empty table, and nothing in the console (cegeta, 2026-12-30). The address is
 * `services/page-url.js`, tested by `Tests/js/page-url.test.mjs`; this case holds that the controller sends the request
 * with its own headers, and cancels the one before it.
 */
#[CoversNothing]
final class PageRequestSourceTest extends TestCase
{
    public function testTheControllerSendsTheRequest(): void
    {
        $source = (string) file_get_contents(\dirname(__DIR__, 2).'/assets/controllers/datatable_controller.js');

        self::assertStringContainsString('ajax: (request, callback) => this._fetchPage(request, callback),', $source);
        self::assertStringNotContainsString('url: this.apiUrlValue', $source, 'Never the request of DataTables.');
        self::assertMatchesRegularExpression('/async _fetchPage\(.*?this\._pageRequest\?\.abort\(\);.*?headers: \{ \.\.\.this\._apiHeaders\(\).*?if \(current\.signal\.aborted\) return;/s', $source);
        self::assertStringContainsString("'Accept': 'application/ld+json'", $source);
    }
}
