import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

import { usePerfil } from '@/store/perfil';

// Recompensa imediata: no TDAH, o que vem "depois" quase não motiva.
// Um passo ganha uma vibração leve; uma tarefa ou rotina inteira, vibração
// e som. Sempre igual e previsível, sem sorteio nem surpresa.
// Quem se incomoda com som ou vibração desliga em Ajustes.

export type Conquista = 'passo' | 'tarefa' | 'rotina';

let player: AudioPlayer | null = null;

function tocarSom() {
  try {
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
  const { som, vibracao } = usePerfil.getState();
  if (som && tipo !== 'passo') tocarSom();
  if (!vibracao) return;
  try {
    if (tipo === 'passo') await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Sem vibração (ex.: no navegador): tudo bem, segue sem.
  }
}
