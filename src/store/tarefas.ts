import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';

import {
  alternarPasso,
  alternarPrioridade,
  concluirTarefa,
  criarPasso,
  criarRepeticao,
  criarTarefa,
  definirAdiada,
  definirDia,
  definirEsforco,
  definirLembrete,
  definirPlano,
  definirRepetir,
  listarPassos,
  listarTarefas,
  marcarApagada,
  marcarPassoApagado,
  mudarTitulo,
  reabrirTarefa,
  terminouPassos,
  type NovaTarefa,
  type Passo,
  type Repetir,
  type Tarefa,
} from '@/db/database';
import { formatarQuando, hojeTexto } from '@/lib/datas';
import {
  agendarLembreteTarefa,
  cancelarLembreteTarefa,
  prepararNotificacoes,
} from '@/lib/notificacoes';
import { comemorar } from '@/lib/recompensa';
import { useAviso } from '@/store/aviso';
import { comNome, usePerfil } from '@/store/perfil';

// Estado compartilhado das tarefas. O banco (SQLite) é a "verdade" guardada
// no celular; o store é a cópia rápida que as telas mostram.
// Toda ação que esconde algo oferece "Desfazer": errar o toque não custa nada.

type DB = SQLiteDatabase;

type EstadoTarefas = {
  tarefas: Tarefa[];
  passos: Passo[];
  puladas: number[]; // "outra, por favor": vão para o fim da fila até fechar o app
  carregar: (db: DB) => Promise<void>;
  adicionar: (db: DB, nova: NovaTarefa) => Promise<number | null>;
  concluir: (db: DB, tarefa: Tarefa) => Promise<void>;
  reabrir: (db: DB, tarefa: Tarefa) => Promise<void>;
  apagar: (db: DB, tarefa: Tarefa) => Promise<void>;
  renomear: (db: DB, id: number, titulo: string) => Promise<void>;
  priorizar: (db: DB, tarefa: Tarefa) => Promise<boolean>;
  adicionarPasso: (db: DB, tarefaId: number, texto: string) => Promise<void>;
  marcarPasso: (db: DB, passo: Passo) => Promise<void>;
  apagarPasso: (db: DB, passo: Passo) => Promise<void>;
  lembrar: (db: DB, tarefa: Tarefa, quando: Date | null) => Promise<boolean>;
  mudarEsforco: (db: DB, id: number, esforco: number) => Promise<void>;
  mudarDia: (db: DB, id: number, dia: string | null) => Promise<void>;
  mudarRepetir: (db: DB, id: number, repetir: Repetir | null) => Promise<void>;
  mudarPlano: (db: DB, tarefa: Tarefa, plano: string) => Promise<void>;
  adiar: (db: DB, tarefa: Tarefa, ate: Date) => Promise<void>;
  pular: (id: number) => void;
};

const FRASES = ['Você fez acontecer', 'Uma a menos na cabeça', 'Que orgulho', 'Olha só o que você fez'];

export const useTarefas = create<EstadoTarefas>((set, get) => ({
  tarefas: [],
  passos: [],
  puladas: [],

  carregar: async (db) => {
    const [tarefas, passos] = await Promise.all([listarTarefas(db), listarPassos(db)]);
    set({ tarefas, passos });
  },

  adicionar: async (db, nova) => {
    if (!nova.titulo.trim()) return null; // nada de tarefa vazia
    const id = await criarTarefa(db, nova);
    await get().carregar(db);
    return id;
  },

  concluir: async (db, tarefa) => {
    if (tarefa.feita) return;
    const passosAntes = get().passos; // ainda sem o último toque
    await concluirTarefa(db, tarefa.id);
    const proximaId = await criarRepeticao(db, tarefa);
    await get().carregar(db);
    comemorar('tarefa');
    const { nome } = usePerfil.getState();
    useAviso.getState().festejar({
      titulo: tarefa.titulo,
      frase: `${comNome(FRASES[tarefa.id % FRASES.length], nome)}!`,
      desfazer: async () => {
        await reabrirTarefa(db, tarefa.id);
        if (tarefa.prioridade) await alternarPrioridade(db, { ...tarefa, prioridade: 0 });
        if (proximaId) await marcarApagada(db, proximaId, true);
        // Os passos voltam a ficar como estavam antes do toque.
        for (const p of get().passos.filter((x) => x.tarefa_id === tarefa.id && x.feito)) {
          const antes = passosAntes.find((x) => x.id === p.id);
          if (antes && !antes.feito) await alternarPasso(db, p);
        }
        await get().carregar(db);
        const quando = tarefa.lembrete_em ? new Date(tarefa.lembrete_em) : null;
        if (quando && quando > new Date()) await get().lembrar(db, tarefa, quando);
      },
    });
    await cancelarLembreteTarefa(tarefa.id);
  },

  reabrir: async (db, tarefa) => {
    // Se a repetição seguinte ainda está pendente, ela sai: senão ficariam duas.
    const proxima = get().tarefas.find((t) => t.id === tarefa.proxima_id);
    if (proxima && !proxima.feita) await marcarApagada(db, proxima.id, true);
    await reabrirTarefa(db, tarefa.id);
    await get().carregar(db);
  },

  apagar: async (db, tarefa) => {
    await marcarApagada(db, tarefa.id, true);
    await cancelarLembreteTarefa(tarefa.id);
    await get().carregar(db);
    useAviso.getState().avisar('Tarefa apagada', {
      rotulo: 'Desfazer',
      fazer: async () => {
        await marcarApagada(db, tarefa.id, false);
        await get().carregar(db);
        const quando = tarefa.lembrete_em ? new Date(tarefa.lembrete_em) : null;
        if (quando && quando > new Date()) await get().lembrar(db, tarefa, quando);
      },
    });
  },

  renomear: async (db, id, titulo) => {
    if (!titulo.trim()) return;
    await mudarTitulo(db, id, titulo);
    await get().carregar(db);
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

  marcarPasso: async (db, passo) => {
    await alternarPasso(db, passo);
    const tarefa = get().tarefas.find((t) => t.id === passo.tarefa_id);
    if (!passo.feito && tarefa && !tarefa.feita && (await terminouPassos(db, tarefa.id))) {
      await get().concluir(db, tarefa); // o último passo conclui a tarefa
      return;
    }
    if (!passo.feito) comemorar('passo');
    await get().carregar(db);
  },

  apagarPasso: async (db, passo) => {
    await marcarPassoApagado(db, passo.id, true);
    await get().carregar(db);
    useAviso.getState().avisar('Passo apagado', {
      rotulo: 'Desfazer',
      fazer: async () => {
        await marcarPassoApagado(db, passo.id, false);
        await get().carregar(db);
      },
    });
  },

  // Agenda (ou remove, com quando = null) o lembrete. Devolve true se deu certo.
  lembrar: async (db, tarefa, quando) => {
    const { avisar } = useAviso.getState();
    try {
      if (quando) {
        if (!(await prepararNotificacoes())) {
          avisar('Preciso da permissão de notificações para te lembrar. Ela fica nas configurações do celular.');
          return false;
        }
        await agendarLembreteTarefa(tarefa, quando);
      } else {
        await cancelarLembreteTarefa(tarefa.id);
      }
      await definirLembrete(db, tarefa.id, quando);
      await get().carregar(db);
      avisar(quando ? `Combinado! Te chamo ${formatarQuando(quando)}.` : 'Lembrete retirado');
      return true;
    } catch (erro) {
      console.warn('Erro ao agendar lembrete', erro);
      avisar('Não consegui agendar o lembrete. Tente de novo.');
      return false;
    }
  },

  mudarEsforco: async (db, id, esforco) => {
    await definirEsforco(db, id, esforco);
    await get().carregar(db);
  },

  mudarDia: async (db, id, dia) => {
    await definirDia(db, id, dia);
    if (!dia) await definirRepetir(db, id, null); // sem data não há o que repetir
    await get().carregar(db);
  },

  mudarRepetir: async (db, id, repetir) => {
    const tarefa = get().tarefas.find((t) => t.id === id);
    await definirRepetir(db, id, repetir);
    if (repetir && !tarefa?.dia) await definirDia(db, id, hojeTexto());
    await get().carregar(db);
  },

  mudarPlano: async (db, tarefa, plano) => {
    await definirPlano(db, tarefa.id, plano);
    await get().carregar(db);
    // O lembrete repete o plano, então precisa ser refeito com o texto novo.
    const quando = tarefa.lembrete_em ? new Date(tarefa.lembrete_em) : null;
    if (quando && quando > new Date()) {
      await agendarLembreteTarefa({ ...tarefa, plano: plano.trim() || null }, quando).catch(() => {});
    }
  },

  adiar: async (db, tarefa, ate) => {
    await definirAdiada(db, tarefa.id, ate);
    await get().carregar(db);
    useAviso.getState().avisar(`Tudo bem. Ela volta ${formatarQuando(ate)}.`, {
      rotulo: 'Desfazer',
      fazer: async () => {
        await definirAdiada(db, tarefa.id, null);
        await get().carregar(db);
      },
    });
  },

  pular: (id) => set({ puladas: [...get().puladas.filter((x) => x !== id), id] }),
}));

// ---------- O "próximo passo" da aba Agora ----------
// Fora da fila: feitas, adiadas ("agora não") e marcadas para outro dia.
// Ordem: as que você pulou vão para o fim; com energia baixa, as leves vêm
// primeiro; depois estrela, data de hoje e, por fim, a mais antiga.

export type ProximoPasso = {
  tarefa: Tarefa;
  passo: Passo | null;
  feitos: number;
  total: number;
  fila: number; // quantas tarefas poderiam ser feitas agora
};

export function disponivelAgora(t: Tarefa, agora = new Date()) {
  if (t.feita) return false;
  if (t.adiada_ate && new Date(t.adiada_ate) > agora) return false;
  return t.dia == null || t.dia <= hojeTexto(agora);
}

export function escolherProximo(
  tarefas: Tarefa[],
  passos: Passo[],
  modoLeve = false,
  puladas: number[] = [],
): ProximoPasso | null {
  const fila = tarefas
    .filter((t) => disponivelAgora(t))
    .sort(
      (a, b) =>
        puladas.indexOf(a.id) - puladas.indexOf(b.id) ||
        (modoLeve ? a.esforco - b.esforco : 0) ||
        b.prioridade - a.prioridade ||
        Number(b.dia != null) - Number(a.dia != null) ||
        a.id - b.id,
    );

  const tarefa = fila[0];
  if (!tarefa) return null;

  const dela = passos.filter((p) => p.tarefa_id === tarefa.id);
  return {
    tarefa,
    passo: dela.find((p) => !p.feito) ?? null,
    feitos: dela.filter((p) => p.feito).length,
    total: dela.length,
    fila: fila.length,
  };
}
