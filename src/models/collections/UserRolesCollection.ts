import { supabase } from '@/lib/supabase';
import { UserRole, UserRoleRow } from '@/models/entities/UserRole';

export class UserRolesCollection {
  private static table = 'user_roles';

  static async getAll(): Promise<UserRole[]> {
    const { data, error } = await supabase.from(this.table).select('*').order('email');
    if (error) throw new Error(error.message);
    return (data as UserRoleRow[]).map((row) => new UserRole(row));
  }

  static async getByUserId(userId: string): Promise<UserRole | null> {
    const { data, error } = await supabase
      .from(this.table)
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data ? new UserRole(data as UserRoleRow) : null;
  }

  static async upsert(role: UserRole): Promise<void> {
    const { error } = await supabase.from(this.table).upsert(role.toRecord());
    if (error) throw new Error(error.message);
  }

  static async deleteByUserId(userId: string): Promise<void> {
    const { error } = await supabase.from(this.table).delete().eq('user_id', userId);
    if (error) throw new Error(error.message);
  }
}
