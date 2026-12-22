import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { usePerfil } from '@/store/perfil';

// Claro ou escuro: segue o celular, a não ser que a pessoa escolha em Ajustes.
export function useEscuro() {
  const sistema = useColorScheme();
  const aparencia = usePerfil((s) => s.aparencia);
  return aparencia === 'sistema' ? sistema === 'dark' : aparencia === 'escuro';
}

export function useTheme() {
  return Colors[useEscuro() ? 'dark' : 'light'];
}
