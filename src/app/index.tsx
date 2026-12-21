import { StyleSheet } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTarefas } from '@/store/tarefas';

// Aba "Agora": só o próximo passo. Uma coisa por tela.
// Por enquanto, o próximo passo é a tarefa pendente mais antiga.
// Na Aula 05 ele vira o primeiro passo pequeno dessa tarefa.
export default function AgoraScreen() {
  const theme = useTheme();
  const tarefas = useTarefas((s) => s.tarefas);

  const pendentes = tarefas.filter((t) => !t.feita);
  const proxima = pendentes[pendentes.length - 1]; // a lista vem das mais novas para as mais antigas

  return (
    <Screen title="Agora" subtitle="Olá, Rafael. Um passo de cada vez.">
      {/* Cartão do próximo passo: a única coisa com cor de destaque na tela. */}
      <ThemedView
        type="backgroundElement"
        style={[styles.card, { borderLeftColor: theme.accent }]}>
        <ThemedText type="smallBold" themeColor="accent">
          PRÓXIMO PASSO
        </ThemedText>
        <ThemedText>
          {proxima ? proxima.titulo : 'Nada pendente. Toque no + quando lembrar de algo.'}
        </ThemedText>
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'stretch',
    padding: Spacing.four,
    borderRadius: Spacing.three,
    borderLeftWidth: 6,
    gap: Spacing.two,
  },
});
