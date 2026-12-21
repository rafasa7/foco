import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet } from 'react-native';

import { DetalheTarefa } from '@/components/detalhe-tarefa';
import { Mascote } from '@/components/mascote';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TimerFoco } from '@/components/timer-foco';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { RotinaModal } from '@/components/rotina-modal';
import { checkinDeHoje, energiaBaixa, useCheckins } from '@/store/checkins';
import { rotinaDoMomento, useRotinas } from '@/store/rotinas';
import { escolherProximo, useTarefas } from '@/store/tarefas';

// Aba "Agora" (Aula 05): mostra SÓ o próximo passo, pequeno e concreto.
// Nada de lista: ver tudo de uma vez paralisa; ver um passo convida a começar.
export default function AgoraScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const tarefas = useTarefas((s) => s.tarefas);
  const passos = useTarefas((s) => s.passos);
  const { alternar, alternarPasso } = useTarefas();
  const [aberta, setAberta] = useState<number | null>(null);
  const [mensagem, setMensagem] = useState('');
  const [timerAberto, setTimerAberto] = useState(false);
  const [festa, setFesta] = useState(''); // Aula 13: o Foco comemora a tarefa concluída

  // Aula 09: com energia baixa no check-in de hoje, as tarefas leves vêm primeiro.
  const semana = useCheckins((s) => s.semana);
  const modoLeve = energiaBaixa(semana);
  const semCheckin = checkinDeHoje(semana) == null;
  const proximo = escolherProximo(tarefas, passos, modoLeve);

  // Aula 08: no horário de uma rotina ainda não completa, aparece um atalho discreto.
  const rotinas = useRotinas((s) => s.rotinas);
  const itensRotina = useRotinas((s) => s.itens);
  const [rotinaAberta, setRotinaAberta] = useState<number | null>(null);
  const rotina = rotinaDoMomento(rotinas);
  const itensDaRotina = itensRotina.filter((i) => i.rotina_id === rotina?.id);
  const feitosRotina = itensDaRotina.filter((i) => i.feito_hoje).length;
  const mostrarRotina = rotina != null && feitosRotina < itensDaRotina.length;

  async function feito() {
    if (!proximo) return;
    if (proximo.passo) {
      const terminou = await alternarPasso(db, proximo.passo);
      if (terminou) comemorarTarefa(proximo.tarefa.titulo);
      else setMensagem('Passo feito! ✓');
    } else {
      await alternar(db, proximo.tarefa);
      comemorarTarefa(proximo.tarefa.titulo);
    }
    setTimeout(() => setMensagem(''), 4000); // a comemoração some sozinha
  }

  function comemorarTarefa(titulo: string) {
    setFesta(titulo);
    setTimeout(() => setFesta(''), 2800); // some sozinho (ou com um toque)
  }

  return (
    <Screen title="Agora" subtitle="Olá, Rafael. Um passo de cada vez.">
      {mensagem !== '' && (
        <ThemedText themeColor="accent" style={styles.centro}>
          {mensagem}
        </ThemedText>
      )}

      {mostrarRotina && rotina && (
        <Pressable onPress={() => setRotinaAberta(rotina.id)} style={styles.rotina}>
          <ThemedView type="backgroundElement" style={styles.rotinaInterna}>
            <ThemedText type="small" themeColor="textSecondary">
              {rotina.nome === 'Manhã' ? '☀️' : '🌙'} Rotina da {rotina.nome.toLowerCase()}:{' '}
              {feitosRotina} de {itensDaRotina.length} · abrir
            </ThemedText>
          </ThemedView>
        </Pressable>
      )}

      {modoLeve && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.centro}>
          🌿 Energia baixa hoje: começando pelo mais leve. Pequeno também conta.
        </ThemedText>
      )}
      {semCheckin && (
        <Pressable onPress={() => router.navigate('/eu')} style={styles.linha}>
          <ThemedView type="backgroundElement" style={styles.convite}>
            <Mascote pose="distraido" tamanho={56} />
            <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
              Como está sua energia hoje?{'\n'}
              <ThemedText type="smallBold" themeColor="accent">
                Fazer check-in →
              </ThemedText>
            </ThemedText>
          </ThemedView>
        </Pressable>
      )}

      {/* O Foco acompanha: começa junto, ou descansa quando não há nada. */}
      <Mascote
        pose={proximo ? 'comecando' : 'pausa'}
        tamanho={!proximo ? 200 : semCheckin || mostrarRotina || modoLeve ? 110 : 150}
      />

      {/* Cartão do próximo passo: a única coisa com cor de destaque na tela. */}
      <ThemedView
        type="backgroundElement"
        style={[styles.card, { borderLeftColor: theme.accent }]}>
        <ThemedText type="smallBold" themeColor="accent">
          PRÓXIMO PASSO
        </ThemedText>

        {!proximo && (
          <ThemedText>Nada pendente. O Foco foi tirar um cochilo. Toque no + quando lembrar de algo.</ThemedText>
        )}

        {proximo && (
          <>
            <ThemedText type="subtitle" style={styles.passo}>
              {proximo.passo ? proximo.passo.texto : proximo.tarefa.titulo}
            </ThemedText>

            {proximo.passo ? (
              <ThemedText type="small" themeColor="textSecondary">
                {proximo.tarefa.prioridade ? '★ ' : ''}
                {proximo.tarefa.titulo} · passo {proximo.feitos + 1} de {proximo.total}
              </ThemedText>
            ) : (
              <Pressable onPress={() => setAberta(proximo.tarefa.id)}>
                <ThemedText type="small" themeColor="textSecondary">
                  Parece grande? Toque aqui para quebrar em passos.
                </ThemedText>
              </Pressable>
            )}

            <ThemedView type="backgroundElement" style={styles.acoes}>
              <Pressable
                onPress={feito}
                style={({ pressed }) => [
                  styles.botao,
                  { backgroundColor: theme.accent, opacity: pressed ? 0.8 : 1 },
                ]}>
                <ThemedText type="smallBold" style={{ color: theme.background }}>
                  Feito ✓
                </ThemedText>
              </Pressable>
              {/* Aula 06: dar um tempo de foco para este passo. */}
              <Pressable
                onPress={() => setTimerAberto(true)}
                style={({ pressed }) => [
                  styles.botao,
                  { backgroundColor: theme.backgroundSelected, opacity: pressed ? 0.8 : 1 },
                ]}>
                <ThemedText type="smallBold" themeColor="accent">
                  ⏱ Timer
                </ThemedText>
              </Pressable>
            </ThemedView>
          </>
        )}
      </ThemedView>

      {/* Comemoração da tarefa inteira (Aula 13). */}
      <Modal visible={festa !== ''} transparent animationType="fade" onRequestClose={() => setFesta('')}>
        <Pressable style={styles.festaFundo} onPress={() => setFesta('')}>
          <ThemedView style={styles.festaCartao}>
            <Mascote pose="concluida" tamanho={240} />
            <ThemedText type="subtitle" style={styles.centro}>
              Tarefa concluída!
            </ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.centro}>
              {festa}
            </ThemedText>
          </ThemedView>
        </Pressable>
      </Modal>

      <DetalheTarefa tarefaId={aberta} onFechar={() => setAberta(null)} />
      <RotinaModal rotinaId={rotinaAberta} onFechar={() => setRotinaAberta(null)} />
      <TimerFoco
        visivel={timerAberto && proximo != null}
        passo={proximo ? (proximo.passo ? proximo.passo.texto : proximo.tarefa.titulo) : ''}
        onFeito={async () => {
          setTimerAberto(false);
          await feito();
        }}
        onFechar={() => setTimerAberto(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'stretch',
    padding: Spacing.four,
    borderRadius: Spacing.three,
    borderLeftWidth: 6,
    gap: Spacing.three,
  },
  passo: {
    fontSize: 26,
    lineHeight: 34,
  },
  rotina: {
    alignSelf: 'stretch',
  },
  rotinaInterna: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.five,
    alignItems: 'center',
  },
  acoes: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  botao: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.five,
    borderRadius: Spacing.five,
  },
  centro: {
    textAlign: 'center',
  },
  linha: {
    alignSelf: 'stretch',
  },
  convite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.two,
    paddingRight: Spacing.three,
    borderRadius: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  festaFundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  festaCartao: {
    borderRadius: Spacing.four,
    padding: Spacing.four,
    gap: Spacing.two,
    alignItems: 'center',
  },
});
