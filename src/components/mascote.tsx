import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Ellipse } from 'react-native-svg';

import { Cenarios } from '@/constants/theme';
import { useMovimento } from '@/hooks/use-movimento';
import { useEscuro } from '@/hooks/use-theme';

// Foco, o cãozinho mascote. Ele começa junto, descansa junto e comemora junto.
// Nunca fica triste, nem cobra: se a pessoa some, ele só fica feliz com a volta.
//
// Imagens recortadas por scripts/recortar-mascote.mjs. "razao" = largura / altura.
const POSES = {
  mascote: { fonte: require('../../assets/images/mascote/mascote.webp'), razao: 0.62, descricao: 'Foco sorrindo' },
  comecando: { fonte: require('../../assets/images/mascote/comecando.webp'), razao: 0.71, descricao: 'Foco na mesa, com o timer' },
  concluida: { fonte: require('../../assets/images/mascote/concluida.webp'), razao: 0.72, descricao: 'Foco pulando de alegria' },
  distraido: { fonte: require('../../assets/images/mascote/distraido.webp'), razao: 0.67, descricao: 'Foco olhando uma borboleta' },
  lembrete: { fonte: require('../../assets/images/mascote/lembrete.webp'), razao: 0.86, descricao: 'Foco segurando um bilhete' },
  pausa: { fonte: require('../../assets/images/mascote/pausa.webp'), razao: 1.1, descricao: 'Foco dormindo na almofada' },
  sequencia: { fonte: require('../../assets/images/mascote/sequencia.webp'), razao: 0.67, descricao: 'Foco com um troféu' },
};

export type Pose = keyof typeof POSES;

type Props = {
  pose: Pose;
  altura?: number;
  sombra?: boolean;
  halo?: boolean; // no tema escuro, um céu claro atrás: o pelo preto não some no fundo
  pulo?: boolean; // comemoração: um salto só
  style?: StyleProp<ViewStyle>;
};

export function Mascote({ pose, altura = 160, sombra = true, halo = false, pulo = false, style }: Props) {
  const { fonte, razao, descricao } = POSES[pose];
  const largura = altura * razao;
  const movimento = useMovimento();
  const escuro = useEscuro();
  const lado = Math.max(largura, altura) * 1.02;

  const entrada = useSharedValue(0);
  const respiro = useSharedValue(0);
  const salto = useSharedValue(0);

  // Chega subindo de leve, respira duas vezes e fica quieto. Animação sem fim
  // ao lado de um texto rouba justamente a atenção que queremos proteger.
  useEffect(() => {
    if (!movimento) {
      entrada.set(1);
      respiro.set(0);
      salto.set(0);
      return;
    }
    entrada.set(0);
    entrada.set(withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) }));
    respiro.set(0);
    respiro.set(
      withDelay(
        500,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
            withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          ),
          2,
        ),
      ),
    );
    if (pulo) {
      salto.set(
        withSequence(
          withTiming(1, { duration: 280, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 420, easing: Easing.bounce }),
        ),
      );
    }
  }, [pose, movimento, pulo, entrada, respiro, salto]);

  const estiloCao = useAnimatedStyle(() => ({
    opacity: entrada.get(),
    transformOrigin: 'bottom',
    transform: [
      { translateY: (1 - entrada.get()) * 12 - salto.get() * altura * 0.14 },
      { scaleY: 1 + respiro.get() * 0.015 },
    ],
  }));
  const estiloSombra = useAnimatedStyle(() => ({
    opacity: entrada.get() * (1 - salto.get() * 0.5),
    transform: [{ scaleX: 1 - salto.get() * 0.3 }],
  }));

  return (
    <View style={[{ width: largura, height: altura }, style]}>
      {halo && escuro && (
        <View
          style={[
            styles.sombra,
            {
              width: lado,
              height: lado,
              borderRadius: lado / 2,
              left: (largura - lado) / 2,
              bottom: -altura * 0.06,
              backgroundColor: Cenarios.noite.ceu,
            },
          ]}
        />
      )}
      {sombra && (
        <Animated.View
          style={[
            styles.sombra,
            { width: largura, height: altura * 0.12, left: 0, bottom: -altura * 0.035 },
            estiloSombra,
          ]}>
          {/* Duas elipses sobrepostas dão uma borda macia, sem desfoque. */}
          <Svg width="100%" height="100%" viewBox="0 0 100 20" preserveAspectRatio="none">
            <Ellipse cx={50} cy={10} rx={50} ry={10} fill="#141E2D" opacity={0.1} />
            <Ellipse cx={50} cy={10} rx={42} ry={7} fill="#141E2D" opacity={0.16} />
          </Svg>
        </Animated.View>
      )}
      <Animated.View style={[StyleSheet.absoluteFill, estiloCao]}>
        <Image
          source={fonte}
          style={styles.imagem}
          contentFit="contain"
          contentPosition="bottom"
          accessibilityLabel={descricao}
          accessibilityIgnoresInvertColors
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  imagem: { width: '100%', height: '100%' },
  sombra: { position: 'absolute' },
});
