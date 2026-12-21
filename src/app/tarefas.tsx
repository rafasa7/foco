import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';

// Aba "Tarefas": a lista de tudo o que foi capturado (vem na Aula 03 e 04).
export default function TarefasScreen() {
  return (
    <Screen title="Tarefas" subtitle="Tudo o que saiu da sua cabeça fica aqui.">
      <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
        Nenhuma tarefa ainda.
      </ThemedText>
    </Screen>
  );
}
