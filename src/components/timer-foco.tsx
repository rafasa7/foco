import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Mascote } from '@/components/mascote';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { agendarFimDoTimer, cancelarFimDoTimer, prepararNotificacoes } from '@/lib/notificacoes';

// Timer de foco visual (Aula 06).
//
// Ideia central: o tempo que falta aparece como uma barra que ENCOLHE.
// Para quem tem TDAH, "faltam 12 minutos" é abstrato; ver a barra
// diminuindo torna o tempo concreto ("cegueira temporal").
//
// O timer guarda a HORA EM QUE VAI ACABAR, não um contador.
// Assim ele continua certo mesmo se o celular travar um pouco ou
// a tela for trocada: a cada segundo só recalculamos "fim - agora".

const OPCOES = [25, 15, 5]; // minutos

type Props = {
  visivel: boolean;
  passo: string; // o que estou fazendo agora
  onFeito: () => void; // concluiu o passo
  onFechar: () => void;
};

export function TimerFoco({ visivel, passo, onFeito, onFechar }: Props) {
  return (
    <Modal visible={visivel} animationType="slide" onRequestClose={onFechar}>
      {visivel && <Conteudo passo={passo} onFeito={onFeito} onFechar={onFechar} />}
    </Modal>
  );
}

function Conteudo({ passo, onFeito, onFechar }: Omit<Props, 'visivel'>) {
  useKeepAwake(); // a tela não apaga enquanto o timer está aberto
  const theme = useTheme();

  const [duracao, setDuracao] = useState(0); // em ms; 0 = ainda escolhendo
  const [fim, setFim] = useState(0); // hora (em ms) em que o timer acaba
  const [pausadoRestante, setPausadoRestante] = useState<number | null>(null);
  const [agora, setAgora] = useState(Date.now());

  // Relógio: atualiza "agora" a cada segundo.
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const rodando = duracao > 0 && pausadoRestante === null;
  const restante = pausadoRestante ?? Math.max(0, fim - agora);
  const acabou = duracao > 0 && pausadoRestante === null && agora >= fim;
  const passou = acabou ? agora - fim : 0; // tempo depois do fim

  // Aula 07: deixa uma notificação agendada para a hora do fim.
  // Se você sair do app (ou a tela apagar), o celular avisa mesmo assim.
  // Pausou ou fechou o timer: a notificação é cancelada.
  useEffect(() => {
    if (duracao > 0 && pausadoRestante === null && fim > Date.now()) {
      prepararNotificacoes()
        .then((ok) => (ok ? agendarFimDoTimer(passo, new Date(fim)) : undefined))
        .catch((erro) => console.warn('Aviso do timer não agendado', erro));
    } else {
      cancelarFimDoTimer().catch(() => {});
    }
  }, [duracao, fim, pausadoRestante, passo]);

  useEffect(() => () => void cancelarFimDoTimer().catch(() => {}), []); // ao fechar o timer

  // Vibra uma vez quando o tempo acaba.
  useEffect(() => {
    if (acabou) Vibration.vibrate([0, 400, 200, 400]);
  }, [acabou]);

  function comecar(minutos: number) {
    const ms = minutos * 60 * 1000;
    setDuracao(ms);
    setFim(Date.now() + ms);
    setPausadoRestante(null);
    setAgora(Date.now());
  }

  function pausarOuContinuar() {
    if (pausadoRestante === null) {
      setPausadoRestante(restante);
    } else {
      setFim(Date.now() + pausadoRestante);
      setPausadoRestante(null);
      setAgora(Date.now());
    }
  }

  function maisCinco() {
    comecar(5);
  }

  const fracao = duracao > 0 ? restante / duracao : 1; // 1 = cheio, 0 = vazio

  return (
    <ThemedView style={styles.tela}>
      <SafeAreaView style={styles.safe}>
        <ThemedView style={styles.topo}>
          <Pressable onPress={onFechar} hitSlop={12} accessibilityLabel="Fechar timer">
            <MaterialCommunityIcons name="close" size={28} color={theme.text} />
          </Pressable>
        </ThemedView>

        <ThemedText type="smallBold" themeColor="accent">
          {acabou ? 'TEMPO!' : 'FOCO EM'}
        </ThemedText>
        <ThemedText type="subtitle">{passo}</ThemedText>

        {/* Escolha do tempo */}
        {duracao === 0 && (
          <ThemedView style={styles.centro}>
            <Mascote pose="comecando" tamanho={170} />
            <ThemedText themeColor="textSecondary" style={styles.textoCentro}>
              Quanto tempo você quer dar para isso?
            </ThemedText>
            <ThemedView style={styles.opcoes}>
              {OPCOES.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => comecar(m)}
                  style={[styles.opcao, { backgroundColor: theme.backgroundSelected }]}>
                  <ThemedText type="subtitle" themeColor="accent">
                    {m}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    min
                  </ThemedText>
                </Pressable>
              ))}
            </ThemedView>
            <ThemedText type="small" themeColor="textSecondary" style={styles.textoCentro}>
              Sem ânimo? Comece com 5. Começar é o mais difícil.
            </ThemedText>
          </ThemedView>
        )}

        {/* Timer rodando ou pausado */}
        {duracao > 0 && !acabou && (
          <ThemedView style={styles.centro}>
            <ThemedText style={[styles.relogio, { color: theme.text }]}>
              {formatar(restante)}
            </ThemedText>

            {/* A barra que encolhe: o tempo que sobra, visível. */}
            <View style={[styles.trilho, { backgroundColor: theme.backgroundElement }]}>
              <View
                style={[
                  styles.barra,
                  { backgroundColor: theme.accent, width: `${fracao * 100}%` },
                ]}
              />
            </View>

            <ThemedView style={styles.acoes}>
              <Pressable
                onPress={pausarOuContinuar}
                style={[styles.botao, { backgroundColor: theme.backgroundSelected }]}>
                <ThemedText type="smallBold" themeColor="accent">
                  {rodando ? 'Pausar' : 'Continuar'}
                </ThemedText>
              </Pressable>
              <Pressable onPress={onFeito} style={[styles.botao, { backgroundColor: theme.accent }]}>
                <ThemedText type="smallBold" style={{ color: theme.background }}>
                  Terminei ✓
                </ThemedText>
              </Pressable>
            </ThemedView>
          </ThemedView>
        )}

        {/* Fim do tempo: sem bronca, só uma escolha. */}
        {acabou && (
          <ThemedView style={styles.centro}>
            <Mascote pose="pausa" tamanho={150} />
            <ThemedText style={[styles.relogio, { color: theme.accent }]}>00:00</ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.textoCentro}>
              {passou < 60_000
                ? 'O tempo acabou. Como foi?'
                : `Já passou ${Math.floor(passou / 60_000)} min do tempo. Tudo bem, acontece.`}
              {'\n'}Se terminou, que tal uma pausa curta, como o Foco?
            </ThemedText>
            <ThemedView style={styles.acoes}>
              <Pressable
                onPress={maisCinco}
                style={[styles.botao, { backgroundColor: theme.backgroundSelected }]}>
                <ThemedText type="smallBold" themeColor="accent">
                  Mais 5 min
                </ThemedText>
              </Pressable>
              <Pressable onPress={onFeito} style={[styles.botao, { backgroundColor: theme.accent }]}>
                <ThemedText type="smallBold" style={{ color: theme.background }}>
                  Terminei ✓
                </ThemedText>
              </Pressable>
            </ThemedView>
          </ThemedView>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

// 754000 ms -> "12:34"
function formatar(ms: number) {
  const total = Math.ceil(ms / 1000);
  const min = Math.floor(total / 60);
  const seg = total % 60;
  return `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  safe: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    gap: Spacing.two,
  },
  topo: {
    alignItems: 'flex-start',
  },
  centro: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.four,
  },
  textoCentro: {
    textAlign: 'center',
  },
  opcoes: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  opcao: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  relogio: {
    fontSize: 72,
    lineHeight: 80,
    fontWeight: 300,
    fontVariant: ['tabular-nums'],
  },
  trilho: {
    alignSelf: 'stretch',
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
  },
  barra: {
    height: '100%',
    borderRadius: 14,
  },
  acoes: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  botao: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.five,
  },
});
