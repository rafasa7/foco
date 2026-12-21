import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { alternarFeita, apagarTarefa, criarTarefa, listarTarefas, type Tarefa } from '@/db/database';
import { useTheme } from '@/hooks/use-theme';

// Aba "Tarefas": lê e grava no banco de dados (Aula 03).
export default function TarefasScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);

  const recarregar = useCallback(async () => {
    setTarefas(await listarTarefas(db));
  }, [db]);

  // Recarrega sempre que a aba aparece na tela.
  useFocusEffect(
    useCallback(() => {
      recarregar();
    }, [recarregar]),
  );

  // Botão provisório: a captura de verdade (botão "+") chega na Aula 04.
  async function adicionarTeste() {
    await criarTarefa(db, `Tarefa de teste ${tarefas.length + 1}`);
    await recarregar();
  }

  async function tocar(tarefa: Tarefa) {
    await alternarFeita(db, tarefa);
    await recarregar();
  }

  async function segurar(tarefa: Tarefa) {
    await apagarTarefa(db, tarefa.id);
    await recarregar();
  }

  return (
    <Screen title="Tarefas" subtitle="Tudo o que saiu da sua cabeça fica aqui.">
      <FlatList
        style={styles.lista}
        contentContainerStyle={styles.listaConteudo}
        data={tarefas}
        keyExtractor={(t) => String(t.id)}
        ListEmptyComponent={
          <ThemedText themeColor="textSecondary" style={styles.centro}>
            Nenhuma tarefa ainda.
          </ThemedText>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => tocar(item)} onLongPress={() => segurar(item)}>
            <ThemedView type="backgroundElement" style={styles.item}>
              <MaterialCommunityIcons
                name={item.feita ? 'check-circle' : 'circle-outline'}
                size={26}
                color={item.feita ? theme.accent : theme.textSecondary}
              />
              <ThemedText
                style={item.feita ? styles.feita : undefined}
                themeColor={item.feita ? 'textSecondary' : 'text'}>
                {item.titulo}
              </ThemedText>
            </ThemedView>
          </Pressable>
        )}
      />

      <Pressable onPress={adicionarTeste} style={({ pressed }) => pressed && { opacity: 0.7 }}>
        <ThemedView type="backgroundSelected" style={styles.botao}>
          <ThemedText type="smallBold" themeColor="accent">
            + Adicionar tarefa de teste
          </ThemedText>
        </ThemedView>
      </Pressable>

      <ThemedText type="small" themeColor="textSecondary" style={styles.centro}>
        Toque para concluir · segure para apagar
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  lista: {
    flex: 1,
    alignSelf: 'stretch',
  },
  listaConteudo: {
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  feita: {
    textDecorationLine: 'line-through',
  },
  botao: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.five,
  },
  centro: {
    textAlign: 'center',
  },
});
