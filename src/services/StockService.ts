import { DailyStock } from '@/models/entities/DailyStock';
import { DailyStockCollection } from '@/models/collections/DailyStockCollection';
import { AppSettingsCollection } from '@/models/collections/AppSettingsCollection';

export class StockService {
  static async isDateLocked(targetDate: string, isAdmin: boolean): Promise<boolean> {
    if (isAdmin) return false;
    const lockDate = await AppSettingsCollection.getValue('stock_lock_date');
    if (!lockDate) return false;
    return targetDate <= lockDate;
  }

  static async saveDailyEntries(entries: DailyStock[], stockDate: string, isAdmin: boolean): Promise<void> {
    const locked = await this.isDateLocked(stockDate, isAdmin);
    if (locked) {
      throw new Error(`Stock entries on or before ${stockDate} are locked by admin.`);
    }

    const validEntries = entries.filter((e) => e.quantity > 0 || e.unitPrice > 0);
    if (validEntries.length === 0) return;

    await DailyStockCollection.upsertMany(validEntries);
  }
}
