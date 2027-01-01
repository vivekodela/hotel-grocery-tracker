import { supabase } from '@/lib/supabase';
import { DailyStock, DailyStockRow } from '@/models/entities/DailyStock';

export interface DetailedStockRow {
  quantity: number;
  unit_price: number;
  total_price: number;
  supplier: string | null;
  stock_date: string;
  grocery_items: {
    category: string | null;
    item_code: string;
    name: string | null;
    unit: string | null;
  } | null;
}

export class DailyStockCollection {
  private static table = 'daily_stock';

  static async getByBranchAndDate(branchId: string, stockDate: string): Promise<DailyStock[]> {
    const { data, error } = await supabase
      .from(this.table)
      .select('*')
      .eq('branch_id', branchId)
      .eq('stock_date', stockDate);

    if (error) throw new Error(error.message);
    return (data as DailyStockRow[]).map((row) => new DailyStock(row));
  }

  static async getByDateRange(startDate: string, endDate: string, branchIds?: string[]): Promise<DailyStock[]> {
    let query = supabase
      .from(this.table)
      .select('*')
      .gte('stock_date', startDate)
      .lte('stock_date', endDate);

    if (branchIds && branchIds.length > 0) {
      query = query.in('branch_id', branchIds);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as DailyStockRow[]).map((row) => new DailyStock(row));
  }

  static async upsertMany(entries: DailyStock[]): Promise<void> {
    const payload = entries.map((entry) => entry.toRecord());
    const { error } = await supabase
      .from(this.table)
      .upsert(payload, { onConflict: 'branch_id,item_id,stock_date' });
    if (error) throw new Error(error.message);
  }


  static async deleteById(id: string): Promise<void> {
    const { error } = await supabase.from(this.table).delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  

// Add inside DailyStockCollection class:
  static async getDetailedByBranchAndDate(
    branchId: string,
    stockDate: string
  ): Promise<DetailedStockRow[]> {
    const { data, error } = await supabase
      .from(this.table)
      .select('*, grocery_items(*)')
      .eq('branch_id', branchId)
      .eq('stock_date', stockDate);

    if (error) throw new Error(error.message);
    return (data as unknown as DetailedStockRow[]) ?? [];
  }

  static async getDetailedByBranchAndDateRange(
    branchId: string,
    startDate: string,
    endDate: string
  ): Promise<DetailedStockRow[]> {
    const { data, error } = await supabase
      .from(this.table)
      .select('*, grocery_items(*)')
      .eq('branch_id', branchId)
      .gte('stock_date', startDate)
      .lte('stock_date', endDate)
      .order('stock_date', { ascending: true });

    if (error) throw new Error(error.message);
    return (data as unknown as DetailedStockRow[]) ?? [];
  }



}

