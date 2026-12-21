/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

// Paleta calma do Foco (Aula 02):
// - fundo quase branco e quente no claro, cinza-azulado escuro no escuro
//   (branco puro e preto puro cansam a vista);
// - uma única cor de destaque (verde-sálvia), usada só no que importa agora;
// - sem vermelho: nada de cor de "erro" ou de bronca.
export const Colors = {
  light: {
    text: '#2B2D31',
    background: '#FAF8F5',
    backgroundElement: '#F0EDE8',
    backgroundSelected: '#E3EDE7',
    textSecondary: '#6B6F76',
    accent: '#5B8A72',
  },
  dark: {
    text: '#E8E6E3',
    background: '#17191C',
    backgroundElement: '#212428',
    backgroundSelected: '#26352E',
    textSecondary: '#A3A7AD',
    accent: '#8FBFA5',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
