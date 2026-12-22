import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Mascote, type Pose } from '@/components/mascote';
import { Tela, voltar } from '@/components/tela';
import { ThemedText } from '@/components/themed-text';
import { Botao } from '@/components/ui';
import { Cenarios, Spacing } from '@/constants/theme';
import { useRelogio } from '@/hooks/use-relogio';
import { useEscuro, useTheme } from '@/hooks/use-theme';
import { comNome, usePerfil } from '@/store/perfil';
import { escolherProximo, useTarefas } from '@/store/tarefas';
import { relogio, tempoRestante, useTimer, type Timer } from '@/store/timer';

const OPCOES = [5, 15, 25];

// Timer: o Foco trabalha dentro de um anel que encolhe. "Faltam 12 minutos"
// é abstrato para quem tem TDAH; ver o anel diminuir deixa o tempo concreto.
export default function TimerScreen() {
  const { tarefaId } = useLocalSearchParams<{ tarefaId?: string }>();
  const timer = useTimer((s) => s.timer);
  const [resultado, setResultado] = useState<{ previsto: number; real: number } | null>(null);

  if (timer) return <Andando timer={timer} onResultado={setResultado} />;
  if (resultado) return <Resultado {...resultado} />;
  return <Escolher tarefaId={tarefaId ? Number(tarefaId) : null} />;
}

// ---------- 1. Quanto tempo? ----------

function Escolher({ tarefaId }: { tarefaId: number | null }) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const { tarefas, passos } = useTarefas();
  const { iniciar, fator } = useTimer();
  const tarefa = tarefas.find((t) => t.id === tarefaId && !t.feita);
  const passo = tarefa ? passos.find((p) => p.tarefa_id === tarefa.id && !p.feito) : undefined;

  if (!tarefa) {
    return (
      <Tela>
        <Centro>
          <Mascote pose="pausa" altura={150} halo />
          <ThemedText type="subtitulo" style={styles.centro}>
            Nenhum timer andando
          </ThemedText>
          <Botao rotulo="Voltar" onPress={voltar} />
        </Centro>
      </Tela>
    );
  }

  const texto = passo?.texto ?? tarefa.titulo;
  return (
    <Tela>
      <Centro>
        <Mascote pose="comecando" altura={180} halo />
        <ThemedText type="subtitulo" style={styles.centro}>
          {texto}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.centro}>
          Quanto tempo você acha que leva?
        </ThemedText>
        <View style={styles.opcoes}>
          {OPCOES.map((m) => (
            <Pressable
              key={m}
              accessibilityRole="button"
              accessibilityLabel={`${m} minutos`}
              onPress={() =>
                iniciar(db, { tipo: 'foco', tarefaId: tarefa.id, passoId: passo?.id ?? null, texto }, m)
              }
              style={({ pressed }) => [
                styles.opcao,
                { backgroundColor: theme.card, borderColor: theme.accent, transform: [{ scale: pressed ? 0.95 : 1 }] },
              ]}>
              <ThemedText type="titulo" themeColor="accent">
                {m}
              </ThemedText>
              <ThemedText type="small">min</ThemedText>
            </Pressable>
          ))}
        </View>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centro}>
          {fator && fator >= 1.25
            ? `Suas tarefas costumam levar ${fator.toFixed(1).replace('.', ',')} vezes o previsto. Pode escolher com folga.`
            : 'Na dúvida, comece com 5. Começar é a parte mais difícil.'}
        </ThemedText>
      </Centro>
    </Tela>
  );
}

// ---------- 2. Andando, em pausa ou no fim ----------

function Andando({
  timer,
  onResultado,
}: {
  timer: Timer;
  onResultado: (r: { previsto: number; real: number } | null) => void;
}) {
  const db = useSQLiteContext();
  const { nome, vibracao } = usePerfil();
  const { pausar, continuar, maisCinco, encerrar } = useTimer();
  const agora = useRelogio();
  const falta = tempoRestante(timer, agora);
  const pausado = timer.retomado == null;
  const acabou = !pausado && falta <= 0;
  const descanso = timer.tipo === 'pausa';

  // Só segura a tela acesa enquanto o tempo corre.
  useEffect(() => {
    if (pausado || acabou) return;
    activateKeepAwakeAsync('timer').catch(() => {});
    return () => {
      Promise.resolve()
        .then(() => deactivateKeepAwake('timer'))
        .catch(() => {});
    };
  }, [pausado, acabou]);

  // Vibra uma vez, e só se o fim acabou de acontecer com a tela aberta.
  const { fim } = timer;
  useEffect(() => {
    if (acabou && vibracao && Date.now() - fim < 3000) Vibration.vibrate([0, 350, 180, 350]);
  }, [acabou, vibracao, fim]);

  async function terminei() {
    const { tarefas, passos, marcarPasso, concluir } = useTarefas.getState();
    const resultado = await encerrar(db, true);
    const passo = passos.find((p) => p.id === timer.passoId && !p.feito);
    const tarefa = tarefas.find((t) => t.id === timer.tarefaId && !t.feita);
    if (passo) await marcarPasso(db, passo);
    else if (tarefa && timer.passoId == null) await concluir(db, tarefa);
    if (resultado) onResultado(resultado);
    else voltar();
  }

  async function parar() {
    await encerrar(db, false);
    voltar();
  }

  let pose: Pose = descanso ? 'pausa' : 'comecando';
  let frase = descanso ? 'Levante, estique o corpo, beba água.' : 'Estou aqui com você.';
  if (pausado) {
    pose = 'distraido';
    frase = 'Em pausa. Volte quando quiser.';
  }
  if (acabou) {
    pose = 'mascote';
    frase = descanso ? `${comNome('Que bom que voltou', nome)}.` : `${comNome('O tempo acabou', nome)}. Como foi?`;
  }

  return (
    <Tela>
      <Centro>
        <ThemedText type="subtitulo" style={styles.centro}>
          {timer.texto}
        </ThemedText>
        <Anel fracao={acabou ? 0 : falta / timer.duracao} pose={pose} />
        <ThemedText type="titulo" style={styles.relogio} accessibilityLabel={`Faltam ${Math.ceil(falta / 60000)} minutos`}>
          {relogio(falta)}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.centro} accessibilityLiveRegion="polite">
          {frase}
        </ThemedText>

        {descanso ? (
          <Botao rotulo={acabou ? 'Voltar' : 'Encerrar a pausa'} onPress={parar} style={styles.largo} />
        ) : (
          <>
            <Botao rotulo="Terminei" icone="check" onPress={terminei} style={styles.largo} />
            <View style={[styles.linha, styles.largo]}>
              {!acabou && (
                <Botao
                  tipo="suave"
                  rotulo={pausado ? 'Continuar' : 'Pausar'}
                  icone={pausado ? 'play' : 'pause'}
                  onPress={() => (pausado ? continuar(db) : pausar(db))}
                  style={styles.flex}
                />
              )}
              <Botao tipo="suave" rotulo="Mais 5 min" onPress={() => maisCinco(db)} style={styles.flex} />
            </View>
            <Botao tipo="texto" rotulo="Parar por aqui" onPress={parar} />
          </>
        )}
      </Centro>
    </Tela>
  );
}

function Anel({ fracao, pose }: { fracao: number; pose: Pose }) {
  const theme = useTheme();
  const escuro = useEscuro();
  const { width, height } = useWindowDimensions();
  const lado = Math.min(300, width - 64, height * 0.38);
  const traco = 20;
  const raio = (lado - traco) / 2;
  const volta = 2 * Math.PI * raio;
  return (
    <View style={{ width: lado, height: lado, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={lado} height={lado} style={StyleSheet.absoluteFill}>
        <Circle cx={lado / 2} cy={lado / 2} r={raio - traco / 2 - 4} fill={escuro ? Cenarios.noite.ceu : Cenarios.manha.ceu} />
        <Circle cx={lado / 2} cy={lado / 2} r={raio} stroke={theme.linha} strokeWidth={traco} fill="none" />
        {fracao > 0 && (
          <Circle
            cx={lado / 2}
            cy={lado / 2}
            r={raio}
            stroke={theme.accent}
            strokeWidth={traco}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={[volta, volta]}
            strokeDashoffset={volta * (1 - Math.min(1, fracao))}
            transform={`rotate(-90 ${lado / 2} ${lado / 2})`}
          />
        )}
      </Svg>
      <Mascote pose={pose} altura={lado * (pose === 'pausa' ? 0.44 : 0.6)} />
    </View>
  );
}

// ---------- 3. Previsto x real, sem nota nem julgamento ----------

function Resultado({ previsto, real }: { previsto: number; real: number }) {
  const db = useSQLiteContext();
  const nome = usePerfil((s) => s.nome);
  const iniciar = useTimer((s) => s.iniciar);
  const { tarefas, passos, puladas } = useTarefas();
  const temMais = escolherProximo(tarefas, passos, false, puladas) != null;
  const p = Math.round(previsto / 60_000);
  const r = Math.max(1, Math.round(real / 60_000));
  const frase =
    r > p + 1
      ? 'Levou mais do que parecia. Acontece com quase todo mundo, e agora você sabe.'
      : r < p - 1
        ? 'Foi mais rápido do que parecia. Bom saber para a próxima.'
        : 'Você acertou em cheio.';

  return (
    <Tela>
      <Centro>
        <Mascote pose="mascote" altura={190} halo />
        <ThemedText type="titulo" style={styles.centro}>
          {comNome('Feito', nome)}!
        </ThemedText>
        <View style={styles.tempos}>
          <Tempo rotulo="Você previu" minutos={p} />
          <Tempo rotulo="Levou" minutos={r} />
        </View>
        <ThemedText themeColor="textSecondary" style={styles.centro}>
          {frase}
        </ThemedText>
        <Botao
          rotulo="Descansar 5 min"
          icone="paw"
          style={styles.largo}
          onPress={() => iniciar(db, { tipo: 'pausa', tarefaId: null, passoId: null, texto: 'Pausa do Foco' }, 5)}
        />
        <Botao tipo="suave" rotulo={temMais ? 'Ver o próximo passo' : 'Voltar'} onPress={voltar} style={styles.largo} />
      </Centro>
    </Tela>
  );
}

function Tempo({ rotulo, minutos }: { rotulo: string; minutos: number }) {
  return (
    <View style={styles.tempo}>
      <ThemedText type="small" themeColor="textSecondary">
        {rotulo}
      </ThemedText>
      <ThemedText type="subtitulo">{minutos} min</ThemedText>
    </View>
  );
}

const Centro = ({ children }: { children: ReactNode }) => <View style={styles.coluna}>{children}</View>;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  coluna: { alignItems: 'center', gap: Spacing.three },
  centro: { textAlign: 'center' },
  largo: { alignSelf: 'stretch' },
  linha: { flexDirection: 'row', gap: Spacing.two },
  opcoes: { flexDirection: 'row', gap: Spacing.three, marginVertical: Spacing.two },
  opcao: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  relogio: { fontSize: 48, lineHeight: 56, fontVariant: ['tabular-nums'] },
  tempos: { flexDirection: 'row', gap: Spacing.five },
  tempo: { alignItems: 'center' },
});
