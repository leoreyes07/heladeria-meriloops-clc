import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { escapeCsvCell, buildCsv, downloadCsv } from './csv.ts';

describe('escapeCsvCell', () => {
  it('leaves plain strings untouched', () => {
    assert.equal(escapeCsvCell('Vanilla Bean'), 'Vanilla Bean');
    assert.equal(escapeCsvCell('Colorante #40'), 'Colorante #40');
  });

  it('handles null, undefined, booleans, and finite/non-finite numbers', () => {
    assert.equal(escapeCsvCell(null), '');
    assert.equal(escapeCsvCell(undefined), '');
    assert.equal(escapeCsvCell(true), 'true');
    assert.equal(escapeCsvCell(false), 'false');
    assert.equal(escapeCsvCell(0), '0');
    assert.equal(escapeCsvCell(12.5), '12.5');
    assert.equal(escapeCsvCell(-2.75), '-2.75');
    assert.equal(escapeCsvCell(Number.NaN), '');
    assert.equal(escapeCsvCell(Number.POSITIVE_INFINITY), '');
  });

  it('quotes fields with commas, double quotes, or line breaks per RFC 4180', () => {
    assert.equal(escapeCsvCell('$12,450.80'), '"$12,450.80"');
    assert.equal(escapeCsvCell('Leche "Premium"'), '"Leche ""Premium"""');
    assert.equal(escapeCsvCell('Line 1\nLine 2'), '"Line 1\nLine 2"');
    assert.equal(escapeCsvCell('Line 1\r\nLine 2'), '"Line 1\r\nLine 2"');
  });

  it('neutralizes spreadsheet formula injection triggers with a leading single quote', () => {
    assert.equal(escapeCsvCell("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0");
    assert.equal(escapeCsvCell('+4.2% YoY'), "'+4.2% YoY");
    assert.equal(escapeCsvCell('-2+3'), "'-2+3");
    assert.equal(escapeCsvCell('@SUM(1+1)'), "'@SUM(1+1)");
    assert.equal(escapeCsvCell('\t=1+1'), "'\t=1+1");
    assert.equal(escapeCsvCell('\r=1+1'), '"\'\r=1+1"');
    assert.equal(escapeCsvCell('  =1+1'), "'  =1+1");
  });

  it('both neutralizes formula triggers and escapes RFC 4180 special characters', () => {
    assert.equal(
      escapeCsvCell('=HYPERLINK("http://evil.com","click")'),
      '"\'=HYPERLINK(""http://evil.com"",""click"")"'
    );
  });
});

describe('buildCsv', () => {
  it('escapes headers and rows and joins lines with CRLF', () => {
    const csv = buildCsv(
      ['Name', 'Price', 'Note'],
      [
        ['=Evil "Flavor"', '$12,450.80', '+4.2% YoY'],
        ['Vainilla', -1.5, 'OK'],
      ]
    );

    assert.equal(
      csv,
      [
        'Name,Price,Note',
        '"\'=Evil ""Flavor""","$12,450.80",\'+4.2% YoY',
        'Vainilla,-1.5,OK',
      ].join('\r\n')
    );
  });
});

describe('downloadCsv', () => {
  it('creates a UTF-8 BOM CSV Blob, triggers anchor download, and revokes the object URL', async () => {
    let capturedBlob: Blob | null = null;
    let appendedEl: Record<string, unknown> | null = null;
    let removedEl: Record<string, unknown> | null = null;
    let clicked = false;
    let revokedUrl: string | null = null;
    const attributes: Record<string, string> = {};

    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    const originalDocument = globalThis.document;

    URL.createObjectURL = (obj: Blob | MediaSource) => {
      capturedBlob = obj as Blob;
      return 'blob:mock-csv-url';
    };
    URL.revokeObjectURL = (url: string) => {
      revokedUrl = url;
    };

    const fakeLink = {
      setAttribute(name: string, value: string) {
        attributes[name] = value;
      },
      click() {
        clicked = true;
      },
    };

    (globalThis as unknown as { document: unknown }).document = {
      createElement(tag: string) {
        assert.equal(tag, 'a');
        return fakeLink;
      },
      body: {
        appendChild(el: Record<string, unknown>) {
          appendedEl = el;
        },
        removeChild(el: Record<string, unknown>) {
          removedEl = el;
        },
      },
    };

    try {
      downloadCsv('report.csv', ['Metric', 'Value'], [['=Cost', '$1,000']]);

      assert.ok(capturedBlob !== null);
      assert.equal((capturedBlob as Blob).type, 'text/csv;charset=utf-8;');
      const bytes = new Uint8Array(await (capturedBlob as Blob).arrayBuffer());
      assert.deepEqual(Array.from(bytes.slice(0, 3)), [0xef, 0xbb, 0xbf]);
      const text = await (capturedBlob as Blob).text();
      assert.equal(text, 'Metric,Value\r\n\'=Cost,"$1,000"');

      assert.equal(attributes.href, 'blob:mock-csv-url');
      assert.equal(attributes.download, 'report.csv');
      assert.equal(appendedEl, fakeLink);
      assert.equal(clicked, true);
      assert.equal(removedEl, fakeLink);

      await new Promise((resolve) => setTimeout(resolve, 10));
      assert.equal(revokedUrl, 'blob:mock-csv-url');
    } finally {
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
      (globalThis as unknown as { document: unknown }).document = originalDocument;
    }
  });
});
