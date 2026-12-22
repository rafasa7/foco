import { useEffect, useState } from 'react';

// A hora atual, atualizada a cada segundo enquanto "ligado".
export function useRelogio(ligado = true) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (!ligado) return;
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [ligado]);
  return agora;
}
