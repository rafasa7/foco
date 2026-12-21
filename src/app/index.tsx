import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { DetalheTarefa } from '@/components/detalhe-tarefa';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TimerFoco } from '@/components/timer-foco';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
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

  const proximo = escolherProximo(tarefas, passos);

  async function feito() {
    if (!proximo) return;
    if (proximo.passo) {
      const terminou = await alternarPasso(db, proximo.passo);
      setMensagem(terminou ? `Tarefa concluída: ${proximo.tarefa.titulo} 🎉` : 'Passo feito! ✓');
    } else {
      await alternar(db, proximo.tarefa);
      setMensagem(`Tarefa concluída: ${proximo.tarefa.titulo} 🎉`);
    }
    setTimeout(() => setMensagem(''), 4000); // a comemoração some sozinha
  }

  return (
    <Screen title="Agora" subtitle="Olá, Rafael. Um passo de cada vez.">
      {mensagem !== '' && (
        <ThemedText themeColor="accent" style={styles.centro}>
          {mensagem}
        </ThemedText>
      )}

      {/* Cartão do próximo passo: a única coisa com cor de destaque na tela. */}
      <ThemedView
        type="backgroundElement"
        style={[styles.card, { borderLeftColor: theme.accent }]}>
        <ThemedText type="smallBold" themeColor="accent">
          PRÓXIMO PASSO
        </ThemedText>

        {!proximo && (
          <ThemedText>Nada pendente. Toque no + quando lembrar de algo.</ThemedText>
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

      <DetalheTarefa tarefaId={aberta} onFechar={() => setAberta(null)} />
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
});
