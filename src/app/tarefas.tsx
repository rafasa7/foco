import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';

import { DetalheTarefa } from '@/components/detalhe-tarefa';
import { Mascote } from '@/components/mascote';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTarefas } from '@/store/tarefas';

// Aba "Tarefas": mostra a lista do store (que vem do banco).
// Novas tarefas entram pelo botão "+" (captura rápida), em qualquer tela.
// Aula 05: tocar na tarefa abre o detalhe, onde ela vira passos pequenos.
export default function TarefasScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const tarefas = useTarefas((s) => s.tarefas);
  const passos = useTarefas((s) => s.passos);
  const alternar = useTarefas((s) => s.alternar);
  const apagar = useTarefas((s) => s.apagar);
  const [aberta, setAberta] = useState<number | null>(null);

  // Prioridades primeiro; depois a ordem que vem do banco.
  const ordenadas = [...tarefas].sort(
    (a, b) => a.feita - b.feita || b.prioridade - a.prioridade,
  );

  return (
    <Screen title="Tarefas" subtitle="Tudo o que saiu da sua cabeça fica aqui.">
      <FlatList
        style={styles.lista}
        contentContainerStyle={styles.listaConteudo}
        data={ordenadas}
        keyExtractor={(t) => String(t.id)}
        ListEmptyComponent={
          <ThemedView style={styles.vazio}>
            <Mascote pose="lembrete" tamanho={200} />
            <ThemedText themeColor="textSecondary" style={styles.centro}>
              Nada por aqui. Lembrou de algo? Toque no + e o Foco anota para você.
            </ThemedText>
          </ThemedView>
        }
        ListFooterComponent={
          tarefas.length > 0 ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.centro}>
              Círculo conclui · toque abre os passos · segure apaga
            </ThemedText>
          ) : undefined
        }
        renderItem={({ item }) => {
          const dela = passos.filter((p) => p.tarefa_id === item.id);
          const feitos = dela.filter((p) => p.feito).length;
          return (
            <Pressable onPress={() => setAberta(item.id)} onLongPress={() => apagar(db, item.id)}>
              <ThemedView type="backgroundElement" style={styles.item}>
                <Pressable onPress={() => alternar(db, item)} hitSlop={10}>
                  <MaterialCommunityIcons
                    name={item.feita ? 'check-circle' : 'circle-outline'}
                    size={26}
                    color={item.feita ? theme.accent : theme.textSecondary}
                  />
                </Pressable>
                <ThemedView type="backgroundElement" style={styles.textos}>
                  <ThemedText
                    style={item.feita ? styles.feita : undefined}
                    themeColor={item.feita ? 'textSecondary' : 'text'}>
                    {item.titulo}
                  </ThemedText>
                  {dela.length > 0 && (
                    <ThemedText type="small" themeColor="textSecondary">
                      {feitos} de {dela.length} passos
                    </ThemedText>
                  )}
                </ThemedView>
                {item.prioridade === 1 && !item.feita && (
                  <MaterialCommunityIcons name="star" size={22} color={theme.accent} />
                )}
              </ThemedView>
            </Pressable>
          );
        }}
      />
      <DetalheTarefa tarefaId={aberta} onFechar={() => setAberta(null)} />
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
  textos: {
    flex: 1,
  },
  feita: {
    textDecorationLine: 'line-through',
  },
  centro: {
    textAlign: 'center',
  },
  vazio: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingTop: Spacing.four,
  },
});
