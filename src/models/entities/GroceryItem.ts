export interface GroceryItemRow {
  id?: string;
  name: string | null;
  brand: string | null;
  category: string | null;
  unit: string | null;
  created_at?: string;
}

export class GroceryItem {
  id?: string;
  name: string;
  brand: string;
  category: string;
  unit: string;
  createdAt?: string;

  constructor(data: GroceryItemRow) {
    this.id = data.id;
    this.name = (data.name ?? '').trim();
    this.brand = (data.brand ?? '').trim();
    this.category = (data.category ?? 'General').trim() || 'General';
    this.unit = (data.unit ?? '').trim();
    this.createdAt = data.created_at;
  }

  get displayName(): string {
    const base = this.name ? `${this.category} — ${this.name}` : this.category;
    return this.brand ? `${base} (${this.brand})` : base;
  }


  toRecord(): GroceryItemRow {
    return {
      ...(this.id ? { id: this.id } : {}),
      name: this.name,
      brand: this.brand || null,
      category: this.category || null,
      unit: this.unit,
    };
  }
}
