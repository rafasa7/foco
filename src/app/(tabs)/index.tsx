import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AgoraNao } from '@/components/agora-nao';
import { Palco } from '@/components/palco';
import type { Pose } from '@/components/mascote';
import { ThemedText } from '@/components/themed-text';
import { Botao, Cartao, Icone, Pegada } from '@/components/ui';
import { MaxContentWidth, Raio, Spacing } from '@/constants/theme';
import { useRelogio } from '@/hooks/use-relogio';
import { useTheme } from '@/hooks/use-theme';
import { periodo } from '@/lib/datas';
import { checkinDeHoje, energiaBaixa, useCheckins } from '@/store/checkins';
import { comNome, usePerfil } from '@/store/perfil';
import { rotinaDoMomento, useRotinas } from '@/store/rotinas';
import { escolherProximo, useTarefas } from '@/store/tarefas';
import { relogio, tempoRestante, useTimer, type Timer } from '@/store/timer';

const SAUDACAO = { manha: 'Bom dia', tarde: 'Boa tarde', noite: 'Boa noite' };

// Aba "Agora": o Foco, UM passo e, no máximo, UM convite. Ver tudo de uma
// vez paralisa; ver um passo convida a começar.
export default function AgoraScreen() {
  const db = useSQLiteContext();
  const { height } = useWindowDimensions();
  const { nome, ilustrado, diasFora } = usePerfil();
  const { tarefas, passos, puladas, concluir, marcarPasso } = useTarefas();
  const timer = useTimer((s) => s.timer);
  const [agoraNao, setAgoraNao] = useState(false);

  const semana = useCheckins((s) => s.semana);
  const modoLeve = energiaBaixa(semana);
  const proximo = escolherProximo(tarefas, passos, modoLeve, puladas);

  const rotinas = useRotinas((s) => s.rotinas);
  const itens = useRotinas((s) => s.itens);
  const rotina = rotinaDoMomento(rotinas);
  const daRotina = itens.filter((i) => i.rotina_id === rotina?.id);
  const feitos = daRotina.filter((i) => i.feito_hoje).length;

  // Quem ficou dias fora é recebido, não cobrado.
  const retorno = diasFora >= 3;

  let pose: Pose = 'comecando';
  let fala = `${comNome(SAUDACAO[periodo()], nome)}! Começo junto com você.`;
  if (!proximo) {
    pose = 'pausa';
    fala = comNome('Tudo em paz', nome) + '.';
  } else if (retorno) {
    pose = 'mascote';
    fala = `${comNome('Que bom te ver', nome)}! Uma coisa só já vale.`;
  } else if (modoLeve) {
    fala = `${comNome('Hoje a gente vai leve', nome)}.`;
  }

  const alturaFoco = ilustrado ? Math.min(210, height * 0.25) : 130;

  function feito() {
    if (!proximo) return;
    usePerfil.getState().dispensarRetorno();
    if (proximo.passo) marcarPasso(db, proximo.passo);
    else concluir(db, proximo.tarefa);
  }

  return (
    <ScrollView contentContainerStyle={styles.rolagem}>
      <Palco
        pose={pose}
        fala={fala}
        alturaFoco={pose === 'pausa' ? alturaFoco * 0.72 : alturaFoco}
        altura={alturaFoco + (ilustrado ? 92 : 80)}
        chao={56}
      />

      <View style={styles.conteudo}>
        {timer ? (
          <TimerAndando timer={timer} />
        ) : proximo ? (
          <Cartao style={styles.cartao}>
            <ThemedText type="small" themeColor="textSecondary">
              {proximo.passo ? proximo.tarefa.titulo : 'Agora, só isto'}
            </ThemedText>
            <ThemedText type="titulo" style={styles.passo}>
              {proximo.passo?.texto ?? proximo.tarefa.titulo}
            </ThemedText>
            {proximo.total > 0 && <Pegadas feitos={proximo.feitos} total={proximo.total} />}
            {proximo.tarefa.plano && (
              <View style={styles.linha}>
                <Icone nome="map-marker-path" tamanho={20} />
                <ThemedText type="small" style={styles.flex}>
                  Seu plano: {proximo.tarefa.plano}
                </ThemedText>
              </View>
            )}
            <Botao
              rotulo="Começar"
              icone="play"
              onPress={() =>
                router.push({ pathname: '/timer', params: { tarefaId: proximo.tarefa.id } })
              }
            />
            <View style={styles.linha}>
              <Botao tipo="suave" rotulo="Já fiz" icone="check" onPress={feito} style={styles.flex} />
              <Botao tipo="suave" rotulo="Agora não" onPress={() => setAgoraNao(true)} style={styles.flex} />
            </View>
          </Cartao>
        ) : (
          <Cartao style={styles.cartao}>
            <ThemedText type="subtitulo">Nada para agora</ThemedText>
            <ThemedText themeColor="textSecondary">
              Aproveite o descanso. Lembrou de algo? É só anotar aqui embaixo.
            </ThemedText>
          </Cartao>
        )}

        {/* Um convite por vez: rotina da hora ou, se não houver, o check-in. */}
        {rotina && feitos < daRotina.length ? (
          <Convite
            icone={rotina.icone}
            titulo={`Rotina da ${rotina.nome.toLowerCase()}`}
            detalhe={`${feitos} de ${daRotina.length} feitos`}
            onPress={() => router.push({ pathname: '/rotina/[id]', params: { id: rotina.id } })}
          />
        ) : checkinDeHoje(semana) == null ? (
          <Convite
            icone="emoticon-happy-outline"
            titulo="Como você está hoje?"
            detalhe="Três toques, e eu ajusto o ritmo"
            onPress={() => router.navigate('/eu')}
          />
        ) : modoLeve ? (
          <Convite
            icone="weather-windy"
            titulo="Respirar um minuto"
            detalhe="O Foco respira com você"
            onPress={() => router.push('/respirar')}
          />
        ) : null}
      </View>

      {proximo && <AgoraNao proximo={proximo} visivel={agoraNao} onFechar={() => setAgoraNao(false)} />}
    </ScrollView>
  );
}

// Progresso em pegadas: concreto para criança, discreto para adulto.
function Pegadas({ feitos, total }: { feitos: number; total: number }) {
  return (
    <View style={styles.linha} accessible accessibilityLabel={`Passo ${feitos + 1} de ${total}`}>
      {total <= 8 &&
        Array.from({ length: total }, (_, i) => (
          <Pegada key={i} feita={i < feitos} />
        ))}
      <ThemedText type="small" themeColor="textSecondary">
        Passo {feitos + 1} de {total}
      </ThemedText>
    </View>
  );
}

function TimerAndando({ timer }: { timer: Timer }) {
  const agora = useRelogio(timer.retomado != null);
  const falta = tempoRestante(timer, agora);
  return (
    <Cartao style={styles.cartao}>
      <ThemedText type="small" themeColor="textSecondary">
        {timer.tipo === 'pausa' ? 'Pausa' : timer.retomado == null ? 'Timer em pausa' : falta > 0 ? 'Em foco' : 'O tempo acabou'}
      </ThemedText>
      <ThemedText type="titulo" style={styles.passo}>
        {timer.texto}
      </ThemedText>
      <ThemedText type="subtitulo" themeColor="accent" style={styles.numeros}>
        {relogio(falta)}
      </ThemedText>
      <Botao rotulo="Voltar ao timer" icone="timer-outline" onPress={() => router.push('/timer')} />
    </Cartao>
  );
}

function Convite({
  icone,
  titulo,
  detalhe,
  onPress,
}: {
  icone: string;
  titulo: string;
  detalhe: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.convite, { backgroundColor: theme.suave, opacity: pressed ? 0.8 : 1 }]}>
      <Icone nome={icone} tamanho={28} cor={theme.accent} />
      <View style={styles.flex}>
        <ThemedText type="forte">{titulo}</ThemedText>
        <ThemedText type="small">{detalhe}</ThemedText>
      </View>
      <Icone nome="chevron-right" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rolagem: { paddingBottom: Spacing.four },
  conteudo: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    marginTop: -28, // o cartão sobe na grama: o Foco está logo atrás dele
    gap: Spacing.three,
  },
  cartao: { gap: 12 },
  passo: { fontSize: 28, lineHeight: 34 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  flex: { flex: 1 },
  numeros: { fontVariant: ['tabular-nums'] },
  convite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 72,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    borderRadius: Raio.cartao,
  },
});
