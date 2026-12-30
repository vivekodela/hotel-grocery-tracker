import { supabase } from '@/lib/supabase';
import { AppSetting, AppSettingRow } from '@/models/entities/AppSetting';

export class AppSettingsCollection {
  private static table = 'app_settings';

  static async getValue(key: string): Promise<string | null> {
    const { data, error } = await supabase
      .from(this.table)
      .select('value')
      .eq('key', key)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data?.value ?? null;
  }

  static async setValue(key: string, value: string): Promise<void> {
    const setting = new AppSetting({ key, value });
    const { error } = await supabase.from(this.table).upsert(setting.toRecord());
    if (error) throw new Error(error.message);
  }
}
