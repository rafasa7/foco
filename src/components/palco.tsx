import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { Mascote, type Pose } from '@/components/mascote';
import { ThemedText } from '@/components/themed-text';
import { Cenarios, Raio, Spacing } from '@/constants/theme';
import { useEscuro, useTheme } from '@/hooks/use-theme';
import { periodo } from '@/lib/datas';

// O quintal do Foco: céu, morros e o cãozinho em pé na grama. O céu acompanha
// a hora do dia, um jeito calmo de deixar o tempo visível.

type Props = {
  pose: Pose;
  alturaFoco?: number;
  altura: number; // sem contar a barra de status
  fala?: string; // balão do Foco
  topo?: ReactNode; // botões por cima do céu
  pulo?: boolean;
  chao?: number; // quanto de grama fica abaixo das patas
  style?: StyleProp<ViewStyle>;
};

export function Palco({ pose, alturaFoco = 170, altura, fala, topo, pulo, chao = 44, style }: Props) {
  const theme = useTheme();
  const escuro = useEscuro();
  const { top } = useSafeAreaInsets();
  const hora = escuro ? 'noite' : periodo();
  const c = Cenarios[hora];

  return (
    <View style={[styles.palco, { height: altura + top, backgroundColor: c.ceu }, style]}>
      <Svg
        style={StyleSheet.absoluteFill}
        width="100%"
        height="100%"
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMax slice">
        <Rect width={400} height={300} fill={c.ceu} />
        {hora === 'noite' ? (
          <G>
            <Circle cx={330} cy={72} r={20} fill={c.astro} />
            <Circle cx={339} cy={66} r={17} fill={c.ceu} />
            {[[60, 60], [118, 96], [204, 48], [270, 104], [372, 118], [28, 126]].map(([x, y], i) => (
              <Circle key={i} cx={x} cy={y} r={i % 2 ? 1.6 : 2.3} fill={c.astro} />
            ))}
          </G>
        ) : (
          <G>
            <Circle cx={hora === 'manha' ? 338 : 320} cy={hora === 'manha' ? 84 : 150} r={26} fill={c.astro} />
            <G fill={c.nuvem} opacity={0.75}>
              <Ellipse cx={70} cy={112} rx={34} ry={11} />
              <Ellipse cx={54} cy={104} rx={17} ry={12} />
              <Ellipse cx={80} cy={100} rx={20} ry={15} />
              <Ellipse cx={300} cy={132} rx={26} ry={8} />
              <Ellipse cx={310} cy={125} rx={14} ry={10} />
            </G>
          </G>
        )}
        <Path d="M0 214 C60 176 128 184 190 208 C250 230 330 172 400 198 V300 H0 Z" fill={c.longe} />
        <Path d="M0 246 C90 220 180 226 246 238 C310 250 360 238 400 228 V300 H0 Z" fill={c.perto} />
      </Svg>

      {topo && <View style={[styles.topo, { top: top + Spacing.two }]}>{topo}</View>}

      <View style={[styles.cena, { bottom: chao }]} pointerEvents="none">
        <Mascote pose={pose} altura={alturaFoco} pulo={pulo} />
        {!!fala && (
          <View style={[styles.balao, { backgroundColor: theme.card, marginBottom: alturaFoco * 0.42 }]}>
            <View style={[styles.rabicho, { backgroundColor: theme.card }]} />
            <ThemedText type="forte" accessibilityLiveRegion="polite">
              {fala}
            </ThemedText>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  palco: {
    alignSelf: 'stretch',
    overflow: 'hidden',
    borderBottomLeftRadius: Raio.palco,
    borderBottomRightRadius: Raio.palco,
  },
  topo: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 2,
  },
  cena: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    gap: Spacing.three,
  },
  balao: {
    flexShrink: 1,
    maxWidth: 210,
    borderRadius: 20,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
  },
  rabicho: {
    position: 'absolute',
    left: -5,
    bottom: 18,
    width: 14,
    height: 14,
    borderRadius: 3,
    transform: [{ rotate: '45deg' }],
  },
});
