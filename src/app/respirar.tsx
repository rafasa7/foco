import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Mascote } from '@/components/mascote';
import { Tela, voltar } from '@/components/tela';
import { ThemedText } from '@/components/themed-text';
import { Botao } from '@/components/ui';
import { Cenarios, Spacing } from '@/constants/theme';
import { useMovimento } from '@/hooks/use-movimento';
import { useEscuro } from '@/hooks/use-theme';

const PUXAR = 4; // segundos
const SOLTAR = 6;
const VOLTAS = 6; // 6 x 10 s = 1 minuto

// Um minuto de respiração com o Foco. É um apoio para acalmar, não um
// tratamento: no fim, oferece um passo pequeno ou parar por hoje.
export default function Respirar() {
  const movimento = useMovimento();
  const escuro = useEscuro();
  const [segundo, setSegundo] = useState(0);
  const tamanho = useSharedValue(0.72);

  const fim = segundo >= VOLTAS * (PUXAR + SOLTAR);
  const puxando = segundo % (PUXAR + SOLTAR) < PUXAR;

  useEffect(() => {
    if (fim) return;
    const id = setInterval(() => setSegundo((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [fim]);

  useEffect(() => {
    if (!movimento) return;
    tamanho.set(
      withTiming(puxando && !fim ? 1 : 0.72, {
        duration: (puxando ? PUXAR : SOLTAR) * 1000,
        easing: Easing.inOut(Easing.sin),
      }),
    );
  }, [puxando, fim, movimento, tamanho]);

  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: tamanho.get() }] }));

  return (
    <Tela>
      <View style={styles.coluna}>
        <View style={styles.roda}>
          <Animated.View
            style={[
              styles.circulo,
              { backgroundColor: escuro ? Cenarios.noite.ceu : Cenarios.manha.ceu },
              estilo,
            ]}
          />
          <Mascote pose="pausa" altura={128} />
        </View>
        <ThemedText type="titulo" style={styles.centro} accessibilityLiveRegion="polite">
          {fim ? 'Muito bem' : puxando ? 'Puxe o ar' : 'Solte devagar'}
        </ThemedText>
        {fim ? (
          <>
            <ThemedText themeColor="textSecondary" style={styles.centro}>
              Quer dar um passo pequeno, ou parar por hoje? Os dois estão certos.
            </ThemedText>
            <Botao rotulo="Um passo pequeno" onPress={() => router.dismissTo('/')} style={styles.largo} />
            <Botao tipo="suave" rotulo="Parar por hoje" onPress={voltar} style={styles.largo} />
          </>
        ) : (
          <Botao tipo="texto" rotulo="Encerrar" onPress={voltar} />
        )}
      </View>
    </Tela>
  );
}

const styles = StyleSheet.create({
  coluna: { alignItems: 'center', gap: Spacing.three },
  centro: { textAlign: 'center' },
  largo: { alignSelf: 'stretch' },
  roda: { width: 300, height: 300, alignItems: 'center', justifyContent: 'center' },
  circulo: { position: 'absolute', width: 300, height: 300, borderRadius: 150 },
});
