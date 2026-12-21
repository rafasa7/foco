import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';

import {
  alternarItem,
  apagarItem,
  criarItem,
  definirHora,
  definirLembreteRotina,
  hojeTexto,
  listarItens,
  listarRotinas,
  type ItemRotina,
  type Rotina,
} from '@/db/rotinas';
import { agendarRotina, cancelarRotina, prepararNotificacoes } from '@/lib/notificacoes';
import { comemorar } from '@/lib/recompensa';

// Estado das rotinas (Aula 08). Mesmo padrão do store de tarefas:
// o banco guarda, o store mostra, toda mudança passa pelos dois.

type EstadoRotinas = {
  rotinas: Rotina[];
  itens: ItemRotina[];
  dia: string; // dia em que os "feitos" foram carregados
  carregar: (db: SQLiteDatabase) => Promise<void>;
  marcar: (db: SQLiteDatabase, item: ItemRotina) => Promise<void>;
  adicionarItem: (db: SQLiteDatabase, rotinaId: number, texto: string) => Promise<void>;
  apagarItem: (db: SQLiteDatabase, id: number) => Promise<void>;
  mudarHora: (db: SQLiteDatabase, rotina: Rotina, hora: string) => Promise<void>;
  ligarLembrete: (db: SQLiteDatabase, rotina: Rotina, ligado: boolean) => Promise<string | null>;
};

export const useRotinas = create<EstadoRotinas>((set, get) => ({
  rotinas: [],
  itens: [],
  dia: '',

  carregar: async (db) => {
    const [rotinas, itens] = await Promise.all([listarRotinas(db), listarItens(db)]);
    set({ rotinas, itens, dia: hojeTexto() });
  },

  marcar: async (db, item) => {
    await alternarItem(db, item);
    await get().carregar(db);
    // Aula 10: vibração leve por item; som quando a rotina fica completa.
    if (!item.feito_hoje) {
      const dela = get().itens.filter((i) => i.rotina_id === item.rotina_id);
      comemorar(dela.every((i) => i.feito_hoje) ? 'rotina' : 'passo');
    }
  },

  adicionarItem: async (db, rotinaId, texto) => {
    if (!texto.trim()) return;
    await criarItem(db, rotinaId, texto);
    await get().carregar(db);
  },

  apagarItem: async (db, id) => {
    await apagarItem(db, id);
    await get().carregar(db);
  },

  mudarHora: async (db, rotina, hora) => {
    await definirHora(db, rotina.id, hora);
    if (rotina.lembrete) {
      await agendarRotina(rotina.id, rotina.nome, hora).catch(() => {});
    }
    await get().carregar(db);
  },

  ligarLembrete: async (db, rotina, ligado) => {
    try {
      if (ligado) {
        if (!(await prepararNotificacoes())) {
          return 'Sem permissão para notificações. Ative nas configurações do celular.';
        }
        await agendarRotina(rotina.id, rotina.nome, rotina.hora);
      } else {
        await cancelarRotina(rotina.id);
      }
      await definirLembreteRotina(db, rotina.id, ligado);
      await get().carregar(db);
      return null;
    } catch (erro) {
      console.warn('Erro no lembrete da rotina', erro);
      return 'Não consegui agendar o lembrete. Tente de novo.';
    }
  },
}));

// ---------- Qual rotina é "agora"? ----------
// Manhã: do horário dela até 12h. Noite: do horário dela até 4h da manhã.
// Fora dessas janelas, a aba Agora não mostra rotina nenhuma.

export function rotinaDoMomento(rotinas: Rotina[], agora = new Date()): Rotina | null {
  const minutos = agora.getHours() * 60 + agora.getMinutes();
  for (const r of rotinas) {
    const [h, m] = r.hora.split(':').map(Number);
    const inicio = h * 60 + m;
    const fim = inicio < 12 * 60 ? 12 * 60 : 28 * 60; // manhã até 12h; noite até 4h
    const ajustado = minutos < 4 * 60 && inicio >= 12 * 60 ? minutos + 24 * 60 : minutos;
    if (ajustado >= inicio && ajustado < fim) return r;
  }
  return null;
}

// Hora "08:00" + 30 min -> "08:30" (dá a volta no relógio).
export function somarMinutos(hora: string, delta: number) {
  const [h, m] = hora.split(':').map(Number);
  const total = (((h * 60 + m + delta) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
