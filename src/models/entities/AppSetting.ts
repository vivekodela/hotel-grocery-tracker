export interface AppSettingRow {
  key: string;
  value: string;
  updated_at?: string;
}

export class AppSetting {
  key: string;
  value: string;
  updatedAt?: string;

  constructor(data: AppSettingRow) {
    this.key = data.key.trim();
    this.value = data.value;
    this.updatedAt = data.updated_at;
  }

  toRecord(): AppSettingRow {
    return {
      key: this.key,
      value: this.value,
      updated_at: new Date().toISOString(),
    };
  }
}
