import { create } from 'zustand';

// Avisos curtos no pé da tela, com "Desfazer" quando dá para voltar atrás,
// e a festa do Foco quando uma tarefa inteira termina.

type Aviso = { texto: string; acao?: { rotulo: string; fazer: () => void } };
type Festa = { titulo: string; frase: string; desfazer?: () => void };

type EstadoAviso = {
  aviso: Aviso | null;
  festa: Festa | null;
  avisar: (texto: string, acao?: Aviso['acao']) => void;
  festejar: (f: Festa) => void;
  fecharAviso: () => void;
  fecharFesta: () => void;
};

export const useAviso = create<EstadoAviso>((set) => ({
  aviso: null,
  festa: null,
  avisar: (texto, acao) => set({ aviso: { texto, acao } }),
  festejar: (festa) => set({ festa, aviso: null }),
  fecharAviso: () => set({ aviso: null }),
  fecharFesta: () => set({ festa: null }),
}));
