import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useSQLiteContext } from 'expo-sqlite';
import { FlatList, Pressable, StyleSheet } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTarefas } from '@/store/tarefas';

// Aba "Tarefas": mostra a lista do store (que vem do banco).
// Novas tarefas entram pelo botão "+" (captura rápida), em qualquer tela.
export default function TarefasScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const tarefas = useTarefas((s) => s.tarefas);
  const alternar = useTarefas((s) => s.alternar);
  const apagar = useTarefas((s) => s.apagar);

  return (
    <Screen title="Tarefas" subtitle="Tudo o que saiu da sua cabeça fica aqui.">
      <FlatList
        style={styles.lista}
        contentContainerStyle={styles.listaConteudo}
        data={tarefas}
        keyExtractor={(t) => String(t.id)}
        ListEmptyComponent={
          <ThemedText themeColor="textSecondary" style={styles.centro}>
            Nada por aqui. Toque no + para anotar algo.
          </ThemedText>
        }
        ListFooterComponent={
          tarefas.length > 0 ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.centro}>
              Toque para concluir · segure para apagar
            </ThemedText>
          ) : undefined
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => alternar(db, item)} onLongPress={() => apagar(db, item.id)}>
            <ThemedView type="backgroundElement" style={styles.item}>
              <MaterialCommunityIcons
                name={item.feita ? 'check-circle' : 'circle-outline'}
                size={26}
                color={item.feita ? theme.accent : theme.textSecondary}
              />
              <ThemedText
                style={[styles.titulo, item.feita ? styles.feita : undefined]}
                themeColor={item.feita ? 'textSecondary' : 'text'}>
                {item.titulo}
              </ThemedText>
            </ThemedView>
          </Pressable>
        )}
      />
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
    paddingBottom: 96, // espaço para o botão "+" não cobrir a última tarefa
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  titulo: {
    flex: 1,
  },
  feita: {
    textDecorationLine: 'line-through',
  },
  centro: {
    textAlign: 'center',
  },
});
