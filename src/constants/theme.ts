/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

// Paleta calma do Foco (Aula 02, refeita na Aula 13 com as cores do mascote):
// - fundo quase branco e quente no claro, cinza-azulado escuro no escuro
//   (branco puro e preto puro cansam a vista);
// - destaque azul, o mesmo da coleira e do ícone do Foco, usado só no que importa agora;
// - "quente" (caramelo do pelo) só para comemorar: sequência e conquistas;
// - sem vermelho: nada de cor de "erro" ou de bronca.
export const Colors = {
  light: {
    text: '#23262B',
    background: '#F8F7F4',
    backgroundElement: '#EEEDE9',
    backgroundSelected: '#E2EBF9',
    textSecondary: '#666B73',
    accent: '#2A6BD1',
    warm: '#A8622A',
  },
  dark: {
    text: '#E9E8E5',
    background: '#14171C',
    backgroundElement: '#1F232A',
    backgroundSelected: '#1E2C42',
    textSecondary: '#A2A7AF',
    accent: '#8AB6F4',
    warm: '#E3A66C',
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
