import type { SQLiteDatabase } from 'expo-sqlite';

import { hojeTexto } from '@/db/rotinas';

// Conquistas (Aula 10). Nada novo é guardado: tudo é calculado a partir
// do que já existe no banco (tarefas feitas, check-ins, rotinas).

export type Numeros = {
  tarefas: number; // tarefas concluídas (no total)
  passos: number; // passos concluídos
  semana: number; // tarefas concluídas nos últimos 7 dias
  diasCheckin: number; // dias com check-in
  sequencia: number; // dias seguidos de check-in, até hoje (ou ontem)
  diasRotina: number; // dias em que marcou algo de uma rotina
};

type Conta = { n: number };

export async function calcularNumeros(db: SQLiteDatabase): Promise<Numeros> {
  const inicio = new Date();
  inicio.setDate(inicio.getDate() - 6);

  const [tarefas, passos, semana, rotina, dias] = await Promise.all([
    db.getFirstAsync<Conta>('SELECT COUNT(*) AS n FROM tarefas WHERE feita = 1'),
    db.getFirstAsync<Conta>('SELECT COUNT(*) AS n FROM passos WHERE feito = 1'),
    db.getFirstAsync<Conta>(
      'SELECT COUNT(*) AS n FROM tarefas WHERE feita = 1 AND feita_em >= ?',
      hojeTexto(inicio),
    ),
    db.getFirstAsync<Conta>('SELECT COUNT(DISTINCT dia) AS n FROM rotina_feitos'),
    db.getAllAsync<{ dia: string }>('SELECT dia FROM checkins ORDER BY dia DESC'),
  ]);

  return {
    tarefas: tarefas?.n ?? 0,
    passos: passos?.n ?? 0,
    semana: semana?.n ?? 0,
    diasCheckin: dias.length,
    sequencia: contarSequencia(dias.map((d) => d.dia)),
    diasRotina: rotina?.n ?? 0,
  };
}

// Conta quantos dias seguidos têm check-in, voltando a partir de hoje.
// Se hoje ainda não teve, começa de ontem: o dia ainda não acabou,
// então a sequência não "quebra" de manhã cedo.
function contarSequencia(diasDesc: string[]) {
  const tem = new Set(diasDesc);
  const d = new Date();
  if (!tem.has(hojeTexto(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (tem.has(hojeTexto(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

// A lista de conquistas: cada uma tem uma meta e lê um dos números.
export type Medalha = {
  id: string;
  emoji: string;
  nome: string;
  meta: number;
  valor: (n: Numeros) => number;
};

export const MEDALHAS: Medalha[] = [
  { id: 'primeiro', emoji: '👣', nome: 'Primeiro passo', meta: 1, valor: (n) => n.passos + n.tarefas },
  { id: 'passos25', emoji: '🪜', nome: '25 passos', meta: 25, valor: (n) => n.passos },
  { id: 'tarefas10', emoji: '✅', nome: '10 tarefas', meta: 10, valor: (n) => n.tarefas },
  { id: 'tarefas50', emoji: '🏆', nome: '50 tarefas', meta: 50, valor: (n) => n.tarefas },
  { id: 'checkin3', emoji: '🔥', nome: '3 dias seguidos de check-in', meta: 3, valor: (n) => n.sequencia },
  { id: 'checkin7', emoji: '🌟', nome: '7 dias seguidos de check-in', meta: 7, valor: (n) => n.sequencia },
  { id: 'rotina5', emoji: '🌱', nome: '5 dias de rotina', meta: 5, valor: (n) => n.diasRotina },
  { id: 'rotina30', emoji: '🌳', nome: '30 dias de rotina', meta: 30, valor: (n) => n.diasRotina },
];
