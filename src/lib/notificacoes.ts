import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Tarefa } from '@/db/database';
import { usePerfil } from '@/store/perfil';

// Notificações locais: o próprio celular agenda e dispara, sem internet.
// No navegador (usado só para conferir o visual) elas não existem.

const TEM = Platform.OS !== 'web';
const CANAL = 'lembretes';
const CATEGORIA = 'tarefa'; // sem "-" nem ":" (limitação da biblioteca)

// Lembrete que volta até ser resolvido: 1 aviso + 4 repetições de 10 em 10
// minutos; se ainda assim não deu, mais um por dia nos 3 dias seguintes.
// Para crianças são menos avisos, para não virar uma cobrança.
const INTERVALO_MIN = 10;
const MAXIMO = 8; // o maior número de avisos de uma tarefa
const ANTIGOS = 6; // a versão 1 agendava 6, com os mesmos nomes

if (TEM) {
  // Mostra a notificação mesmo com o app aberto na tela.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: usePerfil.getState().som,
      shouldSetBadge: false,
    }),
  });
}

let pronto = false;

async function preparar() {
  if (pronto) return;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CANAL, {
        name: 'Lembretes',
        // O lint não enxerga este enum através do "export *", mas ele existe.
        // eslint-disable-next-line import/namespace
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    await Notifications.setNotificationCategoryAsync(CATEGORIA, [
      { identifier: 'feito', buttonTitle: 'Feito', options: { opensAppToForeground: true } },
      { identifier: 'adiar', buttonTitle: 'Mais 10 min', options: { opensAppToForeground: true } },
    ]);
    pronto = true;
  } catch (erro) {
    // No Expo Go isso pode falhar; seguimos com o canal padrão.
    console.warn('Não deu para preparar as notificações; usando o padrão.', erro);
  }
}

// Só pergunta quando a pessoa cria o primeiro lembrete ou timer.
export async function prepararNotificacoes(): Promise<boolean> {
  if (!TEM) return true;
  try {
    const atual = await Notifications.getPermissionsAsync();
    const ok = atual.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (ok) await preparar();
    return ok;
  } catch (erro) {
    console.warn('Erro ao pedir permissão de notificações', erro);
    return false;
  }
}

// ---------- Hora exata (Android 12+) ----------
// Sem esta permissão o Android pode atrasar os avisos para poupar bateria.

export async function avisosNaHoraExata(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  return (await Notifications.getExactAlarmPermissionsAsync()).granted;
}

export async function pedirHoraExata(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
}

const canal = () => (pronto ? { channelId: CANAL } : {});

async function cancelar(id: string) {
  if (TEM) await Notifications.cancelScheduledNotificationAsync(id);
}

// ---------- Tarefas ----------
// Identificadores previsíveis ("tarefa-12-0", "tarefa-12-1"...) permitem
// cancelar todos os avisos de uma tarefa sem guardar nada extra.

const idLembrete = (tarefaId: number, n: number) => `tarefa-${tarefaId}-${n}`;

const TITULOS = [
  'Hora de começar',
  'Passando de novo por aqui',
  'Que tal só o primeiro passo?',
  'Sem pressão, só lembrando',
  'Último aviso por hoje',
];

export async function agendarLembreteTarefa(
  tarefa: Pick<Tarefa, 'id' | 'titulo' | 'plano'>,
  quando: Date,
) {
  if (!TEM) return;
  await cancelarLembreteTarefa(tarefa.id);
  const { publico, nome } = usePerfil.getState();
  const crianca = publico === 'crianca';
  const noDia = crianca ? 2 : 5;
  const diasDepois = crianca ? 1 : 3;

  const avisos: { titulo: string; hora: Date }[] = [];
  for (let n = 0; n < noDia; n++) {
    avisos.push({
      titulo: n === noDia - 1 ? TITULOS[4] : TITULOS[n],
      hora: new Date(quando.getTime() + n * INTERVALO_MIN * 60_000),
    });
  }
  for (let d = 1; d <= diasDepois; d++) {
    const hora = new Date(quando);
    hora.setDate(hora.getDate() + d);
    avisos.push({ titulo: nome ? `${nome}, ainda faz sentido?` : 'Ainda faz sentido?', hora });
  }

  // O plano "se-então" volta junto: é ele que liga o momento à ação.
  const corpo = tarefa.plano ? `${tarefa.titulo} (${tarefa.plano})` : tarefa.titulo;
  for (const [n, a] of avisos.entries()) {
    if (a.hora.getTime() <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: idLembrete(tarefa.id, n),
      content: {
        title: a.titulo,
        body: corpo,
        sound: true,
        categoryIdentifier: CATEGORIA,
        data: { tarefaId: tarefa.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: a.hora,
        ...canal(),
      },
    });
  }
}

export async function cancelarLembreteTarefa(tarefaId: number) {
  for (let n = 0; n < Math.max(MAXIMO, ANTIGOS); n++) await cancelar(idLembrete(tarefaId, n));
}

// ---------- Rotinas: aviso diário, sempre no mesmo horário ----------

const idRotina = (rotinaId: number) => `rotina-${rotinaId}`;

export async function agendarRotina(rotinaId: number, nome: string, hora: string) {
  if (!TEM) return;
  const [h, m] = hora.split(':').map(Number);
  await cancelar(idRotina(rotinaId));
  await Notifications.scheduleNotificationAsync({
    identifier: idRotina(rotinaId),
    content: {
      title: `Rotina da ${nome.toLowerCase()}`,
      body: 'O Foco já está esperando. Começa pelo primeiro item?',
      sound: true,
      data: { rotinaId },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: h,
      minute: m,
      ...canal(),
    },
  });
}

export const cancelarRotina = (rotinaId: number) => cancelar(idRotina(rotinaId));

// ---------- Timer ----------

const ID_TIMER = 'timer-foco';

export async function agendarFimDoTimer(t: { tipo: 'foco' | 'pausa'; texto: string }, fim: Date) {
  if (!TEM) return;
  await cancelar(ID_TIMER);
  await Notifications.scheduleNotificationAsync({
    identifier: ID_TIMER,
    content: {
      title: t.tipo === 'pausa' ? 'A pausa acabou' : 'O tempo acabou',
      body: t.tipo === 'pausa' ? 'Volta com calma. O Foco te espera.' : `Como foi com: ${t.texto}?`,
      sound: true,
      data: { timer: true },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: fim,
      delivery: 'alarmClock', // timer precisa tocar no minuto certo
      ...canal(),
    },
  });
}

export const cancelarFimDoTimer = () => cancelar(ID_TIMER);

export async function cancelarTudo() {
  if (TEM) await Notifications.cancelAllScheduledNotificationsAsync();
}

// ---------- Toque na notificação ----------

export type Resposta = {
  acao: 'feito' | 'adiar' | 'abrir';
  dados: { tarefaId?: number; rotinaId?: number; timer?: boolean };
};

// Chama "fazer" para cada toque, inclusive o que abriu o app fechado.
export function ouvirRespostas(fazer: (r: Resposta) => void) {
  if (!TEM) return () => {};
  let ultima = '';
  const tratar = (r: Notifications.NotificationResponse | null) => {
    if (!r) return;
    const { identifier, content } = r.notification.request;
    const chave = `${identifier}|${r.notification.date}|${r.actionIdentifier}`;
    if (chave === ultima) return;
    ultima = chave;
    Notifications.clearLastNotificationResponse();
    Notifications.dismissNotificationAsync(identifier).catch(() => {});
    const acao = r.actionIdentifier;
    fazer({
      acao: acao === 'feito' || acao === 'adiar' ? acao : 'abrir',
      dados: (content.data ?? {}) as Resposta['dados'],
    });
  };
  tratar(Notifications.getLastNotificationResponse());
  const sub = Notifications.addNotificationResponseReceivedListener(tratar);
  return () => sub.remove();
}
