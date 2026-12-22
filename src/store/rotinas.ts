import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';

import {
  alternarItem,
  criarItem,
  definirHora,
  definirLembreteRotina,
  listarItens,
  listarRotinas,
  marcarItemApagado,
  type ItemRotina,
  type Rotina,
} from '@/db/rotinas';
import { diaDaRotina, VIRADA } from '@/lib/datas';
import { agendarRotina, cancelarRotina, prepararNotificacoes } from '@/lib/notificacoes';
import { comemorar } from '@/lib/recompensa';
import { useAviso } from '@/store/aviso';
import { usePerfil } from '@/store/perfil';

// Estado das rotinas. Mesmo padrão do store de tarefas:
// o banco guarda, o store mostra, toda mudança passa pelos dois.

type DB = SQLiteDatabase;

type EstadoRotinas = {
  rotinas: Rotina[];
  itens: ItemRotina[];
  dia: string; // dia (da rotina) em que os "feitos" foram carregados
  carregar: (db: DB) => Promise<void>;
  marcar: (db: DB, item: ItemRotina) => Promise<void>;
  adicionarItem: (db: DB, rotinaId: number, texto: string) => Promise<void>;
  apagarItem: (db: DB, item: ItemRotina) => Promise<void>;
  mudarHora: (db: DB, rotina: Rotina, hora: string) => Promise<void>;
  ligarLembrete: (db: DB, rotina: Rotina, ligado: boolean) => Promise<void>;
};

export const useRotinas = create<EstadoRotinas>((set, get) => ({
  rotinas: [],
  itens: [],
  dia: '',

  carregar: async (db) => {
    const [rotinas, itens] = await Promise.all([listarRotinas(db), listarItens(db)]);
    set({ rotinas, itens, dia: diaDaRotina() });
  },

  marcar: async (db, item) => {
    await alternarItem(db, item);
    await get().carregar(db);
    await usePerfil.getState().contarCombinado(db);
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

  apagarItem: async (db, item) => {
    await marcarItemApagado(db, item.id, true);
    await get().carregar(db);
    useAviso.getState().avisar('Item apagado', {
      rotulo: 'Desfazer',
      fazer: async () => {
        await marcarItemApagado(db, item.id, false);
        await get().carregar(db);
      },
    });
  },

  mudarHora: async (db, rotina, hora) => {
    await definirHora(db, rotina.id, hora);
    if (rotina.lembrete) await agendarRotina(rotina.id, rotina.nome, hora).catch(() => {});
    await get().carregar(db);
  },

  ligarLembrete: async (db, rotina, ligado) => {
    const { avisar } = useAviso.getState();
    try {
      if (ligado) {
        if (!(await prepararNotificacoes())) {
          avisar('Preciso da permissão de notificações. Ela fica nas configurações do celular.');
          return;
        }
        await agendarRotina(rotina.id, rotina.nome, rotina.hora);
      } else {
        await cancelarRotina(rotina.id);
      }
      await definirLembreteRotina(db, rotina.id, ligado);
      await get().carregar(db);
    } catch (erro) {
      console.warn('Erro no lembrete da rotina', erro);
      avisar('Não consegui agendar o lembrete. Tente de novo.');
    }
  },
}));

// ---------- Qual rotina é "agora"? ----------
// Vale do horário dela até a próxima rotina, por no máximo 6 horas,
// e nunca depois da virada do dia (4h da manhã).

const minutosDoDia = (h: number, m: number) => ((h - VIRADA + 24) % 24) * 60 + m;

export function rotinaDoMomento(rotinas: Rotina[], agora = new Date()): Rotina | null {
  const minuto = minutosDoDia(agora.getHours(), agora.getMinutes());
  const inicio = (r: Rotina) => {
    const [h, m] = r.hora.split(':').map(Number);
    return minutosDoDia(h, m);
  };
  const passadas = rotinas
    .filter((r) => minuto >= inicio(r) && minuto < inicio(r) + 6 * 60)
    .sort((a, b) => inicio(b) - inicio(a));
  return passadas[0] ?? null;
}

// Hora "08:00" + 30 min -> "08:30" (dá a volta no relógio).
export function somarMinutos(hora: string, delta: number) {
  const [h, m] = hora.split(':').map(Number);
  const total = (((h * 60 + m + delta) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
