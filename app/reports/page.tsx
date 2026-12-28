'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabase } from '@/lib/supabase';

import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';


interface MonthOption {
  value: string;
  label: string;
}

export default function ReportsPage() {
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
  const [dateMode, setDateMode] = useState<'month' | 'range'>('month');

  // Past 12 months multi-select state
  const [past12Months, setPast12Months] = useState<MonthOption[]>([]);
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);

  // Custom date range state (YYYY-MM-DD)
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const now = new Date();
    const monthsList: MonthOption[] = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      return {
        value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      };
    });

    setPast12Months(monthsList);
    if (monthsList.length > 0) {
      setSelectedMonths([monthsList[0].value]);
    }

    setStartDate(`${monthsList[0].value}-01`);
    setEndDate(now.toLocaleDateString('en-CA'));

    async function init() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role, branch_ids')
        .eq('user_id', session.user.id)
        .maybeSingle();

      const isAdmin = roleData?.role === 'admin';
      const allowedIds: string[] = roleData?.branch_ids || [];

      const { data: bData } = await supabase.from('branches').select('*').order('name');

      const accessibleBranches = isAdmin
        ? bData || []
        : (bData || []).filter((b) => allowedIds.includes(b.id));

      setBranches(accessibleBranches);
      setSelectedBranchIds(accessibleBranches.map((b) => b.id));
    }

    init();
  }, []);

  const toggleBranch = (id: string) => {
    setSelectedBranchIds((prev) =>
      prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id]
    );
  };

  const toggleAllBranches = () => {
    if (selectedBranchIds.length === branches.length) {
      setSelectedBranchIds([]);
    } else {
      setSelectedBranchIds(branches.map((b) => b.id));
    }
  };

  const toggleMonth = (monthVal: string) => {
    setSelectedMonths((prev) =>
      prev.includes(monthVal) ? prev.filter((m) => m !== monthVal) : [...prev, monthVal]
    );
  };

  const handleGeneratePDF = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generating) return;

    if (selectedBranchIds.length === 0) {
      alert('Please select at least one branch.');
      return;
    }

    let fromDate = '';
    let toDate = '';
    let periodLabel = '';

    if (dateMode === 'month') {
      if (selectedMonths.length === 0) {
        alert('Please select at least one month.');
        return;
      }

      const sorted = [...selectedMonths].sort();
      const [lastYear, lastMon] = sorted[sorted.length - 1].split('-').map(Number);
      const lastDay = new Date(lastYear, lastMon, 0).getDate();

      fromDate = `${sorted[0]}-01`;
      toDate = `${sorted[sorted.length - 1]}-${String(lastDay).padStart(2, '0')}`;
      periodLabel = `Months: ${sorted
        .map((val) => past12Months.find((m) => m.value === val)?.label || val)
        .join(', ')}`;
    } else {
      if (!startDate || !endDate) {
        alert('Please select both From and To dates.');
        return;
      }
      if (startDate > endDate) {
        alert('From Date cannot be after To Date.');
        return;
      }
      fromDate = startDate;
      toDate = endDate;
      periodLabel = `Period: ${fromDate} to ${toDate}`;
    }

    setGenerating(true);

    try {
      const { data: rawRows, error } = await supabase
        .from('daily_stock')
        .select('branch_id, item_id, quantity, unit_price, total_price, stock_date, grocery_items(category, name, unit)')
        .in('branch_id', selectedBranchIds)
        .gte('stock_date', fromDate)
        .lte('stock_date', toDate)
        .order('stock_date', { ascending: true });

      if (error) {
        alert('Error fetching stock data: ' + error.message);
        return;
      }

      const rows =
        dateMode === 'month'
          ? (rawRows || []).filter((r) => selectedMonths.includes(r.stock_date.slice(0, 7)))
          : rawRows || [];

      if (rows.length === 0) {
        alert('No stock records found for the selected branch(es) and period.');
        return;
      }

      const doc = new jsPDF();
      const selectedBranchObjects = branches.filter((b) => selectedBranchIds.includes(b.id));

      // Header Banner
      doc.setFillColor(37, 99, 235);
      doc.rect(0, 0, 210, 28, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('Hotel Grocery Stock Report', 14, 13);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      const wrappedPeriod = doc.splitTextToSize(periodLabel, 135);
      doc.text(wrappedPeriod, 14, 20);
      doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, 196, 20, { align: 'right' });

      let currentY = 36;
      let overallGrandTotal = 0;

      for (const branch of selectedBranchObjects) {
        const branchRows = rows.filter((r) => r.branch_id === branch.id);
        if (branchRows.length === 0) continue;

                const itemMap = new Map<
          string,
          { category: string; subItem: string; unit: string; totalQty: number; totalCost: number }
        >();

        branchRows.forEach((r: any) => {
          const itemCategory = r.grocery_items?.category || 'General';
          const itemSubItem = r.grocery_items?.name || '—';
          const itemUnit = r.grocery_items?.unit || '';
          const existing = itemMap.get(r.item_id) || {
            category: itemCategory,
            subItem: itemSubItem,
            unit: itemUnit,
            totalQty: 0,
            totalCost: 0,
          };
          existing.totalQty += Number(r.quantity) || 0;
          existing.totalCost += Number(r.total_price) || 0;
          itemMap.set(r.item_id, existing);
        });

        const tableBody = Array.from(itemMap.values())
          .sort((a, b) =>
            a.category.localeCompare(b.category) || a.subItem.localeCompare(b.subItem)
          )
          .map((item, idx) => {
            const avgRate = item.totalQty > 0 ? item.totalCost / item.totalQty : 0;
            return [
              idx + 1,
              item.category,
              item.subItem,
              `${item.totalQty} ${item.unit}`,
              `Rs. ${avgRate.toFixed(2)}`,
              `Rs. ${item.totalCost.toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`,
            ];
          });


        const branchTotal = Array.from(itemMap.values()).reduce((s, i) => s + i.totalCost, 0);
        overallGrandTotal += branchTotal;

        if (currentY > 250) {
          doc.addPage();
          currentY = 20;
        }

        doc.setTextColor(17, 24, 39);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text(`Branch: ${branch.name}`, 14, currentY);

                autoTable(doc, {
          startY: currentY + 3,
          head: [['#', 'Category', 'Sub-Item', 'Total Quantity', 'Avg Rate / Unit', 'Total Amount']],
          body: tableBody,
          foot: [
            [
              '',
              '',
              '',
              '',
              `${branch.name} Total:`,
              `Rs. ${branchTotal.toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`,
            ],
          ],
          theme: 'grid',
          headStyles: { fillColor: '#2563EB', textColor: 255, fontSize: 9 },
          bodyStyles: { fontSize: 9, textColor: '#1F2937' },
          footStyles: {
            fillColor: '#F3F4F6',
            textColor: '#111827',
            fontStyle: 'bold',
            fontSize: 9,
          },
          columnStyles: {
            0: { halign: 'center', cellWidth: 10 },
            3: { halign: 'right' },
            4: { halign: 'right' },
            5: { halign: 'right' },
          },
          margin: { left: 14, right: 14 },
        });


        currentY = (doc as any).lastAutoTable.finalY + 12;
      }

      if (selectedBranchObjects.length > 1) {
        if (currentY > 265) {
          doc.addPage();
          currentY = 20;
        }
        doc.setFillColor(236, 253, 245);
        doc.rect(14, currentY, 182, 12, 'F');
        doc.setTextColor(6, 95, 70);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text(
          `Combined Total Across Selected Branches: Rs. ${overallGrandTotal.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`,
          18,
          currentY + 8
        );
      }

      const fileName =
        dateMode === 'month'
          ? `Grocery-Report-${[...selectedMonths].sort().join('_')}.pdf`
          : `Grocery-Report-${fromDate}-to-${toDate}.pdf`;

      const isAndroidWebView = /wv|Android.*Version\/[\d.]+/i.test(navigator.userAgent);
         if (Capacitor.isNativePlatform()) {
          const base64Data = doc.output('datauristring').split(',')[1];
          const savedFile = await Filesystem.writeFile({
            path: fileName,
            data: base64Data,
            directory: Directory.Cache,
          });

          await Share.share({
            title: fileName,
            url: savedFile.uri,
            dialogTitle: 'Save or Share Grocery Report',
          });
        } else {
          doc.save(fileName);
        }
    } catch (err: any) {
      alert('Failed to generate PDF: ' + (err?.message || 'Unknown error'));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <main className="max-w-2xl mx-auto p-6 space-y-6">
      {/* Header with Home Icon */}
      <div className="flex justify-between items-center">
        <Link
          href="/"
          aria-label="Home"
          title="Home"
          className="p-2 rounded-lg border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-700 shadow-sm transition"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
            />
          </svg>
        </Link>

        <h1 className="text-xl font-bold dark:text-white">Generate Stock Reports</h1>

        <Link
          href="/view"
          className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium"
        >
          View Stock →
        </Link>
      </div>

      {/* Report Configuration Form */}
      <form
        onSubmit={handleGeneratePDF}
        className="bg-white dark:bg-neutral-900 border border-gray-200/80 dark:border-neutral-800 p-6 rounded-2xl shadow space-y-6"
      >
        {/* 1. Multi-Select Branches */}
        <div className="space-y-2.5">
          <div className="flex justify-between items-center">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              1. Select Branches ({selectedBranchIds.length} selected)
            </label>
            {branches.length > 1 && (
              <button
                type="button"
                onClick={toggleAllBranches}
                className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-semibold cursor-pointer"
              >
                {selectedBranchIds.length === branches.length ? 'Deselect All' : 'Select All'}
              </button>
            )}
          </div>

          {branches.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              No branches available for your account.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {branches.map((b) => {
                const isSelected = selectedBranchIds.includes(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => toggleBranch(b.id)}
                    className={`text-xs px-3.5 py-2 rounded-lg border font-medium transition cursor-pointer ${
                      isSelected
                        ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                        : 'bg-gray-50 dark:bg-neutral-800 border-gray-300 dark:border-neutral-700 text-gray-700 dark:text-gray-200 hover:border-teal-400'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '}
                    {b.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Period Selection Mode (Past 12 Months Multi-Select vs Custom Date Range) */}
        <div className="space-y-3 pt-4 border-t border-gray-100 dark:border-neutral-800">
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            2. Select Report Period
          </label>

          {/* Two-Tab Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 dark:bg-neutral-800 rounded-xl">
            <button
              type="button"
              onClick={() => setDateMode('month')}
              className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                dateMode === 'month'
                  ? 'bg-white dark:bg-neutral-900 text-teal-600 dark:text-teal-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Select Months (Past 12)
            </button>

            <button
              type="button"
              onClick={() => setDateMode('range')}
              className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                dateMode === 'range'
                  ? 'bg-white dark:bg-neutral-900 text-teal-600 dark:text-teal-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Custom Date Range
            </button>
          </div>

          {/* Option A: Past 12 Months Multi-Select Pills */}
          {dateMode === 'month' ? (
            <div className="space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  Choose months ({selectedMonths.length} selected)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedMonths(
                      selectedMonths.length === past12Months.length
                        ? []
                        : past12Months.map((m) => m.value)
                    )
                  }
                  className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-semibold cursor-pointer"
                >
                  {selectedMonths.length === past12Months.length ? 'Clear' : 'Select All 12'}
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {past12Months.map((m) => {
                  const isSelected = selectedMonths.includes(m.value);
                  return (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => toggleMonth(m.value)}
                      className={`text-xs py-2 px-2.5 rounded-lg border font-medium transition cursor-pointer text-center ${
                        isSelected
                          ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                          : 'bg-gray-50 dark:bg-neutral-800 border-gray-300 dark:border-neutral-700 text-gray-700 dark:text-gray-200 hover:border-blue-400'
                      }`}
                    >
                      {isSelected ? '✓ ' : ''}
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Option B: Custom Date Range */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full border border-gray-300 dark:border-neutral-700 rounded-xl p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white dark:[color-scheme:dark]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full border border-gray-300 dark:border-neutral-700 rounded-xl p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white dark:[color-scheme:dark]"
                  required
                />
              </div>
            </div>
          )}
        </div>

        {/* 3. Generate PDF Button */}
        <button
          type="submit"
          disabled={
            generating ||
            selectedBranchIds.length === 0 ||
            (dateMode === 'month' && selectedMonths.length === 0)
          }
          className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3.5 rounded-xl shadow-md hover:shadow-lg transition disabled:bg-gray-400 dark:disabled:bg-neutral-700 cursor-pointer flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <span>{generating ? 'Generating PDF...' : 'Generate PDF Report'}</span>
        </button>
      </form>
    </main>
  );
}
