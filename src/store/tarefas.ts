import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';

import { alternarFeita, apagarTarefa, criarTarefa, listarTarefas, type Tarefa } from '@/db/database';

// Estado compartilhado das tarefas (Aula 04), com Zustand.
//
// Antes, cada tela lia o banco sozinha. Agora existe UM lugar na memória
// com a lista de tarefas: quando a captura rápida salva algo, todas as
// telas que usam a lista se atualizam juntas, na hora.
//
// O banco (SQLite) continua sendo a "verdade" guardada no celular;
// o store é a cópia rápida que as telas mostram.

type EstadoTarefas = {
  tarefas: Tarefa[];
  carregar: (db: SQLiteDatabase) => Promise<void>;
  adicionar: (db: SQLiteDatabase, titulo: string) => Promise<void>;
  alternar: (db: SQLiteDatabase, tarefa: Tarefa) => Promise<void>;
  apagar: (db: SQLiteDatabase, id: number) => Promise<void>;
};

export const useTarefas = create<EstadoTarefas>((set, get) => ({
  tarefas: [],

  carregar: async (db) => {
    set({ tarefas: await listarTarefas(db) });
  },

  adicionar: async (db, titulo) => {
    if (!titulo.trim()) return; // nada de tarefa vazia
    await criarTarefa(db, titulo);
    await get().carregar(db);
  },

  alternar: async (db, tarefa) => {
    await alternarFeita(db, tarefa);
    await get().carregar(db);
  },

  apagar: async (db, id) => {
    await apagarTarefa(db, id);
    await get().carregar(db);
  },
}));
