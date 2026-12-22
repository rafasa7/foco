import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Hora } from '@/components/hora';
import { Tela, voltar } from '@/components/tela';
import { ThemedText } from '@/components/themed-text';
import { Botao, BotaoIcone, Campo, Cartao, Icone, Medalhinha, Opcao, Opcoes } from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { MAX_PRIORIDADES, somarDias, type Repetir, type Tarefa } from '@/db/database';
import { useRelogio } from '@/hooks/use-relogio';
import { useTheme } from '@/hooks/use-theme';
import { amanhaAs, daquiA, deTexto, formatarQuando, hojeTexto, horaTexto, nomeDoDia } from '@/lib/datas';
import { useAviso } from '@/store/aviso';
import { useTarefas } from '@/store/tarefas';

// Detalhe da tarefa. Os passos vêm primeiro, porque são o que destrava.
// O resto fica recolhido, uma linha cada: só abre o que a pessoa precisar.
export default function TarefaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tarefa = useTarefas((s) => s.tarefas.find((t) => t.id === Number(id)));
  if (!tarefa) {
    return (
      <Tela>
        <ThemedText type="subtitulo">Esta tarefa não está mais aqui</ThemedText>
      </Tela>
    );
  }
  return <Detalhe key={tarefa.id} tarefa={tarefa} />;
}

function Detalhe({ tarefa }: { tarefa: Tarefa }) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const { apagar, priorizar, renomear, concluir, reabrir } = useTarefas();
  const [titulo, setTitulo] = useState(tarefa.titulo);

  return (
    <Tela
      direita={
        <>
          {!tarefa.feita && (
            <BotaoIcone
              icone={tarefa.prioridade ? 'star' : 'star-outline'}
              rotulo={tarefa.prioridade ? 'Tirar das prioridades' : 'Marcar como prioridade'}
              cor={tarefa.prioridade ? theme.warm : undefined}
              onPress={async () => {
                if (await priorizar(db, tarefa)) return;
                useAviso
                  .getState()
                  .avisar(`Você já tem ${MAX_PRIORIDADES} prioridades. Conclua ou tire uma antes.`);
              }}
            />
          )}
          <BotaoIcone
            icone="trash-can-outline"
            rotulo="Apagar tarefa"
            onPress={() => {
              voltar();
              apagar(db, tarefa);
            }}
          />
        </>
      }
      rodape={
        tarefa.feita ? (
          <Botao tipo="suave" rotulo="Reabrir tarefa" onPress={() => reabrir(db, tarefa)} />
        ) : (
          <View style={styles.linha}>
            <Botao
              tipo="suave"
              rotulo="Concluir"
              icone="check"
              style={styles.flex}
              onPress={() => {
                voltar();
                concluir(db, tarefa);
              }}
            />
            <Botao
              rotulo="Começar"
              icone="play"
              style={styles.flex}
              onPress={() => router.push({ pathname: '/timer', params: { tarefaId: tarefa.id } })}
            />
          </View>
        )
      }>
      <Campo
        multiline
        value={titulo}
        onChangeText={setTitulo}
        onBlur={() => (titulo.trim() ? renomear(db, tarefa.id, titulo) : setTitulo(tarefa.titulo))}
        submitBehavior="blurAndSubmit"
        accessibilityLabel="Nome da tarefa"
        style={styles.titulo}
      />
      <Passos tarefa={tarefa} />
      {!tarefa.feita && <Ajustes tarefa={tarefa} />}
    </Tela>
  );
}

function Passos({ tarefa }: { tarefa: Tarefa }) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const todos = useTarefas((s) => s.passos);
  const { adicionarPasso, marcarPasso, apagarPasso } = useTarefas();
  const [texto, setTexto] = useState('');
  const passos = todos.filter((p) => p.tarefa_id === tarefa.id);

  function adicionar() {
    adicionarPasso(db, tarefa.id, texto);
    setTexto('');
  }

  return (
    <Cartao>
      <ThemedText type="secao">Passos pequenos</ThemedText>
      {passos.length === 0 && (
        <ThemedText themeColor="textSecondary">
          Qual é a primeira coisa que seu corpo faria? Algo de 2 minutos, como “pegar a conta na gaveta”.
        </ThemedText>
      )}
      {passos.map((p) => (
        <View key={p.id} style={styles.passo}>
          <Medalhinha feita={!!p.feito} rotulo={p.texto} onPress={() => marcarPasso(db, p)} />
          <ThemedText
            style={[styles.flex, p.feito ? styles.riscado : undefined]}
            themeColor={p.feito ? 'textSecondary' : 'text'}>
            {p.texto}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Apagar passo ${p.texto}`}
            onPress={() => apagarPasso(db, p)}
            style={styles.apagar}>
            <Icone nome="close" tamanho={20} cor={theme.textSecondary} />
          </Pressable>
        </View>
      ))}
      <View style={styles.linha}>
        <Campo
          value={texto}
          onChangeText={setTexto}
          onSubmitEditing={adicionar}
          submitBehavior="submit"
          returnKeyType="done"
          accessibilityLabel="Novo passo"
          placeholder={passos.length ? 'E depois?' : 'Primeiro passo'}
          style={styles.flex}
        />
        <BotaoIcone
          icone="plus"
          rotulo="Adicionar passo"
          cor={theme.onAccent}
          onPress={adicionar}
          style={{ backgroundColor: theme.accent }}
        />
      </View>
    </Cartao>
  );
}

const ESFORCOS = [
  { valor: 1, rotulo: 'Leve', icone: 'feather' },
  { valor: 2, rotulo: 'Médio', icone: 'circle-half-full' },
  { valor: 3, rotulo: 'Pesado', icone: 'weight' },
];
const REPETICOES: { valor: Repetir | null; rotulo: string }[] = [
  { valor: null, rotulo: 'Não repete' },
  { valor: 'dia', rotulo: 'Todo dia' },
  { valor: 'semana', rotulo: 'Toda semana' },
  { valor: 'mes', rotulo: 'Todo mês' },
];
const MOMENTOS = ['Depois do café', 'Quando chegar em casa', 'Depois do almoço', 'Antes do banho'];

type Secao = 'plano' | 'dia' | 'lembrete' | 'esforco';

function Ajustes({ tarefa }: { tarefa: Tarefa }) {
  const db = useSQLiteContext();
  const { mudarPlano, mudarDia, mudarRepetir, mudarEsforco } = useTarefas();
  const [aberta, setAberta] = useState<Secao | null>(null);
  const [plano, setPlano] = useState(tarefa.plano ?? '');

  const hoje = hojeTexto();
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(hoje, i));
  if (tarefa.dia && !dias.includes(tarefa.dia) && tarefa.dia > hoje) dias.push(tarefa.dia);
  const diaVisivel = tarefa.dia && tarefa.dia < hoje ? hoje : tarefa.dia;
  const repete = REPETICOES.find((r) => r.valor === tarefa.repetir)!;
  const lembrete = tarefa.lembrete_em ? new Date(tarefa.lembrete_em) : null;

  const linha = (secao: Secao) => ({
    aberta: aberta === secao,
    onPress: () => setAberta(aberta === secao ? null : secao),
  });

  return (
    <Cartao style={styles.semVao}>
      <Linha {...linha('plano')} icone="map-marker-path" titulo="Meu plano" valor={tarefa.plano ?? 'Ligar a um momento do dia'}>
        <ThemedText type="small" themeColor="textSecondary">
          Quando isto acontecer, eu começo. Um momento claro funciona melhor que “mais tarde”.
        </ThemedText>
        <Opcoes>
          {MOMENTOS.map((m) => (
            <Opcao
              key={m}
              rotulo={m}
              ativa={tarefa.plano === m}
              onPress={() => {
                const novo = tarefa.plano === m ? '' : m;
                setPlano(novo);
                mudarPlano(db, tarefa, novo);
              }}
            />
          ))}
        </Opcoes>
        <Campo
          value={plano}
          onChangeText={setPlano}
          onEndEditing={() => mudarPlano(db, tarefa, plano)}
          returnKeyType="done"
          accessibilityLabel="Escreva o seu momento"
          placeholder="Ou escreva: quando eu…"
        />
      </Linha>

      <Linha
        {...linha('dia')}
        icone="calendar-blank-outline"
        titulo="Dia"
        valor={diaVisivel ? nomeDoDia(diaVisivel) + (tarefa.repetir ? `, ${repete.rotulo.toLowerCase()}` : '') : 'Sem data'}>
        <Opcoes>
          <Opcao rotulo="Sem data" ativa={!tarefa.dia} onPress={() => mudarDia(db, tarefa.id, null)} />
          {dias.map((d) => (
            <Opcao key={d} rotulo={nomeDoDia(d)} ativa={diaVisivel === d} onPress={() => mudarDia(db, tarefa.id, d)} />
          ))}
        </Opcoes>
        <Opcoes>
          {REPETICOES.map((r) => (
            <Opcao key={r.rotulo} rotulo={r.rotulo} ativa={tarefa.repetir === r.valor} onPress={() => mudarRepetir(db, tarefa.id, r.valor)} />
          ))}
        </Opcoes>
      </Linha>

      <Linha
        {...linha('lembrete')}
        icone="bell-outline"
        titulo="Lembrete"
        valor={lembrete && lembrete > new Date() ? formatarQuando(lembrete) : 'Sem lembrete'}>
        <Lembrete tarefa={tarefa} />
      </Linha>

      <Linha
        {...linha('esforco')}
        icone="battery-50"
        titulo="Esforço"
        valor={ESFORCOS.find((e) => e.valor === tarefa.esforco)?.rotulo ?? 'Médio'}>
        <Opcoes>
          {ESFORCOS.map((e) => (
            <Opcao key={e.valor} rotulo={e.rotulo} icone={e.icone} ativa={tarefa.esforco === e.valor} onPress={() => mudarEsforco(db, tarefa.id, e.valor)} />
          ))}
        </Opcoes>
        <ThemedText type="small" themeColor="textSecondary">
          Nos dias de pouca energia, eu mostro as leves primeiro.
        </ThemedText>
      </Linha>
    </Cartao>
  );
}

function Lembrete({ tarefa }: { tarefa: Tarefa }) {
  const db = useSQLiteContext();
  const lembrar = useTarefas((s) => s.lembrar);
  const agora = useRelogio();
  const [hora, setHora] = useState(() => {
    const d = daquiA(60);
    d.setMinutes(d.getMinutes() < 30 ? 30 : 60, 0, 0);
    return horaTexto(d);
  });

  // A hora escolhida vale para o dia da tarefa; se já passou, para amanhã.
  function noHorario() {
    const [h, m] = hora.split(':').map(Number);
    const hoje = hojeTexto();
    const d = deTexto(tarefa.dia && tarefa.dia > hoje ? tarefa.dia : hoje);
    d.setHours(h, m, 0, 0);
    if (d.getTime() <= agora) d.setDate(d.getDate() + 1);
    return d;
  }

  return (
    <>
      <Opcoes>
        <Opcao rotulo="Em 30 min" onPress={() => lembrar(db, tarefa, daquiA(30))} />
        <Opcao rotulo="Em 1 hora" onPress={() => lembrar(db, tarefa, daquiA(60))} />
        <Opcao rotulo="Amanhã, 9h" onPress={() => lembrar(db, tarefa, amanhaAs(9))} />
        {tarefa.lembrete_em && (
          <Opcao rotulo="Tirar lembrete" icone="bell-off-outline" onPress={() => lembrar(db, tarefa, null)} />
        )}
      </Opcoes>
      <Hora valor={hora} onMudar={setHora} />
      <Botao
        tipo="suave"
        rotulo={`Me lembrar ${formatarQuando(noHorario())}`}
        onPress={() => lembrar(db, tarefa, noHorario())}
      />
    </>
  );
}

function Linha({
  icone,
  titulo,
  valor,
  aberta,
  onPress,
  children,
}: {
  icone: string;
  titulo: string;
  valor: string;
  aberta: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: aberta }}
        onPress={onPress}
        style={styles.ajuste}>
        <Icone nome={icone} cor={theme.accent} />
        <View style={styles.flex}>
          <ThemedText type="forte">{titulo}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {valor}
          </ThemedText>
        </View>
        <Icone nome={aberta ? 'chevron-up' : 'chevron-down'} cor={theme.textSecondary} />
      </Pressable>
      {aberta && <View style={styles.aberto}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  titulo: {
    fontFamily: Fonts.titulo,
    fontSize: 26,
    lineHeight: 32,
    borderWidth: 0,
    backgroundColor: 'transparent',
    paddingHorizontal: Spacing.two,
  },
  passo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, marginLeft: -Spacing.two },
  apagar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -12 },
  riscado: { textDecorationLine: 'line-through' },
  semVao: { gap: 0, paddingVertical: Spacing.two },
  ajuste: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 68 },
  aberto: { gap: Spacing.three, paddingBottom: Spacing.three },
});
