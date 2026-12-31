'use client';

import { ChangeEvent, useRef, useState } from 'react';
import ExcelJS from 'exceljs';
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

const isNumeric = (val: string) => val !== '' && !Number.isNaN(Number(val.replace(/,/g, '')));
const cleanNumber = (val: string) => val.replace(/,/g, '').trim();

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
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleDownloadTemplate = async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Stock');

    sheet.addRow(['Code', 'Description', 'UOM', '', 'Quantity', 'Rate', 'Value']);
    sheet.getRow(1).font = { bold: true };

    for (const [categoryName, categoryItems] of Object.entries(groupedItems)) {
      for (const item of categoryItems) {
        const existing = item.id ? entries[item.id] : undefined;
        sheet.addRow([
          item.item_code || '',
          item.name || categoryName,
          item.unit || '',
          '',
          existing?.quantity ? Number(existing.quantity) : '',
          existing?.unitPrice ? Number(existing.unitPrice) : '',
          existing?.totalPrice ? Number(existing.totalPrice) : '',
        ]);
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stock-template-${date || 'export'}.xlsx`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const extractRowsFromFile = async (file: File): Promise<string[][]> => {
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (ext === 'csv' || ext === 'txt') {
      const text = await file.text();
      const lines = text
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .filter((l) => l.trim().length > 0);
      if (lines.length === 0) return [];
      const sample = lines.slice(0, 5).join('\n');
      const delimiter =
        (sample.match(/;/g)?.length ?? 0) > (sample.match(/,/g)?.length ?? 0) ? ';' : ',';
      return lines.map((l) => parseCsvLine(l, delimiter));
    }

    // Parse .xlsx / .xls via ExcelJS
    const buffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) return [];

    const rows: string[][] = [];
    sheet.eachRow({ includeEmpty: false }, (row) => {
      const cells: string[] = [];
      // ExcelJS row.values is 1-indexed
      const vals = Array.isArray(row.values) ? row.values.slice(1) : [];
      for (const v of vals) {
        if (v === null || v === undefined) {
          cells.push('');
        } else if (typeof v === 'object' && 'result' in v) {
          cells.push(String(v.result ?? '').trim());
        } else if (typeof v === 'object' && 'text' in v) {
          cells.push(String(v.text ?? '').trim());
        } else {
          cells.push(String(v).trim());
        }
      }
      rows.push(cells);
    });
    return rows;
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const rows = await extractRowsFromFile(file);

      // Build map of valid item_code -> { id, category }
      const byCode = new Map<string, { id: string; category: string }>();
      for (const [categoryName, categoryItems] of Object.entries(groupedItems)) {
        for (const item of categoryItems) {
          if (item.id && item.item_code) {
            byCode.set(item.item_code.trim().toLowerCase(), {
              id: item.id,
              category: categoryName,
            });
          }
        }
      }

      let matchedCount = 0;
      const categoriesToOpen: Record<string, boolean> = {};

      for (const row of rows) {
        // Ignore short rows or rows without a matching item_code in column 0
        if (row.length < 6) continue;
        const code = (row[0] || '').trim().toLowerCase();
        if (!code) continue;

        const target = byCode.get(code);
        if (!target) continue;

        let supplier = '';
        let quantity = '';
        let unitPrice = '';

        // Format A (ERP Report): [Code, Description, UOM, (blank), Quantity, Rate, Value]
        if (isNumeric(row[4] || '') || isNumeric(row[5] || '')) {
          quantity = isNumeric(row[4] || '') ? cleanNumber(row[4]) : '';
          unitPrice = isNumeric(row[5] || '') ? cleanNumber(row[5]) : '';
        }
        // Format B (7-col with Supplier): [Code, Category, Item, Unit, Supplier, Price/Unit, Qty]
        else if (row.length >= 7 && (isNumeric(row[5] || '') || isNumeric(row[6] || ''))) {
          supplier = (row[4] || '').trim();
          unitPrice = isNumeric(row[5] || '') ? cleanNumber(row[5]) : '';
          quantity = isNumeric(row[6] || '') ? cleanNumber(row[6]) : '';
        }

        if (!supplier && !unitPrice && !quantity) continue;

        // Update UI form state only (does NOT write to DB until user clicks Save)
        if (supplier) handleFieldChange(target.id, 'supplier', supplier);
        if (unitPrice) handleFieldChange(target.id, 'unitPrice', unitPrice);
        if (quantity) handleFieldChange(target.id, 'quantity', quantity);

        categoriesToOpen[target.category] = true;
        matchedCount += 1;
      }

      if (matchedCount > 0) {
        onCategoriesImported(categoriesToOpen);
        setStatus({
          type: 'success',
          text: `Loaded ${matchedCount} matching items from "${file.name}". Review the updated rows below and click Save & View Report.`,
        });
      } else {
        setStatus({
          type: 'error',
          text: `No matching item codes with valid Quantity/Rate found in "${file.name}".`,
        });
      }
    } catch {
      setStatus({
        type: 'error',
        text: 'Could not read the file. Please upload a valid .xlsx, .xls, or .csv file.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <>
      <div className="mb-4 bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 px-4 py-3 rounded-xl shadow flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-xs text-gray-600 dark:text-gray-300">
          <span className="font-semibold text-gray-800 dark:text-white">Bulk Excel Import:</span>{' '}
          Upload <code className="font-mono">.xlsx</code>, <code className="font-mono">.xls</code>, or <code className="font-mono">.csv</code> to fill matching item codes automatically.
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-neutral-700 bg-gray-50 dark:bg-neutral-800 hover:bg-gray-100 dark:hover:bg-neutral-700 text-xs font-semibold text-gray-700 dark:text-gray-200 transition cursor-pointer"
          >
            ↓ Download Template (.xlsx)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            type="button"
            disabled={isDateLocked || fetchingExisting}
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 dark:disabled:bg-neutral-700 text-white text-xs font-semibold transition cursor-pointer"
          >
            ↑ Upload Excel
          </button>
        </div>
      </div>

      {status && (
        <div
          className={`mb-4 px-4 py-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            status.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
          }`}
        >
          <span>{status.text}</span>
          <button
            type="button"
            onClick={() => setStatus(null)}
            className="font-bold hover:opacity-75 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}
