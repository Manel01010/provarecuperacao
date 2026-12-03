PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS doces (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL CHECK(length(trim(nome)) > 0),
  sabor TEXT NOT NULL CHECK(length(trim(sabor)) > 0),
  preco REAL NOT NULL CHECK(preco > 0),
  estoque INTEGER NOT NULL CHECK(estoque >= 0 AND typeof(estoque) = 'integer')
);
CREATE TABLE IF NOT EXISTS vendas_doces (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doce_id INTEGER NOT NULL REFERENCES doces(id) ON DELETE RESTRICT,
  nome_cliente TEXT NOT NULL CHECK(length(trim(nome_cliente)) > 0),
  quantidade INTEGER NOT NULL CHECK(quantidade > 0 AND typeof(quantidade) = 'integer'),
  valor_total REAL NOT NULL CHECK(valor_total > 0)
);
CREATE INDEX IF NOT EXISTS idx_vendas_doce ON vendas_doces(doce_id);
