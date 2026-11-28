/**
 * Shared client-side download, CSV/JSON serialization, and bulk-selection helpers.
 */
export function downloadFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeCsvCell(val) {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportItemsCsv(filename, columns, items) {
  const headerLine = columns.map((c) => escapeCsvCell(c.header)).join(',');
  const rows = items.map((item) =>
    columns.map((c) => escapeCsvCell(typeof c.accessor === 'function' ? c.accessor(item) : item[c.accessor])).join(',')
  );
  downloadFile(filename, [headerLine, ...rows].join('\r\n'), 'text/csv;charset=utf-8');
}

export function exportItemsJson(filename, items) {
  downloadFile(filename, JSON.stringify(items, null, 2), 'application/json;charset=utf-8');
}

export function toggleIdInArray(selectedIds, id) {
  return selectedIds.includes(id)
    ? selectedIds.filter((x) => x !== id)
    : [...selectedIds, id];
}
