import type { SQLiteDatabase } from 'expo-sqlite';

import { diaDaRotina } from '@/lib/datas';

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


export function listarRotinas(db: SQLiteDatabase) {
  return db.getAllAsync<Rotina>('SELECT * FROM rotinas ORDER BY hora');
}

// LEFT JOIN: traz todos os itens e, quando existir, a marcação de hoje.
export function listarItens(db: SQLiteDatabase) {
  return db.getAllAsync<ItemRotina>(
    `SELECT i.*, CASE WHEN f.item_id IS NULL THEN 0 ELSE 1 END AS feito_hoje
       FROM rotina_itens i
       LEFT JOIN rotina_feitos f ON f.item_id = i.id AND f.dia = ?
      WHERE i.apagado = 0
      ORDER BY i.rotina_id, i.ordem, i.id`,
    diaDaRotina(),
  );
}

export async function alternarItem(db: SQLiteDatabase, item: ItemRotina) {
  if (item.feito_hoje) {
    await db.runAsync('DELETE FROM rotina_feitos WHERE item_id = ? AND dia = ?', item.id, diaDaRotina());
  } else {
    await db.runAsync('INSERT OR IGNORE INTO rotina_feitos (item_id, dia) VALUES (?, ?)', item.id, diaDaRotina());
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

// Só esconde: apagar de vez levaria junto os dias já feitos.
export function marcarItemApagado(db: SQLiteDatabase, id: number, apagado: boolean) {
  return db.runAsync('UPDATE rotina_itens SET apagado = ? WHERE id = ?', apagado ? 1 : 0, id);
}

// Rotina da mochila: criada no cadastro quando o Foco é de uma criança.
export async function criarRotinaMochila(db: SQLiteDatabase) {
  const existe = await db.getFirstAsync('SELECT 1 FROM rotinas WHERE id = 3');
  if (existe) return;
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      INSERT INTO rotinas (id, nome, icone, hora) VALUES (3, 'Mochila', 'bag-personal-outline', '18:30');
      INSERT INTO rotina_itens (rotina_id, texto, ordem) VALUES
        (3, 'Olhar a agenda da escola', 1),
        (3, 'Guardar cadernos e estojo', 2),
        (3, 'Separar a roupa de amanhã', 3);
    `);
  });
}

// Quantos dias, desde uma data, tiveram pelo menos uma rotina começada.
export async function diasDeRotina(db: SQLiteDatabase, desde: string) {
  const linha = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(DISTINCT dia) AS n FROM rotina_feitos WHERE dia >= ?',
    desde,
  );
  return linha?.n ?? 0;
}

export function definirHora(db: SQLiteDatabase, rotinaId: number, hora: string) {
  return db.runAsync('UPDATE rotinas SET hora = ? WHERE id = ?', hora, rotinaId);
}

export function definirLembreteRotina(db: SQLiteDatabase, rotinaId: number, ligado: boolean) {
  return db.runAsync('UPDATE rotinas SET lembrete = ? WHERE id = ?', ligado ? 1 : 0, rotinaId);
}
