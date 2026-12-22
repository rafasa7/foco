import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BotaoIcone } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { somarMinutos } from '@/store/rotinas';

// Escolher hora com dois botões, de 15 em 15 minutos: mais fácil que um relógio.
export function Hora({ valor, onMudar }: { valor: string; onMudar: (hora: string) => void }) {
  const theme = useTheme();
  const cor = { backgroundColor: theme.suave };
  return (
    <View style={styles.linha}>
      <BotaoIcone icone="minus" rotulo="15 minutos antes" onPress={() => onMudar(somarMinutos(valor, -15))} style={cor} />
      <ThemedText type="subtitulo" style={styles.hora} accessibilityLiveRegion="polite">
        {valor}
      </ThemedText>
      <BotaoIcone icone="plus" rotulo="15 minutos depois" onPress={() => onMudar(somarMinutos(valor, 15))} style={cor} />
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.three },
  hora: { minWidth: 84, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
