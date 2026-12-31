'use client';

import { ChangeEvent, useRef, useState } from 'react';
import { StockEntry } from '@/controllers/useUploadController';

interface GroceryItem {
  id?: string;
  item_code?: string | null;
  category: string;
  name?: string | null;
  unit: string;
}

interface BulkCsvImportBarProps {
  date: string;
  groupedItems: Record<string, GroceryItem[]>;
  entries: Record<string, StockEntry>;
  isDateLocked: boolean;
  fetchingExisting: boolean;
  handleFieldChange: (itemId: string, field: keyof StockEntry, value: string) => void;
  onCategoriesImported: (categories: Record<string, boolean>) => void;
}

const escapeCsv = (val: string | number) => {
  const str = String(val ?? '');
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

const parseCsvLine = (line: string, delimiter = ','): string[] => {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
};

export function BulkCsvImportBar({
  date,
  groupedItems,
  entries,
  isDateLocked,
  fetchingExisting,
  handleFieldChange,
  onCategoriesImported,
}: BulkCsvImportBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
    unmatched?: string[];
  } | null>(null);

  const handleDownloadTemplate = () => {
    const headers = ['Item Code', 'Category', 'Item', 'Unit', 'Supplier', 'Price / Unit', 'Qty'];
    const lines = [headers.join(',')];

    for (const [categoryName, categoryItems] of Object.entries(groupedItems)) {
      for (const item of categoryItems) {
        const existing = item.id ? entries[item.id] : undefined;
        lines.push(
          [
            item.item_code || '',
            categoryName,
            item.name || categoryName,
            item.unit || '',
            existing?.supplier || '',
            existing?.unitPrice || '',
            existing?.quantity || '',
          ]
            .map(escapeCsv)
            .join(',')
        );
      }
    }

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stock-template-${date || 'export'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const nonEmptyLines = text
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .filter((line) => line.trim().length > 0 && !/^_+[,;]*$/.test(line.trim()));

      if (nonEmptyLines.length < 2) throw new Error('Empty file');

      const sampleLine = nonEmptyLines.slice(0, 5).join('\n');
      const delimiter =
        (sampleLine.match(/;/g)?.length ?? 0) > (sampleLine.match(/,/g)?.length ?? 0) ? ';' : ',';

      const rows = nonEmptyLines.map((line) => parseCsvLine(line, delimiter));

      // Locate the header row dynamically (supports both ERP report and standard template)
      const headerRowIndex = rows.findIndex((row) => {
        const lower = row.map((c) => c.toLowerCase());
        return (
          (lower.includes('code') || lower.includes('item code') || lower.includes('item_code')) &&
          (lower.includes('quantity') || lower.includes('qty'))
        );
      });

      if (headerRowIndex === -1) {
        setStatus({
          type: 'error',
          text: `Could not find header row (Code, Description, Quantity, Rate) in "${file.name}".`,
        });
        return;
      }

      const headers = rows[headerRowIndex].map((h) => h.toLowerCase());

      // Build lookup maps by Item Code (primary) and normalized Description/Name (fallback)
      const byCode = new Map<string, { id: string; category: string }>();
      const byName = new Map<string, { id: string; category: string }>();
      const normalizeText = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

      for (const [categoryName, categoryItems] of Object.entries(groupedItems)) {
        for (const item of categoryItems) {
          if (!item.id) continue;
          if (item.item_code) {
            byCode.set(item.item_code.trim().toLowerCase(), { id: item.id, category: categoryName });
          }
          const label = normalizeText(item.name || item.category || '');
          if (label) {
            byName.set(label, { id: item.id, category: categoryName });
          }
        }
      }

      let matchedCount = 0;
      const unmatchedItems: string[] = [];
      const categoriesToOpen: Record<string, boolean> = {};

      for (let r = headerRowIndex + 1; r < rows.length; r++) {
        const norm: Record<string, string> = {};
        headers.forEach((h, idx) => {
          if (h) norm[h] = (rows[r][idx] || '').trim();
        });

        const code = norm['code'] || norm['item code'] || norm['item_code'] || '';
        const itemName =
          norm['description'] || norm['item'] || norm['item / sub-type'] || norm['name'] || '';
        const supplier = norm['supplier'] || '';
        const unitPrice =
          norm['rate'] || norm['price / unit'] || norm['unit price'] || norm['price'] || '';
        const quantity = norm['quantity'] || norm['qty'] || '';
        const totalValue = norm['value'] || norm['total price'] || norm['total'] || '';

        // Skip separator lines, Group Total, Grand Total, and Category group header rows (no Qty/Rate)
        const lowerDesc = itemName.toLowerCase();
        if (lowerDesc === 'group total' || lowerDesc === 'grand total') continue;
        if (!supplier && !unitPrice && !quantity && !totalValue) continue;

        const target =
          (code ? byCode.get(code.toLowerCase()) : undefined) ||
          (itemName ? byName.get(normalizeText(itemName)) : undefined);

        if (!target) {
          unmatchedItems.push(code ? `${code} (${itemName})` : itemName);
          continue;
        }

        // Populate form state only — user must still click "Save & View Report" to commit to DB
        if (supplier) handleFieldChange(target.id, 'supplier', supplier);
        if (unitPrice) handleFieldChange(target.id, 'unitPrice', unitPrice);
        if (quantity) handleFieldChange(target.id, 'quantity', quantity);
        if (!unitPrice && totalValue) handleFieldChange(target.id, 'totalPrice', totalValue);

        categoriesToOpen[target.category] = true;
        matchedCount += 1;
      }

      if (matchedCount > 0) {
        onCategoriesImported(categoriesToOpen);
        setStatus({
          type: unmatchedItems.length > 0 ? 'warning' : 'success',
          text:
            unmatchedItems.length > 0
              ? `Loaded ${matchedCount} items into the form (${unmatchedItems.length} CSV codes not found in your Grocery List). Review below and click Save & View Report.`
              : `Loaded ${matchedCount} items into the form from "${file.name}". Review values below and click Save & View Report.`,
          unmatched: unmatchedItems,
        });
      } else {
        setStatus({
          type: 'error',
          text: `No matching item codes found in "${file.name}". Ensure your Grocery List has matching Item Codes (e.g., 101001, 102004).`,
          unmatched: unmatchedItems.slice(0, 15),
        });
      }
    } catch {
      setStatus({
        type: 'error',
        text: 'Could not read the CSV file. Please verify the file is a valid .csv export.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <>
      <div className="mb-4 bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 px-4 py-3 rounded-xl shadow flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-xs text-gray-600 dark:text-gray-300">
          <span className="font-semibold text-gray-800 dark:text-white">Bulk Excel / CSV Entry:</span>{' '}
          Upload your ERP stock report (<code className="font-mono">Code, Description, Quantity, Rate</code>) or template <code className="font-mono">.csv</code>.
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-neutral-700 bg-gray-50 dark:bg-neutral-800 hover:bg-gray-100 dark:hover:bg-neutral-700 text-xs font-semibold text-gray-700 dark:text-gray-200 transition cursor-pointer"
          >
            ↓ Download Template
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            type="button"
            disabled={isDateLocked || fetchingExisting}
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 dark:disabled:bg-neutral-700 text-white text-xs font-semibold transition cursor-pointer"
          >
            ↑ Upload Excel (CSV)
          </button>
        </div>
      </div>

      {status && (
        <div
          className={`mb-4 px-4 py-3 rounded-xl border text-xs space-y-1.5 ${
            status.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
              : status.type === 'warning'
              ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
              : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <span>{status.text}</span>
            <button
              type="button"
              onClick={() => setStatus(null)}
              className="font-bold hover:opacity-75 cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>

          {status.unmatched && status.unmatched.length > 0 && (
            <details className="pt-1">
              <summary className="cursor-pointer font-semibold underline">
                View {status.unmatched.length} skipped/unmatched item codes
              </summary>
              <p className="mt-1 font-mono text-[11px] opacity-90 break-words">
                {status.unmatched.join(', ')}
              </p>
            </details>
          )}
        </div>
      )}
    </>
  );
}
