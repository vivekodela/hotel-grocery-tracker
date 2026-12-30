import { supabase } from '@/lib/supabase';
import { GroceryItem, GroceryItemRow } from '@/models/entities/GroceryItem';

export class GroceryItemsCollection {
  private static table = 'grocery_items';

  static async getAll(): Promise<GroceryItem[]> {
    const { data, error } = await supabase.from(this.table).select('*').order('name');
    if (error) throw new Error(error.message);
    return (data as GroceryItemRow[]).map((row) => new GroceryItem(row));
  }

  static async upsert(item: GroceryItem): Promise<void> {
    const { error } = await supabase.from(this.table).upsert(item.toRecord());
    if (error) throw new Error(error.message);
  }

  static async deleteById(id: string): Promise<void> {
    const { error } = await supabase.from(this.table).delete().eq('id', id);
    if (error) throw new Error(error.message);
  }
}
