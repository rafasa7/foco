// Recorta o fundo branco das poses do Foco e salva em WebP transparente.
//
// Só precisa rodar de novo se as ilustrações (.jpg) mudarem:
//   npm install --no-save @imgly/background-removal-node
//   node scripts/recortar-mascote.mjs
//
// 1) Um modelo de IA (roda no computador, sem internet) separa o cãozinho do fundo.
// 2) Na borda do pelo, tiramos o "halo" branco que sobra do fundo original.
// 3) Cortamos as sobras e salvamos. Sombra, confete e "zzz" são desenhados pelo app.
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// FERRAMENTAS permite usar bibliotecas instaladas em outra pasta.
const require = createRequire(path.join(process.env.FERRAMENTAS ?? process.cwd(), 'x.js'));
const { removeBackground } = require('@imgly/background-removal-node');
const sharp = require('sharp');
const modelos = pathToFileURL(path.dirname(require.resolve('@imgly/background-removal-node')) + '/').href;

const pasta = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/images/mascote');
const POSES = ['mascote', 'comecando', 'concluida', 'distraido', 'lembrete', 'pausa', 'sequencia'];

for (const pose of POSES) {
  const jpg = path.join(pasta, `${pose}.jpg`);
  const blob = await removeBackground(pathToFileURL(jpg).href, { model: 'medium', publicPath: modelos });
  const { data: recorte, info } = await sharp(Buffer.from(await blob.arrayBuffer()))
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const src = await sharp(jpg).resize(w, h).removeAlpha().raw().toBuffer();
  const luz = (i) => (src[i * 3] + src[i * 3 + 1] + src[i * 3 + 2]) / 3;
  const alfa = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) alfa[i] = recorte[i * 4 + 3];

  // O modelo não reconhece o bilhete amarelo nem a pata que o segura:
  // ali o fundo é branco puro, então basta separar pelo brilho e pela cor.
  if (pose === 'lembrete') {
    for (let y = Math.round(h * 0.45); y < h * 0.745; y++)
      for (let x = Math.round(w * 0.62); x < w; x++) {
        const i = y * w + x;
        const azul = src[i * 3 + 2];
        alfa[i] = Math.max(alfa[i], Math.max(0, Math.min(255, (244 - azul) * 12)));
      }
  }

  // "Fora" é só o que se liga à borda da imagem ou é um vão grande (ex.: entre
  // as pernas da mesa). Furinhos dentro do cãozinho (olho, troféu) são tapados.
  const grupo = new Int32Array(w * h).fill(-1);
  for (let s = 0; s < w * h; s++) {
    if (grupo[s] >= 0 || alfa[s] >= 128) continue;
    const mancha = [s];
    grupo[s] = s;
    let tocaBorda = false;
    for (let k = 0; k < mancha.length; k++) {
      const i = mancha[k];
      const x = i % w;
      const y = (i / w) | 0;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) tocaBorda = true;
      for (const v of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
        if (v >= 0 && v < w * h && grupo[v] < 0 && alfa[v] < 128) {
          grupo[v] = s;
          mancha.push(v);
        }
    }
    if (!tocaBorda && mancha.length < 160) for (const i of mancha) alfa[i] = 255;
  }

  const saida = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let a = alfa[i] / 255;
      let cor = [src[i * 3], src[i * 3 + 1], src[i * 3 + 2]];
      if (a > 0) {
        // Perto da borda? Mede a cor "de verdade" do pelo na vizinhança.
        let fora = 0;
        let soma = [0, 0, 0];
        let peso = 0;
        for (let dy = -5; dy <= 5; dy++)
          for (let dx = -5; dx <= 5; dx++) {
            const xx = x + dx;
            const yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            const v = yy * w + xx;
            if (alfa[v] < 60) fora++;
            else {
              // Os pixels escuros pesam mais: os claros podem ser o próprio halo.
              const p = (1 - luz(v) / 256) ** 4;
              peso += p;
              for (let c = 0; c < 3; c++) soma[c] += src[v * 3 + c] * p;
            }
          }
        const ref = soma.map((c) => c / peso);
        const luzRef = (ref[0] + ref[1] + ref[2]) / 3;
        const neutro = Math.max(...cor) - Math.min(...cor) < 36;
        if (fora > 3 && neutro && luzRef < 80 && luz(i) > luzRef) {
          // Pixel = pelo escuro + fundo branco. Desfaz a mistura, com transição suave.
          const real = (255 - luz(i)) / (255 - luzRef);
          a = Math.min(a, Math.max(0, Math.min(1, real * 1.15)) ** 1.4);
          cor = ref.map(Math.round);
        }
      }
      saida[i * 4] = cor[0];
      saida[i * 4 + 1] = cor[1];
      saida[i * 4 + 2] = cor[2];
      saida[i * 4 + 3] = Math.round(a * 255);
    }

  const final = await sharp(await sharp(saida, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer())
    .trim({ threshold: 20 })
    .webp({ quality: 88, alphaQuality: 95 })
    .toFile(path.join(pasta, `${pose}.webp`));
  console.log(pose, final.width, final.height, Math.round(final.size / 1024) + ' KB');
}
