import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';

import { gravarConfig } from '@/db/config';
import { fatorDeTempo, salvarSessao } from '@/db/sessoes';
import { agendarFimDoTimer, cancelarFimDoTimer, prepararNotificacoes } from '@/lib/notificacoes';

// O timer vive aqui, fora da tela: dá para fechar, olhar outra coisa e até
// fechar o app. Guardamos a HORA EM QUE ACABA, não um contador; por isso ele
// continua certo quando você volta.

export type Timer = {
  tipo: 'foco' | 'pausa';
  tarefaId: number | null;
  passoId: number | null;
  texto: string;
  previsto: number; // ms escolhidos no começo: a sua estimativa
  duracao: number; // ms do trecho atual (muda com "+5 min")
  fim: number; // hora (ms) em que acaba
  gasto: number; // ms já focados antes da última retomada
  retomado: number | null; // hora da última retomada; null = pausado
  restante: number; // ms que faltavam ao pausar
};

type DB = SQLiteDatabase;

type EstadoTimer = {
  timer: Timer | null;
  fator: number | null; // quanto o tempo real costuma ser do previsto
  restaurar: (db: DB, salvo: unknown) => Promise<void>;
  iniciar: (
    db: DB,
    t: Pick<Timer, 'tipo' | 'tarefaId' | 'passoId' | 'texto'>,
    minutos: number,
  ) => Promise<void>;
  pausar: (db: DB) => Promise<void>;
  continuar: (db: DB) => Promise<void>;
  maisCinco: (db: DB) => Promise<void>;
  encerrar: (db: DB, terminou: boolean) => Promise<{ previsto: number; real: number } | null>;
};

const ESQUECIDO = 4 * 60 * 60_000; // timer aberto há horas foi esquecido: não conta

export const tempoRestante = (t: Timer, agora = Date.now()) =>
  t.retomado == null ? t.restante : Math.max(0, t.fim - agora);

export const tempoGasto = (t: Timer, agora = Date.now()) =>
  t.gasto + (t.retomado == null ? 0 : agora - t.retomado);

export const useTimer = create<EstadoTimer>((set, get) => {
  async function mudar(db: DB, timer: Timer | null) {
    set({ timer });
    await gravarConfig(db, 'timer', timer);
    try {
      if (timer?.retomado != null && timer.fim > Date.now()) {
        const pode = await prepararNotificacoes();
        // Enquanto a permissão era pedida, o timer pode ter mudado.
        if (pode && get().timer === timer) await agendarFimDoTimer(timer, new Date(timer.fim));
      } else {
        await cancelarFimDoTimer();
      }
    } catch (erro) {
      console.warn('Aviso do timer não agendado', erro);
    }
  }

  return {
    timer: null,
    fator: null,

    restaurar: async (db, salvo) => {
      const timer = (salvo ?? null) as Timer | null;
      const esquecido = timer?.retomado != null && Date.now() - timer.fim > ESQUECIDO;
      if (esquecido) await mudar(db, null);
      else set({ timer });
      set({ fator: await fatorDeTempo(db) });
    },

    iniciar: async (db, t, minutos) => {
      const ms = minutos * 60_000;
      const agora = Date.now();
      await mudar(db, {
        ...t,
        previsto: ms,
        duracao: ms,
        fim: agora + ms,
        gasto: 0,
        retomado: agora,
        restante: ms,
      });
    },

    pausar: async (db) => {
      const t = get().timer;
      if (!t || t.retomado == null) return;
      await mudar(db, { ...t, gasto: tempoGasto(t), restante: tempoRestante(t), retomado: null });
    },

    continuar: async (db) => {
      const t = get().timer;
      if (!t || t.retomado != null) return;
      const agora = Date.now();
      await mudar(db, { ...t, retomado: agora, fim: agora + t.restante });
    },

    // Soma ao que falta; se já acabou, começa um trecho novo de 5 minutos.
    maisCinco: async (db) => {
      const t = get().timer;
      if (!t) return;
      const agora = Date.now();
      const falta = tempoRestante(t, agora) + 5 * 60_000;
      await mudar(db, {
        ...t,
        duracao: Math.max(falta, tempoRestante(t, agora) > 0 ? t.duracao : 0),
        fim: agora + falta,
        restante: falta,
      });
    },

    encerrar: async (db, terminou) => {
      const t = get().timer;
      if (!t) return null;
      const real = tempoGasto(t);
      await mudar(db, null);
      if (t.tipo === 'pausa' || real < 30_000 || real > ESQUECIDO) return null;
      await salvarSessao(db, {
        tarefaId: t.tarefaId,
        previstoSeg: Math.round(t.previsto / 1000),
        realSeg: Math.round(real / 1000),
        terminou,
      });
      set({ fator: await fatorDeTempo(db) });
      return { previsto: t.previsto, real };
    },
  };
});

// 754000 ms -> "12:34"
export function relogio(ms: number) {
  const total = Math.ceil(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
