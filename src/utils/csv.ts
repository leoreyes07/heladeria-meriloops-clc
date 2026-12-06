export type CsvCellValue = string | number | boolean | null | undefined;

// OWASP CSV / Formula Injection trigger characters:
// leading '=', '+', '-', '@', tab (0x09), or carriage return (0x0D),
// including formula triggers preceded by whitespace.
const FORMULA_TRIGGER_REGEX = /^[\t\r]|^\s*[=+\-@]/;

// RFC 4180 characters requiring field quoting.
const RFC4180_SPECIAL_REGEX = /[",\r\n]/;

/**
 * Escapes a single CSV cell per RFC 4180 and neutralizes spreadsheet formula injection.
 * Finite numbers are preserved as unquoted numeric literals so negative numbers stay numeric.
 */
export function escapeCsvCell(value: CsvCellValue): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }

  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }

  const neutralized = FORMULA_TRIGGER_REGEX.test(value) ? `'${value}` : value;

  if (RFC4180_SPECIAL_REGEX.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }

  return neutralized;
}

/**
 * Builds an RFC 4180 CSV string with CRLF line endings from headers and rows.
 */
export function buildCsv(
  headers: readonly CsvCellValue[],
  rows: readonly (readonly CsvCellValue[])[]
): string {
  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
}

/**
 * Triggers a browser CSV file download using a UTF-8 BOM Blob URL.
 */
export function downloadCsv(
  filename: string,
  headers: readonly CsvCellValue[],
  rows: readonly (readonly CsvCellValue[])[]
): void {
  const csvContent = buildCsv(headers, rows);
  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
