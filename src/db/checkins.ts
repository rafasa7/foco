import type { SQLiteDatabase } from 'expo-sqlite';

import { diaDaRotina } from '@/lib/datas';

// Check-in diário (Aula 09): humor, energia e foco, de 1 a 5.

export type Checkin = {
  dia: string;
  humor: number;
  energia: number;
  foco: number;
};

// Os últimos 7 dias que têm check-in, do mais antigo para o mais novo.
export function listarSemana(db: SQLiteDatabase) {
  const inicio = new Date();
  inicio.setDate(inicio.getDate() - 6);
  return db.getAllAsync<Checkin>(
    'SELECT dia, humor, energia, foco FROM checkins WHERE dia >= ? ORDER BY dia',
    diaDaRotina(inicio),
  );
}

// "Upsert": cria o check-in de hoje ou substitui se já existir.
export function salvarCheckin(db: SQLiteDatabase, c: Omit<Checkin, 'dia'>) {
  return db.runAsync(
    `INSERT INTO checkins (dia, humor, energia, foco) VALUES (?, ?, ?, ?)
       ON CONFLICT(dia) DO UPDATE SET
         humor = excluded.humor, energia = excluded.energia, foco = excluded.foco,
         feito_em = datetime('now', 'localtime')`,
    diaDaRotina(),
    c.humor,
    c.energia,
    c.foco,
  );
}
