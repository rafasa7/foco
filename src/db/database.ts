import type { SQLiteDatabase } from 'expo-sqlite';

// Banco de dados do Foco (Aula 03).
// Tudo fica guardado SÓ no celular, num arquivo chamado foco.db.

export const DATABASE_NAME = 'foco.db';

// ---------- Tipos: o "formato" de cada linha das tabelas ----------

export type Tarefa = {
  id: number;
  titulo: string;
  prioridade: number; // 1 = uma das 3 prioridades do dia; 0 = normal
  feita: number; // 0 = não, 1 = sim (o SQLite não tem true/false)
  criada_em: string;
  feita_em: string | null;
};

export type Passo = {
  id: number;
  tarefa_id: number;
  texto: string;
  ordem: number;
  feito: number;
};

// ---------- Migrações: criam e atualizam as tabelas ----------
// O SQLite guarda um número de versão (user_version). Cada vez que o app abre,
// conferimos a versão e rodamos só o que falta. Assim, no futuro, dá para
// mudar o banco sem perder as tarefas que já estão no celular.

const VERSAO_ATUAL = 1;

export async function migrar(db: SQLiteDatabase) {
  const linha = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let versao = linha?.user_version ?? 0;

  if (versao >= VERSAO_ATUAL) return;

  if (versao === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS tarefas (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo     TEXT    NOT NULL,
        prioridade INTEGER NOT NULL DEFAULT 0,
        feita      INTEGER NOT NULL DEFAULT 0,
        criada_em  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
        feita_em   TEXT
      );

      CREATE TABLE IF NOT EXISTS passos (
        id        INTEGER PRIMARY KEY AUTOINCREMENT,
        tarefa_id INTEGER NOT NULL REFERENCES tarefas(id) ON DELETE CASCADE,
        texto     TEXT    NOT NULL,
        ordem     INTEGER NOT NULL DEFAULT 0,
        feito     INTEGER NOT NULL DEFAULT 0
      );
    `);
    versao = 1;
  }

  await db.execAsync(`PRAGMA user_version = ${versao}`);
}

// ---------- CRUD: Criar, Ler, Atualizar e Apagar tarefas ----------

export function listarTarefas(db: SQLiteDatabase) {
  // As não feitas primeiro; dentro delas, as mais novas primeiro.
  return db.getAllAsync<Tarefa>('SELECT * FROM tarefas ORDER BY feita ASC, id DESC');
}

export async function criarTarefa(db: SQLiteDatabase, titulo: string) {
  // O "?" protege o banco: o texto entra como dado, nunca como comando SQL.
  const resultado = await db.runAsync('INSERT INTO tarefas (titulo) VALUES (?)', titulo.trim());
  return resultado.lastInsertRowId;
}

export function alternarFeita(db: SQLiteDatabase, tarefa: Tarefa) {
  const feita = tarefa.feita ? 0 : 1;
  return db.runAsync(
    "UPDATE tarefas SET feita = ?, feita_em = CASE WHEN ? = 1 THEN datetime('now', 'localtime') ELSE NULL END WHERE id = ?",
    feita,
    feita,
    tarefa.id,
  );
}

export function apagarTarefa(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM tarefas WHERE id = ?', id);
}
