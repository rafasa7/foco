import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';

// Aba "Eu": check-in de energia, conquistas e ajustes (Aulas 09 e 10).
export default function EuScreen() {
  return (
    <Screen title="Eu" subtitle="Como você está hoje?">
      <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
        Seu check-in e suas conquistas vão morar aqui.
      </ThemedText>
    </Screen>
  );
}
