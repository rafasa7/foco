import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { Mascote } from '@/components/mascote';
import { Tela, voltar } from '@/components/tela';
import { ThemedText } from '@/components/themed-text';
import { Botao, Campo, Cartao, Opcao, Opcoes } from '@/components/ui';
import { diaDaRotina } from '@/lib/datas';
import { usePerfil } from '@/store/perfil';

const METAS = [3, 5, 7, 10];

// Combinado: uma recompensa da vida real. Para crianças, é o adulto quem
// combina junto; o app só conta os dias, que somam e nunca voltam a zero.
export default function CombinadoScreen() {
  const db = useSQLiteContext();
  const { combinado, publico, salvar } = usePerfil();
  const crianca = publico === 'crianca';
  const [premio, setPremio] = useState(combinado?.premio ?? '');
  const [meta, setMeta] = useState(combinado?.meta ?? 5);

  async function guardar() {
    await salvar(db, {
      combinado: { premio: premio.trim(), meta, desde: combinado?.desde ?? diaDaRotina() },
    });
    voltar();
  }

  return (
    <Tela rodape={<Botao rotulo="Combinado!" desativado={!premio.trim()} onPress={guardar} />}>
      <Mascote pose="sequencia" altura={150} halo style={{ alignSelf: 'center' }} />
      <ThemedText type="titulo">{crianca ? 'Nosso combinado' : 'Meu combinado'}</ThemedText>
      <Cartao>
        <ThemedText type="secao">{crianca ? 'O que vamos fazer juntos?' : 'Com o que você vai se presentear?'}</ThemedText>
        <Campo
          value={premio}
          onChangeText={setPremio}
          maxLength={60}
          accessibilityLabel="Recompensa"
          placeholder={crianca ? 'Ex.: noite de filme com pipoca' : 'Ex.: um café especial'}
        />
        <ThemedText type="secao">Depois de quantos dias de rotina?</ThemedText>
        <Opcoes>
          {METAS.map((m) => (
            <Opcao key={m} rotulo={`${m} dias`} ativa={meta === m} onPress={() => setMeta(m)} />
          ))}
        </Opcoes>
        <ThemedText type="small" themeColor="textSecondary">
          Não precisam ser dias seguidos. Um dia sem rotina não apaga nada.
        </ThemedText>
      </Cartao>
      {crianca && (
        <Cartao>
          <ThemedText type="secao">Para o adulto</ThemedText>
          <ThemedText themeColor="textSecondary">
            Elogie na hora e diga o que você viu: “Você começou a mochila sozinho!”. Prefira prêmios
            simples, que vocês possam cumprir. Se ficou difícil, diminua a meta.
          </ThemedText>
        </Cartao>
      )}
      {combinado && (
        <Botao
          tipo="texto"
          rotulo="Remover combinado"
          onPress={async () => {
            await salvar(db, { combinado: null });
            voltar();
          }}
        />
      )}
    </Tela>
  );
}
