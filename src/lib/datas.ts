// Datas do Foco. Os dias são guardados como texto, "2026-12-22", no fuso
// do celular (toISOString usaria o fuso de Greenwich).

export function hojeTexto(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const VIRADA = 4; // hora em que o dia da rotina vira

// Para as rotinas, o dia só vira às 4h. À 0h30 você ainda está na noite de
// ontem: o que marcar vale para ela, e não para a noite seguinte.
export function diaDaRotina(agora = new Date()) {
  const d = new Date(agora);
  d.setHours(d.getHours() - VIRADA);
  return hojeTexto(d);
}

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export function deTexto(dia: string) {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function nomeDoDia(dia: string) {
  const hoje = new Date();
  if (dia === hojeTexto(hoje)) return 'Hoje';
  const amanha = new Date();
  amanha.setDate(hoje.getDate() + 1);
  if (dia === hojeTexto(amanha)) return 'Amanhã';
  const d = deTexto(dia);
  return `${SEMANA[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`;
}

export function horaTexto(d: Date) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// "hoje, 18:00" · "amanhã, 09:00" · "sex, 25/12, 09:00"
export function formatarQuando(d: Date) {
  return `${nomeDoDia(hojeTexto(d)).toLowerCase()}, ${horaTexto(d)}`;
}

export function daquiA(minutos: number) {
  return new Date(Date.now() + minutos * 60_000);
}

export function amanhaAs(hora: number) {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hora, 0, 0, 0);
  return d;
}

export type Periodo = 'manha' | 'tarde' | 'noite';

export function periodo(d = new Date()): Periodo {
  const h = d.getHours();
  if (h >= 5 && h < 12) return 'manha';
  if (h >= 12 && h < 18) return 'tarde';
  return 'noite';
}
