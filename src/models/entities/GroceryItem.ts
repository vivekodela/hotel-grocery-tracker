export interface GroceryItemRow {
  id?: string;
  item_code?: string | null;
  category: string;
  name?: string | null;
  brand?: string | null;
  unit: string;
}

export class GroceryItem {
  id?: string;
  item_code: string;
  category: string;
  name: string;
  brand: string | null;
  unit: string;

  constructor(row: GroceryItemRow) {
    this.id = row.id;
    this.item_code = row.item_code || '';
    this.category = row.category || '';
    this.name = row.name || '';
    this.brand = row.brand ?? null;
    this.unit = row.unit || '';
  }

  toRecord(): GroceryItemRow {
    const record: GroceryItemRow = {
      item_code: this.item_code.trim() || null,
      category: this.category,
      name: this.name || null,
      brand: this.brand,
      unit: this.unit,
    };
    if (this.id) record.id = this.id;
    return record;
  }
}
