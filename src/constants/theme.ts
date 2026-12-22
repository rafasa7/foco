import '@/global.css';

// Visual do Foco 2.0: "coleira e céu".
//
// - Azul da coleira para agir; superfícies de céu claro, que fazem o caramelo
//   e o preto do pelo saltarem. Creme sumiria com o pelo; cinza apagaria tudo.
// - Caramelo só para comemorar.
// - Sem vermelho de "erro" ou "atrasado": nada aqui dá bronca.
// - Todo texto tem contraste de pelo menos 4,5:1 com o fundo (WCAG AA).
export const Colors = {
  light: {
    text: '#1E1A18',
    textSecondary: '#51606F',
    background: '#E8F0F7',
    card: '#FFFFFF',
    suave: '#D6E5F3', // botão secundário, opção escolhida
    accent: '#1D5AA6',
    onAccent: '#FFFFFF',
    warm: '#8F4B17',
    warmSuave: '#FBE6D2',
    borda: '#6F8296',
    linha: '#D3DEE8', // divisórias, só decorativas
  },
  dark: {
    text: '#F3EEE7',
    textSecondary: '#B3C2D1',
    background: '#0F1B2A',
    card: '#1A2A3D',
    suave: '#27405C',
    accent: '#93C1F3',
    onAccent: '#0F1B2A',
    warm: '#F0B27A',
    warmSuave: '#43301F',
    borda: '#7389A0',
    linha: '#2A3E55',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

// O cenário onde o Foco vive, conforme a hora do dia. O céu nunca é escuro
// demais: o pelo preto precisa aparecer também à noite.
export const Cenarios = {
  manha: { ceu: '#BFD8EE', astro: '#FFE3A3', longe: '#A9CBB4', perto: '#86B596', nuvem: '#FFFFFF' },
  tarde: { ceu: '#F6D3B3', astro: '#FFF1D0', longe: '#C9B78F', perto: '#A3A877', nuvem: '#FFF3E6' },
  noite: { ceu: '#6C8FBA', astro: '#F7F0DA', longe: '#5B83A0', perto: '#4C7A85', nuvem: '#86A5C9' },
} as const;

// Bricolage Grotesque tem personalidade para títulos; Atkinson Hyperlegible
// foi desenhada para que letras parecidas (I, l, 1) não se confundam.
export const Fonts = {
  titulo: 'BricolageGrotesque_700Bold',
  texto: 'AtkinsonHyperlegibleNext_400Regular',
  forte: 'AtkinsonHyperlegibleNext_600SemiBold',
} as const;

export const Spacing = { half: 2, one: 4, two: 8, three: 16, four: 24, five: 32, six: 64 } as const;
export const Raio = { campo: 16, cartao: 24, palco: 36, total: 999 } as const;
export const MaxContentWidth = 560;
