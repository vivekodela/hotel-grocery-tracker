import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Branch } from '@/models/entities/Branch';
import { GroceryItem } from '@/models/entities/GroceryItem';
import { DailyStock } from '@/models/entities/DailyStock';

export class PdfReportService {
  static async generateAndExport(params: {
    rows: DailyStock[];
    selectedBranches: Branch[];
    items: GroceryItem[];
    periodLabel: string;
    fileName: string;
  }): Promise<void> {
    const { rows, selectedBranches, items, periodLabel, fileName } = params;
    const itemMap = new Map(items.filter((i) => i.id).map((i) => [i.id!, i]));

    const doc = new jsPDF();
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Hotel Grocery Stock Report', 14, 13);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(doc.splitTextToSize(periodLabel, 135), 14, 20);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, 196, 20, { align: 'right' });

    let currentY = 36;
    let overallGrandTotal = 0;

    for (const branch of selectedBranches) {
      const branchRows = rows.filter((r) => r.branchId === branch.id);
      if (branchRows.length === 0) continue;

      const grouped = new Map<
        string,
        { category: string; subItem: string; unit: string; totalQty: number; totalCost: number }
      >();

      for (const r of branchRows) {
        const meta = itemMap.get(r.itemId);
        const existing = grouped.get(r.itemId) || {
          category: meta?.category || 'General',
          subItem: meta?.name || '—',
          unit: meta?.unit || '',
          totalQty: 0,
          totalCost: 0,
        };
        existing.totalQty += r.quantity;
        existing.totalCost += r.totalPrice;
        grouped.set(r.itemId, existing);
      }

      const tableBody = Array.from(grouped.values())
        .sort((a, b) => a.category.localeCompare(b.category) || a.subItem.localeCompare(b.subItem))
        .map((item, idx) => {
          const avgRate = item.totalQty > 0 ? item.totalCost / item.totalQty : 0;
          return [
            idx + 1,
            item.category,
            item.subItem,
            `${item.totalQty} ${item.unit}`,
            `Rs. ${avgRate.toFixed(2)}`,
            `Rs. ${item.totalCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          ];
        });

      const branchTotal = Array.from(grouped.values()).reduce((s, i) => s + i.totalCost, 0);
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
        foot: [[
          '', '', '', '', `${branch.name} Total:`,
          `Rs. ${branchTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        ]],
        theme: 'grid',
        headStyles: { fillColor: '#2563EB', textColor: 255, fontSize: 9 },
        bodyStyles: { fontSize: 9, textColor: '#1F2937' },
        footStyles: { fillColor: '#F3F4F6', textColor: '#111827', fontStyle: 'bold', fontSize: 9 },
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

    if (selectedBranches.length > 1) {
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
  }
}
