import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Notificações locais (Aula 07).
//
// "Locais" = o próprio celular agenda e dispara, sem internet e sem servidor.
// Funcionam mesmo com o app fechado: quem cuida do horário é o sistema
// (Android ou iOS), não o nosso código.

const CANAL = 'lembretes';

// Lembrete que "volta até ser resolvido": agendamos o primeiro aviso e
// mais algumas repetições. Quando a tarefa é concluída, cancelamos todas.
export const REPETICOES = 6; // 1 aviso + 5 repetições
export const INTERVALO_MIN = 10; // de 10 em 10 minutos

// Mostra a notificação mesmo com o app aberto na tela.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Canal próprio no Android. No Expo Go, criar canal pode falhar (erro do
// lado nativo); nesse caso seguimos com o canal padrão, que também funciona.
let canalPronto = false;

async function criarCanal() {
  if (Platform.OS !== 'android' || canalPronto) return;
  try {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: 'Lembretes',
      importance: Notifications.AndroidImportance.HIGH,
    });
    canalPronto = true;
  } catch (erro) {
    console.warn('Não deu para criar o canal de notificações; usando o padrão.', erro);
  }
}

// Pede permissão (só pergunta ao usuário na primeira vez) e prepara o canal no Android.
export async function prepararNotificacoes(): Promise<boolean> {
  try {
    const atual = await Notifications.getPermissionsAsync();
    const ok = atual.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (ok) await criarCanal();
    return ok;
  } catch (erro) {
    console.warn('Erro ao pedir permissão de notificações', erro);
    return false;
  }
}

async function agendar(id: string, titulo: string, corpo: string, quando: Date) {
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title: titulo, body: corpo, sound: true },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: quando,
      ...(canalPronto ? { channelId: CANAL } : {}),
    },
  });
}

// ---------- Lembretes de tarefa ----------
// Cada aviso tem um identificador previsível: "tarefa-12-0", "tarefa-12-1"...
// Assim conseguimos cancelar todos de uma tarefa sem guardar nada extra.

function idLembrete(tarefaId: number, n: number) {
  return `tarefa-${tarefaId}-${n}`;
}

const FRASES = [
  'Hora de: ',
  'Lembrete de novo: ',
  'Ainda por aqui: ',
  'Que tal só o primeiro passo? ',
  'Sem pressão, só lembrando: ',
  'Último lembrete por hoje: ',
];

export async function agendarLembreteTarefa(tarefaId: number, titulo: string, quando: Date) {
  await cancelarLembreteTarefa(tarefaId);
  for (let n = 0; n < REPETICOES; n++) {
    const hora = new Date(quando.getTime() + n * INTERVALO_MIN * 60_000);
    await agendar(idLembrete(tarefaId, n), 'Foco', FRASES[n] + titulo, hora);
  }
}

export async function cancelarLembreteTarefa(tarefaId: number) {
  for (let n = 0; n < REPETICOES; n++) {
    await Notifications.cancelScheduledNotificationAsync(idLembrete(tarefaId, n));
  }
}

// ---------- Rotinas (Aula 08): aviso diário, todo dia no mesmo horário ----------

function idRotina(rotinaId: number) {
  return `rotina-${rotinaId}`;
}

export async function agendarRotina(rotinaId: number, nome: string, hora: string) {
  const [h, m] = hora.split(':').map(Number);
  await Notifications.cancelScheduledNotificationAsync(idRotina(rotinaId));
  await Notifications.scheduleNotificationAsync({
    identifier: idRotina(rotinaId),
    content: { title: 'Foco', body: `Hora da rotina da ${nome.toLowerCase()} 🌱`, sound: true },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY, // repete todo dia
      hour: h,
      minute: m,
      ...(canalPronto ? { channelId: CANAL } : {}),
    },
  });
}

export function cancelarRotina(rotinaId: number) {
  return Notifications.cancelScheduledNotificationAsync(idRotina(rotinaId));
}

// ---------- Timer de foco (complementa a Aula 06) ----------

const ID_TIMER = 'timer-foco';

export async function agendarFimDoTimer(passo: string, fim: Date) {
  await Notifications.cancelScheduledNotificationAsync(ID_TIMER);
  await agendar(ID_TIMER, 'Tempo! ⏱', `Como foi com: ${passo}?`, fim);
}

export function cancelarFimDoTimer() {
  return Notifications.cancelScheduledNotificationAsync(ID_TIMER);
}
