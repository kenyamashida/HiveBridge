import axios from 'axios';
import db from '../database/db';

/**
 * Serviço responsável por gerenciar a comunicação com a API do Mercado Livre
 * e garantir que os tokens de acesso estejam sempre válidos e persistidos.
 */
export class MeliService {
  private clientId: string;
  private clientSecret: string;

  constructor() {
    this.clientId = process.env.MELI_CLIENT_ID || '';
    this.clientSecret = process.env.MELI_CLIENT_SECRET || '';
  }

  /**
   * Guarda ou atualiza os tokens no SQLite.
   */
  private saveTokens(accessToken: string, refreshToken: string, expiresIn: number) {
    const expiresAt = Date.now() + expiresIn * 1000;
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO marketplace_tokens (id, provider, access_token, refresh_token, expires_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run('meli_main', 'mercadolivre', accessToken, refreshToken, expiresAt);
  }

  /**
   * Procura os tokens guardados no banco.
   */
  public getStoredTokens() {
    const stmt = db.prepare('SELECT * FROM marketplace_tokens WHERE id = ?');
    return stmt.get('meli_main') as any;
  }

  /**
   * Solicita um novo access_token utilizando o refresh_token e atualiza o banco.
   */
  async refreshAccessToken(refreshToken: string) {
    try {
      const response = await axios.post('https://api.mercadolibre.com/oauth/token', {
        grant_type: 'refresh_token',
        client_id: this.clientId,
        client_secret: this.clientSecret,
        refresh_token: refreshToken,
      });

      const { access_token, refresh_token, expires_in } = response.data;
      
      this.saveTokens(access_token, refresh_token, expires_in);
      
      console.log('🔄 Token do Mercado Livre renovado e guardado no SQLite!');

      return {
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresAt: Date.now() + expires_in * 1000
      };
    } catch (error: any) {
      console.error('❌ Erro ao renovar token do ML:', error.response?.data || error.message);
      throw new Error('Falha na renovação do token.');
    }
  }

  /**
   * Método inteligente que verifica se o token está expirado antes de fazer a chamada.
   */
  async getValidToken() {
    const tokens = this.getStoredTokens();
    
    if (!tokens) throw new Error('Nenhum token encontrado. Precisa de se autenticar primeiro.');

    // Se faltar menos de 5 minutos para expirar, renova agora
    const isExpired = Date.now() > (tokens.expires_at - 300000);

    if (isExpired) {
      const newTokens = await this.refreshAccessToken(tokens.refresh_token);
      return newTokens.accessToken;
    }

    return tokens.access_token;
  }

  /**
   * Atualiza o stock no ML usando sempre um token válido.
   */
  async updateStock(itemId: string, quantity: number) {
    try {
      const token = await this.getValidToken();
      await axios.put(
        `https://api.mercadolibre.com/items/${itemId}`,
        { available_quantity: quantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log(`✅ Stock do item ${itemId} atualizado para ${quantity}.`);
      return true;
    } catch (error: any) {
      console.error('❌ Erro ao atualizar stock no ML:', error.response?.data || error.message);
      throw error;
    }
  }
}