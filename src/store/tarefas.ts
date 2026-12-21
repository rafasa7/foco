import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';

import {
  alternarFeita,
  alternarPasso,
  alternarPrioridade,
  apagarPasso,
  apagarTarefa,
  concluirSeTerminou,
  criarPasso,
  criarTarefa,
  definirEsforco,
  definirLembrete,
  listarPassos,
  listarTarefas,
  type Passo,
  type Tarefa,
} from '@/db/database';
import {
  agendarLembreteTarefa,
  cancelarLembreteTarefa,
  prepararNotificacoes,
} from '@/lib/notificacoes';
import { comemorar } from '@/lib/recompensa';

// Estado compartilhado das tarefas (Aula 04), com Zustand.
//
// Antes, cada tela lia o banco sozinha. Agora existe UM lugar na memória
// com a lista de tarefas: quando a captura rápida salva algo, todas as
// telas que usam a lista se atualizam juntas, na hora.
//
// O banco (SQLite) continua sendo a "verdade" guardada no celular;
// o store é a cópia rápida que as telas mostram.
//
// Aula 05: o store também guarda os passos de cada tarefa.

type EstadoTarefas = {
  tarefas: Tarefa[];
  passos: Passo[];
  carregar: (db: SQLiteDatabase) => Promise<void>;
  adicionar: (db: SQLiteDatabase, titulo: string) => Promise<void>;
  alternar: (db: SQLiteDatabase, tarefa: Tarefa) => Promise<void>;
  apagar: (db: SQLiteDatabase, id: number) => Promise<void>;
  priorizar: (db: SQLiteDatabase, tarefa: Tarefa) => Promise<boolean>;
  adicionarPasso: (db: SQLiteDatabase, tarefaId: number, texto: string) => Promise<void>;
  alternarPasso: (db: SQLiteDatabase, passo: Passo) => Promise<boolean>;
  apagarPasso: (db: SQLiteDatabase, id: number) => Promise<void>;
  lembrar: (db: SQLiteDatabase, tarefa: Tarefa, quando: Date | null) => Promise<string | null>;
  mudarEsforco: (db: SQLiteDatabase, id: number, esforco: number) => Promise<void>;
};

export const useTarefas = create<EstadoTarefas>((set, get) => ({
  tarefas: [],
  passos: [],

  carregar: async (db) => {
    const [tarefas, passos] = await Promise.all([listarTarefas(db), listarPassos(db)]);
    set({ tarefas, passos });
  },

  adicionar: async (db, titulo) => {
    if (!titulo.trim()) return; // nada de tarefa vazia
    await criarTarefa(db, titulo);
    await get().carregar(db);
  },

  alternar: async (db, tarefa) => {
    await alternarFeita(db, tarefa);
    if (!tarefa.feita) {
      comemorar('tarefa'); // Aula 10: recompensa na hora
      await cancelarLembreteTarefa(tarefa.id); // concluiu: para de lembrar
    }
    await get().carregar(db);
  },

  apagar: async (db, id) => {
    await cancelarLembreteTarefa(id);
    await apagarTarefa(db, id);
    await get().carregar(db);
  },

  // Aula 07: agenda (ou remove, com quando = null) o lembrete da tarefa.
  // Devolve null se deu certo, ou uma mensagem explicando o problema.
  lembrar: async (db, tarefa, quando) => {
    try {
      if (quando) {
        const ok = await prepararNotificacoes();
        if (!ok) {
          return 'Sem permissão para notificações. Ative nas configurações do celular (Expo Go > Notificações).';
        }
        await agendarLembreteTarefa(tarefa.id, tarefa.titulo, quando);
      } else {
        await cancelarLembreteTarefa(tarefa.id);
      }
      await definirLembrete(db, tarefa.id, quando);
      await get().carregar(db);
      return null;
    } catch (erro) {
      console.warn('Erro ao agendar lembrete', erro);
      return 'Não consegui agendar o lembrete. Tente de novo.';
    }
  },

  priorizar: async (db, tarefa) => {
    const ok = await alternarPrioridade(db, tarefa);
    await get().carregar(db);
    return ok;
  },

  adicionarPasso: async (db, tarefaId, texto) => {
    if (!texto.trim()) return;
    await criarPasso(db, tarefaId, texto);
    await get().carregar(db);
  },

  // Devolve true se esse passo terminou a tarefa inteira (para comemorar).
  alternarPasso: async (db, passo) => {
    await alternarPasso(db, passo);
    const terminou = passo.feito ? false : await concluirSeTerminou(db, passo.tarefa_id);
    if (terminou) await cancelarLembreteTarefa(passo.tarefa_id);
    if (!passo.feito) comemorar(terminou ? 'tarefa' : 'passo'); // Aula 10
    await get().carregar(db);
    return terminou;
  },

  mudarEsforco: async (db, id, esforco) => {
    await definirEsforco(db, id, esforco);
    await get().carregar(db);
  },

  apagarPasso: async (db, id) => {
    await apagarPasso(db, id);
    await get().carregar(db);
  },
}));

// ---------- O "próximo passo" da aba Agora ----------
// Regra: entre as tarefas pendentes, primeiro as prioridades; dentro do mesmo
// grupo, a mais antiga. Dessa tarefa, o primeiro passo ainda não feito.
// Se a tarefa não tem passos, o próximo passo é a própria tarefa.

export type ProximoPasso = { tarefa: Tarefa; passo: Passo | null; feitos: number; total: number };

// Aula 09: com energia baixa (modoLeve), as tarefas leves vêm antes de tudo,
// até das prioridades. Em dia difícil, fazer algo pequeno vale mais que travar.
export function escolherProximo(
  tarefas: Tarefa[],
  passos: Passo[],
  modoLeve = false,
): ProximoPasso | null {
  const pendentes = tarefas
    .filter((t) => !t.feita)
    .sort(
      (a, b) =>
        (modoLeve ? a.esforco - b.esforco : 0) || b.prioridade - a.prioridade || a.id - b.id,
    );

  const tarefa = pendentes[0];
  if (!tarefa) return null;

  const dela = passos.filter((p) => p.tarefa_id === tarefa.id);
  return {
    tarefa,
    passo: dela.find((p) => !p.feito) ?? null,
    feitos: dela.filter((p) => p.feito).length,
    total: dela.length,
  };
}
