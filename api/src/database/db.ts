import DatabaseConstructor from 'better-sqlite3';
import path from 'path';

// Resolve o erro TS4023 importando o tipo explicitamente para a exportação
const dbPath = path.resolve(__dirname, '../../hivebridge.db');
const db: DatabaseConstructor.Database = new DatabaseConstructor(dbPath);

/**
 * Inicializa as tabelas necessárias para o HiveBridge.
 */
export const initDb = () => {
  // Tabela para guardar tokens de diferentes marketplaces
  db.prepare(`
    CREATE TABLE IF NOT EXISTS marketplace_tokens (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      access_token TEXT NOT NULL,
      refresh_token TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    )
  `).run();

  // Tabela de mapeamento de SKUs (De/Para)
  db.prepare(`
    CREATE TABLE IF NOT EXISTS sku_mapping (
      nuvemshop_id TEXT PRIMARY KEY,
      mercado_livre_id TEXT NOT NULL,
      sku_code TEXT
    )
  `).run();

  console.log('🗄️ Banco de dados SQLite inicializado com sucesso.');
};

/**
 * Função utilitária para testar se a gravação está a funcionar.
 * Pode ser removida após a validação inicial.
 */
export const testDbConnection = () => {
  try {
    const testSku = { id: 'nuvem_test_999', meli_id: 'MLB123456', code: 'INSETO-001' };
    
    // Inserção de teste (Create/Update)
    const insert = db.prepare('INSERT OR REPLACE INTO sku_mapping (nuvemshop_id, mercado_livre_id, sku_code) VALUES (?, ?, ?)');
    insert.run(testSku.id, testSku.meli_id, testSku.code);
    
    // Leitura de teste (Read)
    const result = db.prepare('SELECT * FROM sku_mapping WHERE nuvemshop_id = ?').get(testSku.id);
    
    if (result) {
      console.log('🧪 Teste de DB: ✅ Sucesso (Dados gravados e lidos corretamente)');
    } else {
      console.log('🧪 Teste de DB: ❌ Falha (O registo não foi encontrado)');
    }
    
    // Limpeza do teste para não poluir o banco
    db.prepare('DELETE FROM sku_mapping WHERE nuvemshop_id = ?').run(testSku.id);
  } catch (err) {
    console.error('❌ Erro crítico no teste de DB:', err);
  }
};

export default db;