// Gera assets/sounds/conquista.wav (Aula 10): duas notas suaves, meio segundo.
// Feito em código para não depender de som baixado da internet.
const fs = require('fs');
const path = require('path');

const taxa = 22050;
const duracao = 0.6;
const total = Math.floor(taxa * duracao);
const notas = [
  { freq: 659.25, inicio: 0 }, // Mi
  { freq: 987.77, inicio: 0.12 }, // Si
];

const dados = Buffer.alloc(total * 2);
for (let i = 0; i < total; i++) {
  const t = i / taxa;
  let v = 0;
  for (const n of notas) {
    const dt = t - n.inicio;
    if (dt < 0) continue;
    const ataque = Math.min(1, dt / 0.01); // evita "clique" no começo
    v += Math.sin(2 * Math.PI * n.freq * dt) * Math.exp(-dt * 6) * ataque * 0.35;
  }
  dados.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2);
}

const cab = Buffer.alloc(44);
cab.write('RIFF', 0);
cab.writeUInt32LE(36 + dados.length, 4);
cab.write('WAVE', 8);
cab.write('fmt ', 12);
cab.writeUInt32LE(16, 16);
cab.writeUInt16LE(1, 20); // PCM
cab.writeUInt16LE(1, 22); // mono
cab.writeUInt32LE(taxa, 24);
cab.writeUInt32LE(taxa * 2, 28);
cab.writeUInt16LE(2, 32);
cab.writeUInt16LE(16, 34);
cab.write('data', 36);
cab.writeUInt32LE(dados.length, 40);

const destino = path.join(__dirname, '..', 'assets', 'sounds', 'conquista.wav');
fs.mkdirSync(path.dirname(destino), { recursive: true });
fs.writeFileSync(destino, Buffer.concat([cab, dados]));
console.log('ok', destino);
