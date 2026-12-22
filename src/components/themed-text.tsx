import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'titulo' | 'subtitulo' | 'secao' | 'default' | 'forte' | 'small';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor = 'text', ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const titulo = type === 'titulo' || type === 'subtitulo' || type === 'secao';
  return (
    <Text
      accessibilityRole={titulo ? 'header' : undefined}
      style={[{ color: theme[themeColor] }, styles[type], style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  titulo: { fontFamily: Fonts.titulo, fontSize: 32, lineHeight: 38, letterSpacing: -0.5 },
  subtitulo: { fontFamily: Fonts.titulo, fontSize: 25, lineHeight: 31, letterSpacing: -0.3 },
  secao: { fontFamily: Fonts.titulo, fontSize: 20, lineHeight: 26 },
  default: { fontFamily: Fonts.texto, fontSize: 18, lineHeight: 27 },
  forte: { fontFamily: Fonts.forte, fontSize: 18, lineHeight: 25 },
  small: { fontFamily: Fonts.texto, fontSize: 16, lineHeight: 23 },
});
