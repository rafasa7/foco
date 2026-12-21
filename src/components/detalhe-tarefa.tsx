import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { MAX_PRIORIDADES } from '@/db/database';
import { useTheme } from '@/hooks/use-theme';
import { useTarefas } from '@/store/tarefas';

// Detalhe da tarefa (Aula 05): aqui uma tarefa grande vira passos pequenos.
type Props = {
  tarefaId: number | null;
  onFechar: () => void;
};

export function DetalheTarefa({ tarefaId, onFechar }: Props) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const tarefa = useTarefas((s) => s.tarefas.find((t) => t.id === tarefaId));
  const todosPassos = useTarefas((s) => s.passos);
  const { adicionarPasso, alternarPasso, apagarPasso, alternar, priorizar, lembrar, mudarEsforco } =
    useTarefas();

  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState('');

  const passos = todosPassos.filter((p) => p.tarefa_id === tarefaId);

  async function adicionar() {
    if (!tarefa || !texto.trim()) return;
    const t = texto;
    setTexto('');
    await adicionarPasso(db, tarefa.id, t);
  }

  async function estrela() {
    if (!tarefa) return;
    const ok = await priorizar(db, tarefa);
    setAviso(
      ok
        ? ''
        : `Você já tem ${MAX_PRIORIDADES} prioridades. Conclua ou tire uma antes. Menos é mais.`,
    );
  }

  async function lembrarEm(quando: Date | null) {
    if (!tarefa) return;
    const problema = await lembrar(db, tarefa, quando);
    setAviso(problema ?? '');
  }

  function fechar() {
    setTexto('');
    setAviso('');
    onFechar();
  }

  return (
    <Modal visible={tarefa != null} animationType="slide" onRequestClose={fechar}>
      <ThemedView style={styles.tela}>
        <SafeAreaView style={styles.safe}>
          {tarefa && (
            <>
              <ThemedView style={styles.topo}>
                <Pressable onPress={fechar} hitSlop={12}>
                  <MaterialCommunityIcons name="arrow-left" size={28} color={theme.text} />
                </Pressable>
                <Pressable onPress={estrela} hitSlop={12} accessibilityLabel="Prioridade">
                  <MaterialCommunityIcons
                    name={tarefa.prioridade ? 'star' : 'star-outline'}
                    size={30}
                    color={tarefa.prioridade ? theme.accent : theme.textSecondary}
                  />
                </Pressable>
              </ThemedView>

              <ThemedText type="subtitle">{tarefa.titulo}</ThemedText>
              {aviso !== '' && <ThemedText themeColor="textSecondary">{aviso}</ThemedText>}

              <ScrollView contentContainerStyle={styles.lista} keyboardShouldPersistTaps="handled">
                {passos.length === 0 && (
                  <ThemedText themeColor="textSecondary">
                    Quebre em passos bem pequenos, que dê para fazer em 2 a 5 minutos. Ex.: "abrir o
                    app do banco".
                  </ThemedText>
                )}

                {passos.map((p, i) => (
                  <Pressable
                    key={p.id}
                    onPress={() => alternarPasso(db, p)}
                    onLongPress={() => apagarPasso(db, p.id)}>
                    <ThemedView type="backgroundElement" style={styles.passo}>
                      <MaterialCommunityIcons
                        name={
                          p.feito
                            ? 'check-circle'
                            : (`numeric-${Math.min(i + 1, 9)}-circle-outline` as keyof typeof MaterialCommunityIcons.glyphMap)
                        }
                        size={26}
                        color={p.feito ? theme.accent : theme.textSecondary}
                      />
                      <ThemedText
                        style={[styles.flex, p.feito ? styles.riscado : undefined]}
                        themeColor={p.feito ? 'textSecondary' : 'text'}>
                        {p.texto}
                      </ThemedText>
                    </ThemedView>
                  </Pressable>
                ))}

                <TextInput
                  value={texto}
                  onChangeText={setTexto}
                  onSubmitEditing={adicionar}
                  submitBehavior="submit"
                  returnKeyType="done"
                  placeholder="+ Adicionar um passo pequeno"
                  placeholderTextColor={theme.textSecondary}
                  style={[styles.campo, { color: theme.text, borderColor: theme.backgroundSelected }]}
                />
                {passos.length > 0 && (
                  <ThemedText type="small" themeColor="textSecondary">
                    Toque para marcar · segure para apagar
                  </ThemedText>
                )}
              </ScrollView>

              {/* Aula 09: quanto esforço essa tarefa pede? Ajuda a escolher pela energia. */}
              {!tarefa.feita && (
                <ThemedView style={styles.lembrete}>
                  <ThemedText type="smallBold" themeColor="textSecondary">
                    ⚡ Esforço
                  </ThemedText>
                  <ThemedView style={styles.chips}>
                    {ESFORCOS.map((e) => {
                      const ativo = tarefa.esforco === e.valor;
                      return (
                        <Pressable
                          key={e.valor}
                          onPress={() => mudarEsforco(db, tarefa.id, e.valor)}
                          style={[
                            styles.chip,
                            { backgroundColor: ativo ? theme.accent : theme.backgroundElement },
                          ]}>
                          <ThemedText
                            type="small"
                            style={{ color: ativo ? theme.background : theme.textSecondary }}>
                            {e.rotulo}
                          </ThemedText>
                        </Pressable>
                      );
                    })}
                  </ThemedView>
                </ThemedView>
              )}

              {/* Aula 07: lembrete com opções prontas (decidir rápido, sem calendário). */}
              {!tarefa.feita && (
                <ThemedView style={styles.lembrete}>
                  <ThemedText type="smallBold" themeColor="textSecondary">
                    {tarefa.lembrete_em
                      ? `🔔 Lembrete: ${formatarQuando(new Date(tarefa.lembrete_em))}`
                      : '🔔 Me lembrar'}
                  </ThemedText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <ThemedView style={styles.chips}>
                      {OPCOES_LEMBRETE.map((o) => (
                        <Pressable
                          key={o.rotulo}
                          onPress={() => lembrarEm(o.calcular())}
                          style={[styles.chip, { backgroundColor: theme.backgroundSelected }]}>
                          <ThemedText type="small" themeColor="accent">
                            {o.rotulo}
                          </ThemedText>
                        </Pressable>
                      ))}
                      {tarefa.lembrete_em && (
                        <Pressable
                          onPress={() => lembrarEm(null)}
                          style={[styles.chip, { backgroundColor: theme.backgroundElement }]}>
                          <ThemedText type="small" themeColor="textSecondary">
                            Tirar lembrete
                          </ThemedText>
                        </Pressable>
                      )}
                    </ThemedView>
                  </ScrollView>
                </ThemedView>
              )}

              <Pressable
                onPress={async () => {
                  await alternar(db, tarefa);
                  fechar();
                }}
                style={[styles.botao, { backgroundColor: theme.backgroundSelected }]}>
                <ThemedText type="smallBold" themeColor="accent">
                  {tarefa.feita ? 'Reabrir tarefa' : 'Concluir tarefa inteira'}
                </ThemedText>
              </Pressable>
            </>
          )}
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

const ESFORCOS = [
  { valor: 1, rotulo: '🌿 Leve' },
  { valor: 2, rotulo: 'Médio' },
  { valor: 3, rotulo: '🏔 Pesado' },
];

// ---------- Opções de lembrete (Aula 07) ----------

function emMinutos(min: number) {
  return new Date(Date.now() + min * 60_000);
}

function amanhaAs(hora: number) {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hora, 0, 0, 0);
  return d;
}

function hojeAs(hora: number) {
  const d = new Date();
  d.setHours(hora, 0, 0, 0);
  if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1); // já passou: amanhã
  return d;
}

const OPCOES_LEMBRETE = [
  { rotulo: 'Em 1 min', calcular: () => emMinutos(1) },
  { rotulo: 'Em 30 min', calcular: () => emMinutos(30) },
  { rotulo: 'Em 1 hora', calcular: () => emMinutos(60) },
  { rotulo: 'Às 18h', calcular: () => hojeAs(18) },
  { rotulo: 'Amanhã 9h', calcular: () => amanhaAs(9) },
];

// "hoje 18:00", "amanhã 09:00" ou "25/12 09:00"
function formatarQuando(d: Date) {
  const hora = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const hoje = new Date();
  const amanha = new Date();
  amanha.setDate(hoje.getDate() + 1);
  if (d.toDateString() === hoje.toDateString()) return `hoje ${hora}`;
  if (d.toDateString() === amanha.toDateString()) return `amanhã ${hora}`;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${hora}`;
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  lembrete: {
    gap: Spacing.two,
  },
  chips: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  chip: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.five,
  },
  safe: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    gap: Spacing.three,
  },
  topo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lista: {
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  passo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  flex: { flex: 1 },
  riscado: { textDecorationLine: 'line-through' },
  campo: {
    fontSize: 18,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  botao: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.five,
  },
});
