export interface DailyStockRow {
  id?: string;
  branch_id: string;
  item_id: string;
  unit_price: number;
  quantity: number;
  total_price: number;
  supplier: string | null;
  stock_date: string;
}

export class DailyStock {
  id?: string;
  branchId: string;
  itemId: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  supplier: string;
  stockDate: string;

  constructor(data: DailyStockRow) {
    this.id = data.id;
    this.branchId = data.branch_id;
    this.itemId = data.item_id;
    this.unitPrice = Number(data.unit_price) || 0;
    this.quantity = Number(data.quantity) || 0;
    this.totalPrice =
      data.total_price !== undefined
        ? Number(data.total_price)
        : Number((this.unitPrice * this.quantity).toFixed(2));
    this.supplier = data.supplier ?? '';
    this.stockDate = data.stock_date;
  }

  toRecord(): DailyStockRow {
    return {
      ...(this.id ? { id: this.id } : {}),
      branch_id: this.branchId,
      item_id: this.itemId,
      unit_price: this.unitPrice,
      quantity: this.quantity,
      total_price: Number((this.unitPrice * this.quantity).toFixed(2)),
      supplier: this.supplier || null,
      stock_date: this.stockDate,
    };
  }
}
