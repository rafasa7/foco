import { Linking } from 'react-native';

import { Tela } from '@/components/tela';
import { ThemedText } from '@/components/themed-text';
import { Botao, Cartao } from '@/components/ui';
import { useAviso } from '@/store/aviso';
import { usePerfil } from '@/store/perfil';

// Sempre disponível, sem internet, e nunca aberta por um "diagnóstico" do app.
export default function Ajuda() {
  const crianca = usePerfil((s) => s.publico === 'crianca');
  const ligar = (numero: string) =>
    Linking.openURL(`tel:${numero}`).catch(() =>
      useAviso.getState().avisar(`Não consegui abrir o telefone. Ligue para ${numero}.`),
    );

  return (
    <Tela>
      <ThemedText type="titulo">Você não precisa passar por isso sem companhia</ThemedText>
      {crianca && (
        <Cartao>
          <ThemedText type="secao">Chame um adulto de confiança</ThemedText>
          <ThemedText themeColor="textSecondary">
            Pode ser alguém da família, da escola ou um vizinho. Diga: “Preciso de ajuda agora”.
          </ThemedText>
        </Cartao>
      )}
      <Cartao>
        <ThemedText type="secao">Conversar com alguém</ThemedText>
        <ThemedText themeColor="textSecondary">
          O CVV ouve você de graça, a qualquer hora, sem julgar. Atende todo o Brasil.
        </ThemedText>
        <Botao rotulo="Ligar para o CVV: 188" icone="phone" onPress={() => ligar('188')} />
      </Cartao>
      <Cartao>
        <ThemedText type="secao">Emergência</ThemedText>
        <ThemedText themeColor="textSecondary">
          Se você ou outra pessoa está em perigo agora, chame o SAMU. É de graça, 24 horas.
        </ThemedText>
        <Botao tipo="suave" rotulo="Ligar para o SAMU: 192" icone="phone" onPress={() => ligar('192')} />
      </Cartao>
    </Tela>
  );
}
