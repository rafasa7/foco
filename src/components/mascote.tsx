import { Image } from 'expo-image';
import { StyleSheet, View, type ViewStyle } from 'react-native';

// Foco, o cãozinho mascote (Aula 13).
//
// Um personagem que acompanha o dia dá "rosto" ao app: em vez de uma tela
// fria, alguém que começa junto, comemora junto e descansa junto.
// No TDAH isso ajuda no "body doubling": fazer algo com companhia é mais fácil.
//
// As ilustrações têm fundo branco; por isso cada uma fica dentro de uma
// "bolha" branca de cantos arredondados, que combina com o tema claro e o escuro.

const POSES = {
  mascote: require('../../assets/images/mascote/mascote.jpg'),
  comecando: require('../../assets/images/mascote/comecando.jpg'),
  concluida: require('../../assets/images/mascote/concluida.jpg'),
  distraido: require('../../assets/images/mascote/distraido.jpg'),
  lembrete: require('../../assets/images/mascote/lembrete.jpg'),
  pausa: require('../../assets/images/mascote/pausa.jpg'),
  sequencia: require('../../assets/images/mascote/sequencia.jpg'),
};

export type Pose = keyof typeof POSES;

type Props = {
  pose: Pose;
  tamanho?: number; // altura da bolha, em pontos
  style?: ViewStyle;
};

export function Mascote({ pose, tamanho = 160, style }: Props) {
  const largura = tamanho * 0.75; // as ilustrações são 3:4
  return (
    <View
      style={[
        styles.bolha,
        { width: largura, height: tamanho, borderRadius: Math.min(28, tamanho / 4) },
        style,
      ]}>
      <Image
        source={POSES[pose]}
        style={styles.imagem}
        contentFit="contain"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bolha: {
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    alignSelf: 'center',
  },
  imagem: {
    width: '100%',
    height: '100%',
  },
});
