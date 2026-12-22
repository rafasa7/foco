import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Raio, Spacing } from '@/constants/theme';
import { useMovimento } from '@/hooks/use-movimento';
import { useTheme } from '@/hooks/use-theme';
import { useAviso } from '@/store/aviso';

// Aviso no pé da tela. Com "Desfazer", espera 8 segundos: dá tempo de perceber.
export function Aviso() {
  const aviso = useAviso((s) => s.aviso);
  const fechar = useAviso((s) => s.fecharAviso);
  const theme = useTheme();
  const movimento = useMovimento();
  const { bottom } = useSafeAreaInsets();

  useEffect(() => {
    if (!aviso) return;
    const id = setTimeout(fechar, aviso.acao ? 8000 : 5000);
    return () => clearTimeout(id);
  }, [aviso, fechar]);

  if (!aviso) return null;
  return (
    <View style={[styles.lugar, { bottom: bottom + 152 }]} pointerEvents="box-none">
      <Animated.View
        key={aviso.texto}
        entering={movimento ? FadeInDown.duration(220) : undefined}
        exiting={movimento ? FadeOut.duration(150) : undefined}
        accessibilityLiveRegion="polite"
        style={[styles.caixa, { backgroundColor: theme.text }]}>
        <ThemedText type="small" themeColor="background" style={styles.texto}>
          {aviso.texto}
        </ThemedText>
        {aviso.acao && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              aviso.acao?.fazer();
              fechar();
            }}
            style={styles.acao}>
            <ThemedText type="forte" themeColor="background" style={styles.sublinhado}>
              {aviso.acao.rotulo}
            </ThemedText>
          </Pressable>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  lugar: { position: 'absolute', left: Spacing.three, right: Spacing.three, alignItems: 'center' },
  caixa: {
    width: '100%',
    maxWidth: 480,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingLeft: Spacing.four,
    paddingRight: Spacing.two,
    paddingVertical: Spacing.one,
    minHeight: 56,
    borderRadius: Raio.campo,
  },
  texto: { flex: 1 },
  acao: { minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.three },
  sublinhado: { textDecorationLine: 'underline' },
});
