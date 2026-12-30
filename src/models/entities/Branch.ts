export interface BranchRow {
  id?: string;
  name: string;
  created_at?: string;
}

export class Branch {
  id?: string;
  name: string;
  createdAt?: string;

  constructor(data: BranchRow) {
    this.id = data.id;
    this.name = (data.name ?? '').trim();
    this.createdAt = data.created_at;
  }

  toRecord(): BranchRow {
    return {
      ...(this.id ? { id: this.id } : {}),
      name: this.name,
    };
  }
}
