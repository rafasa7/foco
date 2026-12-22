import { useReducedMotion } from 'react-native-reanimated';

import { usePerfil } from '@/store/perfil';

// Pode animar? Só se o celular E a pessoa permitirem.
export function useMovimento() {
  const reduzido = useReducedMotion();
  const querMovimento = usePerfil((s) => s.movimento);
  return querMovimento && !reduzido;
}
