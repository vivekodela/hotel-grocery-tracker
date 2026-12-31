'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import ExcelJS from 'exceljs';
import { AuthService } from '@/services/AuthService';
import { BranchesCollection } from '@/models/collections/BranchesCollection';
import { GroceryItemsCollection } from '@/models/collections/GroceryItemsCollection';
import { DailyStockCollection } from '@/models/collections/DailyStockCollection';
import { Branch } from '@/models/entities/Branch';
import { GroceryItem } from '@/models/entities/GroceryItem';
import { DailyStock } from '@/models/entities/DailyStock';

export interface MonthOption {
  value: string; // YYYY-MM
  label: string; // e.g. Dec 2026
}

export function useReportsController() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
  const [dateMode, setDateMode] = useState<'month' | 'range'>('month');
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(1);
    return d.toLocaleDateString('en-CA');
  });
  const [endDate, setEndDate] = useState<string>(() => new Date().toLocaleDateString('en-CA'));
  const [generating, setGenerating] = useState(false);

  const past12Months = useMemo<MonthOption[]>(() => {
    const list: MonthOption[] = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
      list.push({ value, label });
    }
    return list;
  }, []);

  useEffect(() => {
    if (past12Months.length > 0 && selectedMonths.length === 0) {
      setSelectedMonths([past12Months[0].value]);
    }
  }, [past12Months, selectedMonths.length]);

  useEffect(() => {
    let active = true;

    async function init() {
      const session = await AuthService.getCurrentSession();
      if (!session || !active) return;

      const allowedIds = session.userRole?.branchIds ?? [];
      const allBranches = await BranchesCollection.getAll();
      if (!active) return;

      const filtered = session.isAdmin
        ? allBranches
        : allBranches.filter((b) => b.id && allowedIds.includes(b.id));

      setBranches(filtered);
      setSelectedBranchIds(filtered.map((b) => b.id!).filter(Boolean));
    }

    init();
    return () => {
      active = false;
    };
  }, []);

  const toggleBranch = (id: string) => {
    setSelectedBranchIds((prev) =>
      prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id]
    );
  };

  const toggleAllBranches = () => {
    setSelectedBranchIds((prev) =>
      prev.length === branches.length ? [] : branches.map((b) => b.id!).filter(Boolean)
    );
  };

  const toggleMonth = (val: string) => {
    setSelectedMonths((prev) =>
      prev.includes(val) ? prev.filter((m) => m !== val) : [...prev, val]
    );
  };

  const toggleAllMonths = () => {
    setSelectedMonths((prev) =>
      prev.length === past12Months.length ? [] : past12Months.map((m) => m.value)
    );
  };

  const fetchFilteredRecords = async (): Promise<{
    rows: DailyStock[];
    periodLabel: string;
    branchMap: Map<string, string>;
    itemMap: Map<string, GroceryItem>;
  }> => {
    const branchMap = new Map<string, string>(
      branches.filter((b) => b.id).map((b) => [b.id!, b.name])
    );

    let minDate = startDate;
    let maxDate = endDate;
    let periodLabel = `${startDate} to ${endDate}`;

    if (dateMode === 'month') {
      const sorted = [...selectedMonths].sort();
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const [ly, lm] = last.split('-').map(Number);
      const lastDay = new Date(ly, lm, 0).getDate();
      minDate = `${first}-01`;
      maxDate = `${last}-${String(lastDay).padStart(2, '0')}`;
      periodLabel = sorted
        .map((m) => past12Months.find((p) => p.value === m)?.label || m)
        .join(', ');
    }

    // Build list of YYYY-MM-DD dates in [minDate..maxDate] and query via DailyStockCollection
    const datesToFetch: string[] = [];
    const monthSet = new Set(selectedMonths);
    const [sy, sm, sd] = minDate.split('-').map(Number);
    const [ey, em, ed] = maxDate.split('-').map(Number);
    const cursor = new Date(sy, sm - 1, sd);
    const endObj = new Date(ey, em - 1, ed);

    while (cursor <= endObj) {
      const iso = cursor.toLocaleDateString('en-CA');
      if (dateMode === 'range' || monthSet.has(iso.slice(0, 7))) {
        datesToFetch.push(iso);
      }
      cursor.setDate(cursor.getDate() + 1);
    }

    const [allItems, perBranchDateResults] = await Promise.all([
      GroceryItemsCollection.getAll(),
      Promise.all(
        selectedBranchIds.flatMap((branchId) =>
          datesToFetch.map((d) => DailyStockCollection.getByBranchAndDate(branchId, d))
        )
      ),
    ]);

    const itemMap = new Map<string, GroceryItem>(
      allItems.filter((i) => i.id).map((i) => [i.id!, i])
    );

    const rows = perBranchDateResults
      .flat()
      .sort((a, b) => a.stockDate.localeCompare(b.stockDate));

    return { rows, periodLabel, branchMap, itemMap };
  };

  const handleGeneratePDF = async (e: FormEvent) => {
    e.preventDefault();
    if (selectedBranchIds.length === 0) return;

    setGenerating(true);
    try {
      const { rows, periodLabel, branchMap, itemMap } = await fetchFilteredRecords();

      if (rows.length === 0) {
        alert('No stock records found for the selected branches and period.');
        return;
      }

      const grandTotal = rows.reduce((sum, r) => sum + Number(r.totalPrice || 0), 0);
      const tableRowsHtml = rows
        .map((r) => {
          const item = itemMap.get(r.itemId);
          return `
            <tr>
              <td>${r.stockDate}</td>
              <td>${branchMap.get(r.branchId) || '—'}</td>
              <td>${item?.item_code || '—'}</td>
              <td>${item?.category || '—'}</td>
              <td>${item?.name || item?.category || '—'} (${item?.unit || ''})</td>
              <td>${r.supplier || '—'}</td>
              <td class="num">${Number(r.unitPrice || 0).toFixed(2)}</td>
              <td class="num">${Number(r.quantity || 0)}</td>
              <td class="num bold">${Number(r.totalPrice || 0).toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}</td>
            </tr>`;
        })
        .join('');

      const printWindow = window.open('', '_blank', 'width=1024,height=768');
      if (!printWindow) {
        alert('Please allow pop-ups in your browser to download/print the PDF report.');
        return;
      }

      printWindow.document.write(`
        <!doctype html>
        <html>
          <head>
            <title>Stock Report - ${periodLabel}</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 24px; color: #111827; font-size: 12px; }
              h1 { font-size: 18px; margin: 0 0 4px; }
              p { margin: 0 0 16px; color: #4b5563; }
              table { width: 100%; border-collapse: collapse; margin-top: 8px; }
              th, td { border: 1px solid #d1d5db; padding: 6px 8px; text-align: left; }
              th { background: #f3f4f6; font-weight: 700; }
              .num { text-align: right; }
              .bold { font-weight: 700; }
              tfoot td { background: #f9fafb; font-weight: 700; font-size: 13px; }
            </style>
          </head>
          <body>
            <h1>Hotel Grocery Stock Report</h1>
            <p>Period: ${periodLabel} | Generated: ${new Date().toLocaleDateString('en-IN')}</p>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Branch</th>
                  <th>Code</th>
                  <th>Category</th>
                  <th>Item</th>
                  <th>Supplier</th>
                  <th class="num">Rate (₹)</th>
                  <th class="num">Qty</th>
                  <th class="num">Total (₹)</th>
                </tr>
              </thead>
              <tbody>${tableRowsHtml}</tbody>
              <tfoot>
                <tr>
                  <td colspan="8" class="num">Grand Total (₹)</td>
                  <td class="num">₹${grandTotal.toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}</td>
                </tr>
              </tfoot>
            </table>
            <script>
              window.onload = function () { window.print(); };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: string }).message)
          : String(err);
      console.error('PDF generation failed:', msg, err);
      alert(`Failed to generate PDF report: ${msg}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateExcel = async (e: FormEvent) => {
    e.preventDefault();
    if (selectedBranchIds.length === 0) return;

    setGenerating(true);
    try {
      const { rows, periodLabel, branchMap, itemMap } = await fetchFilteredRecords();

      if (rows.length === 0) {
        alert('No stock records found for the selected branches and period.');
        return;
      }

      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Stock Report');

      sheet.addRow(['Hotel Grocery Stock Report']);
      sheet.getRow(1).font = { bold: true, size: 14 };
      sheet.addRow([`Period: ${periodLabel}`]);
      sheet.getRow(2).font = { italic: true, size: 10, color: { argb: 'FF555555' } };
      sheet.addRow([]);

      const headerRow = sheet.addRow([
        'Date',
        'Branch',
        'Item Code',
        'Category',
        'Item',
        'Unit',
        'Supplier',
        'Price / Unit (₹)',
        'Qty',
        'Total Price (₹)',
      ]);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF0D9488' },
      };

      sheet.columns = [
        { width: 13 },
        { width: 20 },
        { width: 13 },
        { width: 22 },
        { width: 28 },
        { width: 10 },
        { width: 20 },
        { width: 16 },
        { width: 12 },
        { width: 18 },
      ];

      let grandTotal = 0;

      for (const r of rows) {
        const item = itemMap.get(r.itemId);
        const unitPrice = Number(r.unitPrice || 0);
        const qty = Number(r.quantity || 0);
        const total = Number(r.totalPrice || 0);
        grandTotal += total;

        const row = sheet.addRow([
          r.stockDate,
          branchMap.get(r.branchId) || '—',
          item?.item_code || '—',
          item?.category || '—',
          item?.name || item?.category || '—',
          item?.unit || '',
          r.supplier || '—',
          unitPrice,
          qty,
          total,
        ]);

        row.getCell(8).numFmt = '#,##0.00';
        row.getCell(9).numFmt = '#,##0.###';
        row.getCell(10).numFmt = '#,##0.00';
      }

      sheet.addRow([]);
      const totalRow = sheet.addRow(['', '', '', '', '', '', '', '', 'Grand Total (₹):', grandTotal]);
      totalRow.font = { bold: true, size: 11 };
      totalRow.getCell(10).numFmt = '#,##0.00';

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `stock-report-${new Date().toLocaleDateString('en-CA')}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: string }).message)
          : String(err);
      console.error('Excel generation failed:', msg, err);
      alert(`Failed to generate Excel report: ${msg}`);
    } finally {
      setGenerating(false);
    }
  };

  return {
    branches,
    selectedBranchIds,
    dateMode,
    setDateMode,
    past12Months,
    selectedMonths,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    generating,
    toggleBranch,
    toggleAllBranches,
    toggleMonth,
    toggleAllMonths,
    handleGeneratePDF,
    handleGenerateExcel,
  };
}
