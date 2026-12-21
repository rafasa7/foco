import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

// Recompensa imediata (Aula 10).
//
// No TDAH, uma recompensa que vem "depois" quase não motiva: o cérebro
// valoriza o que acontece AGORA. Por isso, cada conclusão ganha um retorno
// na hora: uma vibração leve num passo, e vibração + som numa tarefa ou
// rotina inteira. Pequeno, rápido e nunca barulhento demais.

export type Conquista = 'passo' | 'tarefa' | 'rotina';

let player: AudioPlayer | null = null;

function tocarSom() {
  try {
    // O player é criado uma vez só e reaproveitado (volta ao começo e toca).
    if (!player) {
      player = createAudioPlayer(require('../../assets/sounds/conquista.wav'));
      player.volume = 0.6;
    }
    player.seekTo(0);
    player.play();
  } catch (erro) {
    console.warn('Não consegui tocar o som', erro);
  }
}

export async function comemorar(tipo: Conquista) {
  try {
    if (tipo === 'passo') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else {
      tocarSom();
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  } catch {
    // Sem vibração (ex.: no navegador): tudo bem, segue sem.
  }
}
