import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';

import { listarSemana, salvarCheckin, type Checkin } from '@/db/checkins';
import { diaDaRotina } from '@/lib/datas';

// Estado dos check-ins (Aula 09).

type EstadoCheckins = {
  semana: Checkin[];
  carregar: (db: SQLiteDatabase) => Promise<void>;
  salvar: (db: SQLiteDatabase, c: Omit<Checkin, 'dia'>) => Promise<void>;
};

export const useCheckins = create<EstadoCheckins>((set, get) => ({
  semana: [],

  carregar: async (db) => {
    set({ semana: await listarSemana(db) });
  },

  salvar: async (db, c) => {
    await salvarCheckin(db, c);
    await get().carregar(db);
  },
}));

export function checkinDeHoje(semana: Checkin[]) {
  return semana.find((c) => c.dia === diaDaRotina()) ?? null;
}

// Energia baixa = 1 ou 2. É isso que faz a aba Agora sugerir algo leve.
export function energiaBaixa(semana: Checkin[]) {
  const hoje = checkinDeHoje(semana);
  return hoje != null && hoje.energia <= 2;
}
