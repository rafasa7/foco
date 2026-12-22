import type { SQLiteDatabase } from 'expo-sqlite';

import { hojeTexto } from '@/lib/datas';

// Tempo previsto x tempo real. Perceber quanto as coisas levam é difícil no
// TDAH; ver a própria média, sem julgamento, ajuda a planejar a próxima.

export function salvarSessao(
  db: SQLiteDatabase,
  s: { tarefaId: number | null; previstoSeg: number; realSeg: number; terminou: boolean },
) {
  return db.runAsync(
    'INSERT INTO sessoes (tarefa_id, previsto_seg, real_seg, terminou, dia) VALUES (?, ?, ?, ?, ?)',
    s.tarefaId,
    s.previstoSeg,
    s.realSeg,
    s.terminou ? 1 : 0,
    hojeTexto(),
  );
}

// Quantas vezes o tempo real costuma ser o previsto (mediana das últimas 10).
// Com menos de 3 registros ainda não dá para dizer nada: devolve null.
export async function fatorDeTempo(db: SQLiteDatabase): Promise<number | null> {
  const linhas = await db.getAllAsync<{ f: number }>(
    `SELECT CAST(real_seg AS REAL) / previsto_seg AS f FROM sessoes
      WHERE terminou = 1 AND previsto_seg > 0 ORDER BY id DESC LIMIT 10`,
  );
  if (linhas.length < 3) return null;
  const ordem = linhas.map((l) => l.f).sort((a, b) => a - b);
  const meio = Math.floor(ordem.length / 2);
  return ordem.length % 2 ? ordem[meio] : (ordem[meio - 1] + ordem[meio]) / 2;
}
