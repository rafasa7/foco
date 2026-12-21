import { StyleSheet } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// Aba "Agora": só o próximo passo. Uma coisa por tela.
export default function AgoraScreen() {
  const theme = useTheme();

  return (
    <Screen title="Agora" subtitle="Olá, Rafael. Um passo de cada vez.">
      {/* Cartão do próximo passo: a única coisa com cor de destaque na tela. */}
      <ThemedView
        type="backgroundElement"
        style={[styles.card, { borderLeftColor: theme.accent }]}>
        <ThemedText type="smallBold" themeColor="accent">
          PRÓXIMO PASSO
        </ThemedText>
        <ThemedText>Aqui vai aparecer o seu próximo passo.</ThemedText>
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
