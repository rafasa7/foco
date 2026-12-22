import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';

import { apagarTudo, gravarConfig, lerConfig } from '@/db/config';
import { diasDeRotina } from '@/db/rotinas';
import { diaDaRotina } from '@/lib/datas';

// Quem usa o Foco e como prefere usar. Fica só no aparelho: sem conta,
// sem e-mail, sem idade. Pedimos apenas o necessário (o nome é opcional).

export type Publico = 'adulto' | 'crianca';
export type Aparencia = 'sistema' | 'claro' | 'escuro';

// Combinado: uma recompensa de verdade, escolhida pela própria pessoa
// ou combinada entre a criança e o adulto. Os dias somam e nunca zeram.
export type Combinado = { premio: string; meta: number; desde: string };

export type Preferencias = {
  cadastrado: boolean;
  nome: string;
  publico: Publico;
  ilustrado: boolean; // true = Foco grande e botões maiores; false = mais discreto
  movimento: boolean;
  som: boolean;
  vibracao: boolean;
  aparencia: Aparencia;
  combinado: Combinado | null;
  ultimaVisita: string | null;
};

const PADRAO: Preferencias = {
  cadastrado: false,
  nome: '',
  publico: 'adulto',
  ilustrado: true,
  movimento: true,
  som: true,
  vibracao: true,
  aparencia: 'sistema',
  combinado: null,
  ultimaVisita: null,
};

type EstadoPerfil = Preferencias & {
  diasFora: number; // dias desde a última visita (para dar boas-vindas de volta)
  diasCombinado: number;
  carregar: (db: SQLiteDatabase) => Promise<Record<string, unknown>>;
  salvar: (db: SQLiteDatabase, mudancas: Partial<Preferencias>) => Promise<void>;
  contarCombinado: (db: SQLiteDatabase) => Promise<void>;
  dispensarRetorno: () => void;
  recomecar: (db: SQLiteDatabase) => Promise<void>;
};

export const usePerfil = create<EstadoPerfil>((set, get) => ({
  ...PADRAO,
  diasFora: 0,
  diasCombinado: 0,

  carregar: async (db) => {
    const config = await lerConfig(db);
    const lido = { ...PADRAO };
    for (const chave of Object.keys(PADRAO) as (keyof Preferencias)[]) {
      if (config[chave] !== undefined) Object.assign(lido, { [chave]: config[chave] });
    }
    const hoje = diaDaRotina();
    const diasFora = lido.ultimaVisita
      ? Math.round((Date.parse(hoje) - Date.parse(lido.ultimaVisita)) / 86_400_000)
      : 0;
    // Só aumenta: reabrir no mesmo dia não apaga o "que bom te ver".
    set({ ...lido, diasFora: Math.max(diasFora, get().diasFora) });
    await gravarConfig(db, 'ultimaVisita', hoje);
    await get().contarCombinado(db);
    return config;
  },

  salvar: async (db, mudancas) => {
    set(mudancas);
    for (const [chave, valor] of Object.entries(mudancas)) await gravarConfig(db, chave, valor);
    if ('combinado' in mudancas) await get().contarCombinado(db);
  },

  contarCombinado: async (db) => {
    const c = get().combinado;
    set({ diasCombinado: c ? await diasDeRotina(db, c.desde) : 0 });
  },

  dispensarRetorno: () => set({ diasFora: 0 }),

  recomecar: async (db) => {
    await apagarTudo(db);
    set({ ...PADRAO, diasFora: 0, diasCombinado: 0 });
  },
}));

// "Oi, Rafael" ou só "Oi", para quem preferiu não dizer o nome.
export function comNome(frase: string, nome: string) {
  return nome ? `${frase}, ${nome}` : frase;
}
