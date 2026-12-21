// Prepara as imagens do mascote Foco (Aula 13 - Design).
// Uso: node scripts/preparar-imagens.js "<pasta com as imagens originais>"
//
// - Diminui as ilustrações para o app ficar leve (assets/images/mascote/).
// - Gera o ícone do app, o ícone adaptativo do Android e a tela de abertura.
const path = require('path');
const fs = require('fs');
const Jimp = require('jimp-compact');

const origem = process.argv[2];
if (!origem) throw new Error('Informe a pasta das imagens originais.');
const raiz = path.join(__dirname, '..');
const imagens = path.join(raiz, 'assets', 'images');
const pastaMascote = path.join(imagens, 'mascote');
fs.mkdirSync(pastaMascote, { recursive: true });

const POSES = {
  mascote: 'foco-mascote.jpg',
  comecando: 'foco-comecando-tarefa.jpg',
  concluida: 'foco-tarefa-concluida.jpg',
  distraido: 'foco-distraido.jpg',
  lembrete: 'foco-lembrete.jpg',
  pausa: 'foco-pausa.jpg',
  sequencia: 'foco-sequencia-de-dias.jpg',
};

// Pinta de "cor" os pixels ligados à borda que passam no teste (flood fill).
function preencherDaBorda(img, teste, pintar) {
  const { width: w, height: h, data } = img.bitmap;
  const visto = new Uint8Array(w * h);
  const fila = [];
  const empurra = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x;
    if (visto[i]) return;
    const p = i * 4;
    if (!teste(data[p], data[p + 1], data[p + 2])) return;
    visto[i] = 1;
    fila.push(i);
  };
  for (let x = 0; x < w; x++) { empurra(x, 0); empurra(x, h - 1); }
  for (let y = 0; y < h; y++) { empurra(0, y); empurra(w - 1, y); }
  while (fila.length) {
    const i = fila.pop();
    pintar(data, i * 4);
    const x = i % w, y = (i / w) | 0;
    empurra(x + 1, y); empurra(x - 1, y); empurra(x, y + 1); empurra(x, y - 1);
  }
}

const azul = (r, g, b) => b > 140 && b - r > 50 && b - g > 20;
const quaseBranco = (r, g, b) => Math.min(r, g, b) > 225;

async function main() {
  // 1) Ilustrações, menores (600 px de largura).
  for (const [nome, arquivo] of Object.entries(POSES)) {
    const img = await Jimp.read(path.join(origem, arquivo));
    img.resize(600, Jimp.AUTO).quality(85);
    await img.writeAsync(path.join(pastaMascote, `${nome}.jpg`));
    const c = Jimp.intToRGBA(img.getPixelColor(3, 3));
    console.log(nome, 'fundo', c.r, c.g, c.b);
  }

  // 2) Ícone: recorta o quadrado azul e pinta os cantos brancos de azul.
  const ic = await Jimp.read(path.join(origem, 'foco-icone-app.jpg'));
  const meio = (ic.bitmap.height / 2) | 0;
  let esq = 0;
  while (!azul(...Object.values(Jimp.intToRGBA(ic.getPixelColor(esq, meio))).slice(0, 3))) esq++;
  let topo = 0;
  const meioX = (ic.bitmap.width / 2) | 0;
  while (!azul(...Object.values(Jimp.intToRGBA(ic.getPixelColor(meioX, topo))).slice(0, 3))) topo++;
  const lado = ic.bitmap.width - 2 * esq;
  const quadrado = ic.clone().crop(esq + 2, topo + 2, lado - 4, lado - 4);
  const borda = Jimp.intToRGBA(quadrado.getPixelColor(4, (lado / 2) | 0));
  // Cantos: tudo que é "menos azul" que o fundo (branco e a borda suavizada).
  preencherDaBorda(quadrado, (r, g, b) => b - r < 150, (d, p) => {
    d[p] = borda.r; d[p + 1] = borda.g; d[p + 2] = borda.b; d[p + 3] = 255;
  });
  await quadrado.clone().resize(1024, 1024).writeAsync(path.join(imagens, 'icon.png'));
  await quadrado.clone().resize(48, 48).writeAsync(path.join(imagens, 'favicon.png'));
  console.log('icone: borda', borda.r, borda.g, borda.b);

  // 3) Ícone adaptativo do Android: o cãozinho sem o fundo azul, centralizado.
  const cao = quadrado.clone();
  preencherDaBorda(cao, (r, g, b) => azul(r, g, b) || quaseBranco(r, g, b), (d, p) => {
    d[p + 3] = 0;
  });
  cao.autocrop({ cropOnlyFrames: false, tolerance: 0.001 });
  const frente = new Jimp(1024, 1024, 0x00000000);
  const alvo = 620; // cabe na "zona segura" do ícone adaptativo (66%)
  cao.scaleToFit(alvo, alvo);
  frente.composite(cao, (1024 - cao.bitmap.width) / 2, (1024 - cao.bitmap.height) / 2);
  await frente.writeAsync(path.join(imagens, 'android-icon-foreground.png'));

  const mono = frente.clone();
  mono.scan(0, 0, 1024, 1024, (x, y, p) => {
    mono.bitmap.data[p] = 255; mono.bitmap.data[p + 1] = 255; mono.bitmap.data[p + 2] = 255;
  });
  await mono.writeAsync(path.join(imagens, 'android-icon-monochrome.png'));

  // Fundo do ícone adaptativo: o mesmo azul, com o centro um pouco mais claro.
  const fundo = new Jimp(1024, 1024, 0xffffffff);
  const centro = Jimp.intToRGBA(quadrado.getPixelColor((lado / 2) | 0, 30));
  fundo.scan(0, 0, 1024, 1024, (x, y, p) => {
    const t = Math.min(1, Math.hypot(x - 512, y - 512) / 724);
    fundo.bitmap.data[p] = Math.round(centro.r * (1 - t) + borda.r * t);
    fundo.bitmap.data[p + 1] = Math.round(centro.g * (1 - t) + borda.g * t);
    fundo.bitmap.data[p + 2] = Math.round(centro.b * (1 - t) + borda.b * t);
  });
  await fundo.writeAsync(path.join(imagens, 'android-icon-background.png'));

  // 4) Tela de abertura: o mascote sentado.
  const abertura = await Jimp.read(path.join(origem, 'foco-mascote.jpg'));
  abertura.resize(600, Jimp.AUTO);
  await abertura.writeAsync(path.join(imagens, 'splash-icon.png'));
  console.log('pronto');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
