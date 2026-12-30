import { supabase } from '@/lib/supabase';
import { Branch, BranchRow } from '@/models/entities/Branch';

export class BranchesCollection {
  private static table = 'branches';

  static async getAll(): Promise<Branch[]> {
    const { data, error } = await supabase.from(this.table).select('*').order('name');
    if (error) throw new Error(error.message);
    return (data as BranchRow[]).map((row) => new Branch(row));
  }

  static async upsert(branch: Branch): Promise<void> {
    const { error } = await supabase.from(this.table).upsert(branch.toRecord());
    if (error) throw new Error(error.message);
  }

  static async deleteById(id: string): Promise<void> {
    const { error } = await supabase.from(this.table).delete().eq('id', id);
    if (error) throw new Error(error.message);
  }
}
