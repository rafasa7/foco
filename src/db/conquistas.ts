import type { SQLiteDatabase } from 'expo-sqlite';

import { hojeTexto } from '@/lib/datas';

// Conquistas: tudo é calculado a partir do que já existe no banco.
//
// Regra: conquista ganha não se perde. Por isso contamos TOTAIS, nunca dias
// seguidos (perder um dia não zera nada), e o que foi apagado continua contando.

export type Numeros = {
  tarefas: number;
  passos: number;
  semana: number; // tarefas concluídas nos últimos 7 dias
  diasCheckin: number;
  diasRotina: number;
  minutosFoco: number;
};

type Conta = { n: number | null };

export async function calcularNumeros(db: SQLiteDatabase): Promise<Numeros> {
  const inicio = new Date();
  inicio.setDate(inicio.getDate() - 6);
  const conta = async (sql: string, ...p: string[]) =>
    (await db.getFirstAsync<Conta>(sql, ...p))?.n ?? 0;

  return {
    tarefas: await conta('SELECT COUNT(*) AS n FROM tarefas WHERE feita = 1'),
    passos: await conta('SELECT COUNT(*) AS n FROM passos WHERE feito = 1'),
    semana: await conta(
      'SELECT COUNT(*) AS n FROM tarefas WHERE feita = 1 AND feita_em >= ?',
      hojeTexto(inicio),
    ),
    diasCheckin: await conta('SELECT COUNT(*) AS n FROM checkins'),
    diasRotina: await conta('SELECT COUNT(DISTINCT dia) AS n FROM rotina_feitos'),
    minutosFoco: Math.floor((await conta('SELECT SUM(real_seg) AS n FROM sessoes')) / 60),
  };
}

export type Medalha = {
  id: string;
  icone: string;
  nome: string;
  meta: number;
  valor: (n: Numeros) => number;
};

export const MEDALHAS: Medalha[] = [
  { id: 'primeiro', icone: 'paw', nome: 'Primeiro passo', meta: 1, valor: (n) => n.passos + n.tarefas },
  { id: 'checkin3', icone: 'emoticon-happy-outline', nome: '3 check-ins', meta: 3, valor: (n) => n.diasCheckin },
  { id: 'rotina5', icone: 'sprout', nome: '5 dias de rotina', meta: 5, valor: (n) => n.diasRotina },
  { id: 'tarefas10', icone: 'check-bold', nome: '10 tarefas', meta: 10, valor: (n) => n.tarefas },
  { id: 'foco60', icone: 'timer-outline', nome: '1 hora de foco', meta: 60, valor: (n) => n.minutosFoco },
  { id: 'checkin7', icone: 'heart-outline', nome: '7 check-ins', meta: 7, valor: (n) => n.diasCheckin },
  { id: 'passos25', icone: 'stairs-up', nome: '25 passos', meta: 25, valor: (n) => n.passos },
  { id: 'rotina30', icone: 'tree-outline', nome: '30 dias de rotina', meta: 30, valor: (n) => n.diasRotina },
  { id: 'tarefas50', icone: 'trophy-outline', nome: '50 tarefas', meta: 50, valor: (n) => n.tarefas },
];
