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
  lembrete_em: string | null; // data e hora do lembrete (formato ISO), ou null
  esforco: number; // 1 = leve, 2 = médio, 3 = pesado (Aula 09)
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

const VERSAO_ATUAL = 4;

export async function migrar(db: SQLiteDatabase) {
  // Precisa ser ligado toda vez que o banco abre (não fica salvo no arquivo).
  // Sem isso, apagar uma tarefa não apagaria os passos dela.
  await db.execAsync('PRAGMA foreign_keys = ON');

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

  // Versão 2 (Aula 07): horário do lembrete de cada tarefa.
  // É a primeira migração "de verdade": o banco do celular já tem tarefas,
  // então só acrescentamos uma coluna, sem apagar nada.
  if (versao === 1) {
    await db.execAsync('ALTER TABLE tarefas ADD COLUMN lembrete_em TEXT');
    versao = 2;
  }

  // Versão 3 (Aula 08): rotinas de manhã e de noite.
  // - rotinas: nome, horário e se o lembrete diário está ligado;
  // - rotina_itens: os itens de cada rotina;
  // - rotina_feitos: quais itens foram feitos em qual dia.
  //   Como a marcação guarda o DIA, a rotina "zera" sozinha no dia seguinte.
  // Já criamos as duas rotinas com itens de exemplo (dá para editar tudo).
  if (versao === 2) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS rotinas (
        id       INTEGER PRIMARY KEY AUTOINCREMENT,
        nome     TEXT    NOT NULL,
        icone    TEXT    NOT NULL,
        hora     TEXT    NOT NULL,           -- "08:00"
        lembrete INTEGER NOT NULL DEFAULT 0  -- 1 = avisar todo dia nesse horário
      );

      CREATE TABLE IF NOT EXISTS rotina_itens (
        id        INTEGER PRIMARY KEY AUTOINCREMENT,
        rotina_id INTEGER NOT NULL REFERENCES rotinas(id) ON DELETE CASCADE,
        texto     TEXT    NOT NULL,
        ordem     INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS rotina_feitos (
        item_id INTEGER NOT NULL REFERENCES rotina_itens(id) ON DELETE CASCADE,
        dia     TEXT    NOT NULL,            -- "2026-12-21"
        PRIMARY KEY (item_id, dia)
      );

      INSERT INTO rotinas (id, nome, icone, hora) VALUES
        (1, 'Manhã', 'weather-sunny', '08:00'),
        (2, 'Noite', 'weather-night', '22:00');

      INSERT INTO rotina_itens (rotina_id, texto, ordem) VALUES
        (1, 'Beber um copo d''água', 1),
        (1, 'Escovar os dentes', 2),
        (1, 'Ver as prioridades do dia', 3),
        (2, 'Anotar no + o que ficou na cabeça', 1),
        (2, 'Separar as coisas de amanhã', 2),
        (2, 'Deixar o celular longe da cama', 3);
    `);
    versao = 3;
  }

  // Versão 4 (Aula 09): check-in diário e esforço de cada tarefa.
  // - checkins: um por dia (o dia é a chave); refazer no mesmo dia substitui.
  // - tarefas.esforco: 1 = leve, 2 = médio (padrão), 3 = pesado.
  if (versao === 3) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS checkins (
        dia     TEXT    PRIMARY KEY,   -- "2026-12-21"
        humor   INTEGER NOT NULL,      -- 1 a 5
        energia INTEGER NOT NULL,      -- 1 a 5
        foco    INTEGER NOT NULL,      -- 1 a 5
        feito_em TEXT   NOT NULL DEFAULT (datetime('now', 'localtime'))
      );
      ALTER TABLE tarefas ADD COLUMN esforco INTEGER NOT NULL DEFAULT 2;
    `);
    versao = 4;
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

// ---------- Lembretes (Aula 07) ----------

export function definirLembrete(db: SQLiteDatabase, id: number, quando: Date | null) {
  return db.runAsync(
    'UPDATE tarefas SET lembrete_em = ? WHERE id = ?',
    quando ? quando.toISOString() : null,
    id,
  );
}

// ---------- Esforço (Aula 09) ----------

export function definirEsforco(db: SQLiteDatabase, id: number, esforco: number) {
  return db.runAsync('UPDATE tarefas SET esforco = ? WHERE id = ?', esforco, id);
}

// ---------- Prioridades (Aula 05): no máximo 3 ao mesmo tempo ----------

export const MAX_PRIORIDADES = 3;

// Devolve false se já existem 3 prioridades pendentes (e não muda nada).
export async function alternarPrioridade(db: SQLiteDatabase, tarefa: Tarefa) {
  if (!tarefa.prioridade) {
    const linha = await db.getFirstAsync<{ total: number }>(
      'SELECT COUNT(*) AS total FROM tarefas WHERE prioridade = 1 AND feita = 0',
    );
    if ((linha?.total ?? 0) >= MAX_PRIORIDADES) return false;
  }
  await db.runAsync('UPDATE tarefas SET prioridade = ? WHERE id = ?', tarefa.prioridade ? 0 : 1, tarefa.id);
  return true;
}

// ---------- Passos (Aula 05): uma tarefa grande vira passos pequenos ----------

export function listarPassos(db: SQLiteDatabase) {
  return db.getAllAsync<Passo>('SELECT * FROM passos ORDER BY tarefa_id, ordem, id');
}

export async function criarPasso(db: SQLiteDatabase, tarefaId: number, texto: string) {
  // O novo passo vai para o fim da fila daquela tarefa.
  const linha = await db.getFirstAsync<{ proxima: number }>(
    'SELECT COALESCE(MAX(ordem), 0) + 1 AS proxima FROM passos WHERE tarefa_id = ?',
    tarefaId,
  );
  await db.runAsync(
    'INSERT INTO passos (tarefa_id, texto, ordem) VALUES (?, ?, ?)',
    tarefaId,
    texto.trim(),
    linha?.proxima ?? 1,
  );
}

export function alternarPasso(db: SQLiteDatabase, passo: Passo) {
  return db.runAsync('UPDATE passos SET feito = ? WHERE id = ?', passo.feito ? 0 : 1, passo.id);
}

export function apagarPasso(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM passos WHERE id = ?', id);
}

// Quando todos os passos de uma tarefa estão feitos, a tarefa é concluída sozinha.
export async function concluirSeTerminou(db: SQLiteDatabase, tarefaId: number) {
  const linha = await db.getFirstAsync<{ total: number; feitos: number }>(
    'SELECT COUNT(*) AS total, COALESCE(SUM(feito), 0) AS feitos FROM passos WHERE tarefa_id = ?',
    tarefaId,
  );
  if (linha && linha.total > 0 && linha.total === linha.feitos) {
    await db.runAsync(
      "UPDATE tarefas SET feita = 1, feita_em = datetime('now', 'localtime') WHERE id = ? AND feita = 0",
      tarefaId,
    );
    return true;
  }
  return false;
}
