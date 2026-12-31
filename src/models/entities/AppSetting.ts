export interface AppSettingRow {
  key: string;
  value: string;
}

export class AppSetting {
  key: string;
  value: string;

  constructor(data: AppSettingRow) {
    this.key = data.key.trim();
    this.value = data.value;
  }

  toRecord(): AppSettingRow {
    return {
      key: this.key,
      value: this.value,
    };
  }
}
