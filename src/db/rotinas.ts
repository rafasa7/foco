import type { SQLiteDatabase } from 'expo-sqlite';

// Rotinas (Aula 08): funções do banco. As tabelas são criadas na migração
// versão 3, em database.ts.

export type Rotina = {
  id: number;
  nome: string;
  icone: string;
  hora: string; // "08:00"
  lembrete: number; // 0 ou 1
};

export type ItemRotina = {
  id: number;
  rotina_id: number;
  texto: string;
  ordem: number;
  feito_hoje: number; // 0 ou 1 (calculado na consulta)
};

// "2026-12-21" no fuso do celular (toISOString usaria o fuso de Greenwich).
export function hojeTexto(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function listarRotinas(db: SQLiteDatabase) {
  return db.getAllAsync<Rotina>('SELECT * FROM rotinas ORDER BY hora');
}

// LEFT JOIN: traz todos os itens e, quando existir, a marcação de hoje.
export function listarItens(db: SQLiteDatabase) {
  return db.getAllAsync<ItemRotina>(
    `SELECT i.*, CASE WHEN f.item_id IS NULL THEN 0 ELSE 1 END AS feito_hoje
       FROM rotina_itens i
       LEFT JOIN rotina_feitos f ON f.item_id = i.id AND f.dia = ?
      ORDER BY i.rotina_id, i.ordem, i.id`,
    hojeTexto(),
  );
}

export async function alternarItem(db: SQLiteDatabase, item: ItemRotina) {
  if (item.feito_hoje) {
    await db.runAsync('DELETE FROM rotina_feitos WHERE item_id = ? AND dia = ?', item.id, hojeTexto());
  } else {
    await db.runAsync('INSERT OR IGNORE INTO rotina_feitos (item_id, dia) VALUES (?, ?)', item.id, hojeTexto());
  }
}

export async function criarItem(db: SQLiteDatabase, rotinaId: number, texto: string) {
  const linha = await db.getFirstAsync<{ proxima: number }>(
    'SELECT COALESCE(MAX(ordem), 0) + 1 AS proxima FROM rotina_itens WHERE rotina_id = ?',
    rotinaId,
  );
  await db.runAsync(
    'INSERT INTO rotina_itens (rotina_id, texto, ordem) VALUES (?, ?, ?)',
    rotinaId,
    texto.trim(),
    linha?.proxima ?? 1,
  );
}

export function apagarItem(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM rotina_itens WHERE id = ?', id);
}

export function definirHora(db: SQLiteDatabase, rotinaId: number, hora: string) {
  return db.runAsync('UPDATE rotinas SET hora = ? WHERE id = ?', hora, rotinaId);
}

export function definirLembreteRotina(db: SQLiteDatabase, rotinaId: number, ligado: boolean) {
  return db.runAsync('UPDATE rotinas SET lembrete = ? WHERE id = ?', ligado ? 1 : 0, rotinaId);
}
