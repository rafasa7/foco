import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Raio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePerfil } from '@/store/perfil';

// As peças de que todas as telas são feitas. Mudou aqui, mudou no app todo.
// Alvos de toque: no mínimo 48; botões principais, 56 (64 no modo ilustrado).

export type NomeIcone = keyof typeof MaterialCommunityIcons.glyphMap;

export function Icone({ nome, tamanho = 24, cor }: { nome: string; tamanho?: number; cor?: string }) {
  const theme = useTheme();
  return <MaterialCommunityIcons name={nome as NomeIcone} size={tamanho} color={cor ?? theme.text} />;
}

// Progresso em pegadas: cheia = feita, clarinha = ainda vem.
export function Pegada({ feita, tamanho = 20, cor }: { feita: boolean; tamanho?: number; cor?: string }) {
  const theme = useTheme();
  return (
    <View style={{ opacity: feita ? 1 : 0.35 }}>
      <Icone nome="paw" tamanho={tamanho} cor={feita ? (cor ?? theme.accent) : theme.borda} />
    </View>
  );
}

export function Cartao({ style, ...rest }: ViewProps) {
  const theme = useTheme();
  return <View style={[styles.cartao, { backgroundColor: theme.card }, style]} {...rest} />;
}

type BotaoProps = {
  rotulo: string;
  onPress: () => void;
  icone?: string;
  tipo?: 'principal' | 'suave' | 'texto';
  desativado?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Botao({ rotulo, onPress, icone, tipo = 'principal', desativado, style }: BotaoProps) {
  const theme = useTheme();
  const ilustrado = usePerfil((s) => s.ilustrado);
  const fundo = { principal: theme.accent, suave: theme.suave, texto: 'transparent' }[tipo];
  const cor = tipo === 'principal' ? 'onAccent' : tipo === 'suave' ? 'text' : 'accent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!desativado }}
      disabled={desativado}
      onPress={onPress}
      style={({ pressed }) => [
        styles.botao,
        {
          backgroundColor: fundo,
          minHeight: tipo === 'texto' ? 48 : ilustrado ? 64 : 56,
          opacity: desativado ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}>
      {icone && <Icone nome={icone} tamanho={22} cor={theme[cor]} />}
      <ThemedText type="forte" themeColor={cor} style={styles.rotulo}>
        {rotulo}
      </ThemedText>
    </Pressable>
  );
}

export function BotaoIcone({
  icone,
  rotulo,
  onPress,
  cor,
  style,
}: {
  icone: string;
  rotulo: string; // lido pelo leitor de tela
  onPress: () => void;
  cor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={onPress}
      style={({ pressed }) => [
        styles.botaoIcone,
        { backgroundColor: theme.card, opacity: pressed ? 0.7 : 1 },
        style,
      ]}>
      <Icone nome={icone} cor={cor} />
    </Pressable>
  );
}

export function Opcao({
  rotulo,
  icone,
  ativa = false,
  onPress,
}: {
  rotulo: string;
  icone?: string;
  ativa?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: ativa }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.opcao,
        { backgroundColor: ativa ? theme.accent : theme.suave, opacity: pressed ? 0.75 : 1 },
      ]}>
      {icone && <Icone nome={icone} tamanho={20} cor={ativa ? theme.onAccent : theme.text} />}
      <ThemedText type="small" themeColor={ativa ? 'onAccent' : 'text'}>
        {rotulo}
      </ThemedText>
    </Pressable>
  );
}

export function Opcoes({ children }: { children: ReactNode }) {
  return <View style={styles.opcoes}>{children}</View>;
}

export function Campo({ style, ...rest }: TextInputProps) {
  const theme = useTheme();
  return (
    <TextInput
      placeholderTextColor={theme.textSecondary}
      style={[
        styles.campo,
        { color: theme.text, backgroundColor: theme.card, borderColor: theme.borda },
        style,
      ]}
      {...rest}
    />
  );
}

// Círculo de concluir, com a forma da medalhinha da coleira do Foco.
export function Medalhinha({
  feita,
  rotulo,
  onPress,
}: {
  feita: boolean;
  rotulo: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={rotulo}
      accessibilityState={{ checked: feita }}
      onPress={onPress}
      style={styles.medalhinha}>
      <View
        style={[
          styles.circulo,
          { borderColor: feita ? theme.accent : theme.borda },
          feita && { backgroundColor: theme.accent },
        ]}>
        {feita && <Icone nome="paw" tamanho={17} cor={theme.onAccent} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cartao: { borderRadius: Raio.cartao, padding: Spacing.four, gap: Spacing.three },
  botao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Raio.total,
  },
  rotulo: { textAlign: 'center', flexShrink: 1 },
  botaoIcone: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  opcao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    borderRadius: Raio.total,
  },
  opcoes: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  campo: {
    fontFamily: Fonts.texto,
    fontSize: 18,
    minHeight: 56,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Raio.campo,
    borderWidth: 1.5,
  },
  medalhinha: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  circulo: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
