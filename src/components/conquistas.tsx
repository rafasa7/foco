import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Mascote } from '@/components/mascote';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { calcularNumeros, MEDALHAS, type Numeros } from '@/db/conquistas';
import { useTheme } from '@/hooks/use-theme';
import { useCheckins } from '@/store/checkins';
import { useRotinas } from '@/store/rotinas';
import { useTarefas } from '@/store/tarefas';

// Conquistas (Aula 10): mostra o que você JÁ fez, não o que faltou.
// As que ainda não chegaram aparecem apagadinhas, com o quanto já andou.
export function Conquistas() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [n, setN] = useState<Numeros | null>(null);

  // Recalcula sempre que tarefas, rotinas ou check-ins mudam.
  const tarefas = useTarefas((s) => s.tarefas);
  const passos = useTarefas((s) => s.passos);
  const itens = useRotinas((s) => s.itens);
  const semana = useCheckins((s) => s.semana);
  useEffect(() => {
    calcularNumeros(db).then(setN).catch((e) => console.warn('Erro nas conquistas', e));
  }, [db, tarefas, passos, itens, semana]);

  if (!n) return null;
  const ganhas = MEDALHAS.filter((m) => m.valor(n) >= m.meta).length;

  return (
    <ThemedView type="backgroundElement" style={styles.cartao}>
      <View style={styles.topo}>
        <Mascote pose="sequencia" tamanho={110} />
        <View style={styles.flex}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            CONQUISTAS · {ganhas} de {MEDALHAS.length}
          </ThemedText>
          <ThemedText>
            {n.semana > 0
              ? `Você concluiu ${n.semana} ${n.semana === 1 ? 'tarefa' : 'tarefas'} nesta semana. 💙`
              : 'Cada passo conta. A primeira conquista está a um toque.'}
          </ThemedText>
          {n.sequencia > 1 && (
            <ThemedText type="smallBold" themeColor="warm">
              🔥 {n.sequencia} dias seguidos de check-in
            </ThemedText>
          )}
        </View>
      </View>

      <View style={styles.grade}>
        {MEDALHAS.map((m) => {
          const valor = Math.min(m.valor(n), m.meta);
          const ganhou = valor >= m.meta;
          return (
            <View
              key={m.id}
              style={[
                styles.medalha,
                { backgroundColor: theme.background, opacity: ganhou ? 1 : 0.45 },
                ganhou && { borderColor: theme.warm },
              ]}>
              <ThemedText style={styles.emoji}>{m.emoji}</ThemedText>
              <ThemedText type="small" style={styles.centro}>
                {m.nome}
              </ThemedText>
              {!ganhou && (
                <ThemedText type="small" themeColor="textSecondary">
                  {valor}/{m.meta}
                </ThemedText>
              )}
            </View>
          );
        })}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  cartao: {
    alignSelf: 'stretch',
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.two,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
    gap: Spacing.one,
  },
  grade: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  medalha: {
    width: '48%',
    flexGrow: 1,
    alignItems: 'center',
    padding: Spacing.two,
    borderRadius: Spacing.three,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 2,
  },
  emoji: {
    fontSize: 30,
    lineHeight: 38,
  },
  centro: {
    textAlign: 'center',
  },
});
