import { useMemo } from 'react';
import { Modal, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';

import { Palco } from '@/components/palco';
import { ThemedText } from '@/components/themed-text';
import { Botao } from '@/components/ui';
import { Raio, Spacing } from '@/constants/theme';
import { useMovimento } from '@/hooks/use-movimento';
import { useTheme } from '@/hooks/use-theme';
import { useAviso } from '@/store/aviso';

// A festa do Foco: aparece ao concluir uma tarefa, em qualquer tela do app.
// Fica até a pessoa tocar (nada de sumir sozinha) e deixa desfazer o engano.
export function Festa() {
  const festa = useAviso((s) => s.festa);
  const fechar = useAviso((s) => s.fecharFesta);
  const theme = useTheme();
  const movimento = useMovimento();

  return (
    <Modal visible={festa != null} transparent animationType="fade" onRequestClose={fechar}>
      <View style={styles.fundo}>
        {festa && (
          <View style={[styles.cartao, { backgroundColor: theme.card }]} accessibilityViewIsModal>
            <Palco pose="concluida" alturaFoco={200} altura={260} chao={34} pulo style={styles.palco} />
            <View style={styles.textos}>
              <ThemedText type="subtitulo" style={styles.centro}>
                {festa.frase}
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.centro} numberOfLines={3}>
                {festa.titulo}
              </ThemedText>
              <Botao rotulo="Continuar" onPress={fechar} style={styles.largo} />
              {festa.desfazer && (
                <Botao
                  tipo="texto"
                  rotulo="Ainda não terminei"
                  onPress={() => {
                    festa.desfazer?.();
                    fechar();
                  }}
                />
              )}
            </View>
          </View>
        )}
        {festa && movimento && <Confete />}
      </View>
    </Modal>
  );
}

const CORES = ['#1D5AA6', '#F0B27A', '#FFE3A3', '#86B596', '#D9708A'];

// Uma chuva só, de dois segundos, e acabou.
function Confete() {
  const { width, height } = useWindowDimensions();
  const pecas = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        x: ((i * 61) % 100) / 100,
        cor: CORES[i % CORES.length],
        atraso: (i * 47) % 500,
        giro: (i % 2 ? 1 : -1) * (180 + ((i * 53) % 240)),
        lado: (i % 2 ? 1 : -1) * (12 + ((i * 17) % 34)),
        redondo: i % 3 === 0,
      })),
    [],
  );
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {pecas.map((p, i) => (
        <Animated.View
          key={i}
          entering={new Keyframe({
            0: { opacity: 1, transform: [{ translateY: 0 }, { translateX: 0 }, { rotate: '0deg' }] },
            75: { opacity: 1 },
            100: {
              opacity: 0,
              transform: [
                { translateY: height * 0.8 },
                { translateX: p.lado },
                { rotate: `${p.giro}deg` },
              ],
              easing: Easing.in(Easing.quad),
            },
          })
            .duration(1700)
            .delay(p.atraso)}
          style={[
            styles.peca,
            { left: p.x * width, backgroundColor: p.cor, borderRadius: p.redondo ? 6 : 2 },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fundo: {
    flex: 1,
    backgroundColor: 'rgba(10,18,28,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
  },
  cartao: { width: '100%', maxWidth: 400, borderRadius: Raio.palco, overflow: 'hidden' },
  palco: { height: 260, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  textos: { padding: Spacing.four, gap: Spacing.two, alignItems: 'center' },
  centro: { textAlign: 'center' },
  largo: { alignSelf: 'stretch', marginTop: Spacing.two },
  // Nasce acima da tela: depois da animação, continua fora de vista.
  peca: { position: 'absolute', top: -20, width: 9, height: 13 },
});
