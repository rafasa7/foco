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
  const { adicionarPasso, alternarPasso, apagarPasso, alternar, priorizar } = useTarefas();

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

const styles = StyleSheet.create({
  tela: { flex: 1 },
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
