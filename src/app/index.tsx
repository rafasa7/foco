import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';

// Aba "Agora": só o próximo passo. Uma coisa por tela.
export default function AgoraScreen() {
  return (
    <Screen title="Agora" subtitle="Olá, Rafael. Um passo de cada vez.">
      <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
        Aqui vai aparecer o seu próximo passo.
      </ThemedText>
    </Screen>
  );
}
