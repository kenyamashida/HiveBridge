import { IMarketplace } from './Marketplace';
import axios from 'axios';

export class MercadoLivre implements IMarketplace {
  async getInventory(sku: string): Promise<number> {
    // Aqui você faria a chamada para: https://api.mercadolibre.com/items/...
    // Por enquanto, vamos simular um retorno
    return 15; 
  }

  async updateInventory(sku: string, quantity: number): Promise<void> {
    console.log(`[Meli] Sincronizando SKU ${sku} para ${quantity} unidades.`);
  }
}