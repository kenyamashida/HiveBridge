        export interface IMarketplace {
  getInventory(sku: string): Promise<number>;
  updateInventory(sku: string, quantity: number): Promise<void>;
}