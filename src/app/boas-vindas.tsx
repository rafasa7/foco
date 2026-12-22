import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Pose } from '@/components/mascote';
import { Palco } from '@/components/palco';
import { ThemedText } from '@/components/themed-text';
import { Botao, BotaoIcone, Campo, Icone, Pegada } from '@/components/ui';
import { MaxContentWidth, Raio, Spacing } from '@/constants/theme';
import { criarRotinaMochila } from '@/db/rotinas';
import { useTheme } from '@/hooks/use-theme';
import { usePerfil, type Publico } from '@/store/perfil';
import { useRotinas } from '@/store/rotinas';
import { useTarefas } from '@/store/tarefas';

// Cadastro do primeiro uso: o Foco se apresenta e pergunta como chamar a
// pessoa. São quatro telas curtas, o botão fica sempre no mesmo lugar e
// nada é obrigatório. Sem e-mail, senha ou data de nascimento.
export default function BoasVindas() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [passo, setPasso] = useState(0);
  const [nome, setNome] = useState('');
  const [publico, setPublico] = useState<Publico>('adulto');
  const [primeira, setPrimeira] = useState('');
  const [salvando, setSalvando] = useState(false);
  const teclado = useTeclado();

  const apelido = nome.trim();
  const crianca = publico === 'crianca';

  const TELAS: { pose: Pose; fala: string; botao: string }[] = [
    { pose: 'mascote', fala: 'Oi! Eu sou o Foco.', botao: 'Oi, Foco!' },
    { pose: 'lembrete', fala: 'E você, quem é?', botao: apelido ? 'É assim mesmo' : 'Prefiro não dizer' },
    { pose: 'distraido', fala: apelido ? `Prazer, ${apelido}!` : 'Prazer!', botao: 'Continuar' },
    { pose: 'comecando', fala: 'Vamos começar pequeno?', botao: primeira.trim() ? 'Começar com esta' : 'Decidir depois' },
  ];
  const tela = TELAS[passo];

  async function avancar() {
    if (passo < TELAS.length - 1) {
      Keyboard.dismiss();
      setPasso(passo + 1);
      return;
    }
    if (salvando) return;
    setSalvando(true);
    try {
      if (crianca) {
        await criarRotinaMochila(db);
        await useRotinas.getState().carregar(db);
      }
      await useTarefas.getState().adicionar(db, { titulo: primeira, esforco: 1 });
      // Por último: assim que "cadastrado" muda, o app abre a aba Agora.
      await usePerfil.getState().salvar(db, { nome: apelido, publico, cadastrado: true });
    } finally {
      setSalvando(false);
    }
  }

  const alturaPalco = teclado ? 170 : Math.min(400, height * (passo === 2 ? 0.36 : 0.46));

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.flex, { backgroundColor: theme.background }]}>
      <Palco
        key={tela.pose}
        pose={tela.pose}
        fala={tela.fala}
        altura={alturaPalco}
        alturaFoco={teclado ? 110 : alturaPalco * 0.62}
        chao={teclado ? 20 : 40}
        topo={
          passo > 0 && !teclado ? (
            <BotaoIcone icone="arrow-left" rotulo="Voltar" onPress={() => setPasso(passo - 1)} />
          ) : undefined
        }
      />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.conteudo}
        keyboardShouldPersistTaps="handled">
        {passo === 0 && (
          <>
            <ThemedText type="titulo">Um passo de cada vez, com companhia</ThemedText>
            <ThemedText themeColor="textSecondary">
              Eu guardo o que você precisa lembrar, corto as coisas grandes em pedacinhos e começo junto.
            </ThemedText>
          </>
        )}
        {passo === 1 && (
          <>
            <ThemedText type="titulo">Como posso te chamar?</ThemedText>
            <Campo
              value={nome}
              onChangeText={setNome}
              onSubmitEditing={avancar}
              maxLength={24}
              autoCapitalize="words"
              autoComplete="given-name"
              returnKeyType="done"
              accessibilityLabel="Seu nome ou apelido"
              placeholder="Seu nome ou apelido"
            />
            <ThemedText type="small" themeColor="textSecondary">
              Fica só neste aparelho. Dá para mudar quando quiser.
            </ThemedText>
          </>
        )}
        {passo === 2 && (
          <>
            <ThemedText type="titulo">Quem vai usar o app?</ThemedText>
            <Escolha
              icone="account-outline"
              titulo="Eu"
              detalhe="Cuido das minhas próprias tarefas"
              ativa={!crianca}
              onPress={() => setPublico('adulto')}
            />
            <Escolha
              icone="account-child-outline"
              titulo="Uma criança, com um adulto por perto"
              detalhe="Com rotina da mochila e menos avisos"
              ativa={crianca}
              onPress={() => setPublico('crianca')}
            />
            {crianca && (
              <ThemedText type="small" themeColor="textSecondary">
                Para o adulto: combinem juntos as rotinas e uma recompensa na aba Eu. Funciona melhor
                quando você participa e elogia o esforço na hora.
              </ThemedText>
            )}
          </>
        )}
        {passo === 3 && (
          <>
            <ThemedText type="titulo">
              Qual é uma coisa pequena para hoje{apelido ? `, ${apelido}` : ''}?
            </ThemedText>
            <Campo
              value={primeira}
              onChangeText={setPrimeira}
              onSubmitEditing={avancar}
              returnKeyType="done"
              accessibilityLabel="Uma coisa pequena para hoje"
              placeholder={crianca ? 'Ex.: guardar os brinquedos' : 'Ex.: responder uma mensagem'}
            />
            <ThemedText type="small" themeColor="textSecondary">
              O Foco é uma ferramenta de organização. Não substitui acompanhamento profissional.
            </ThemedText>
          </>
        )}
      </ScrollView>

      <View style={[styles.rodape, { paddingBottom: (teclado ? 0 : bottom) + Spacing.three }]}>
        <View
          style={styles.pontos}
          accessible
          accessibilityLabel={`Etapa ${passo + 1} de ${TELAS.length}`}>
          {TELAS.map((_, i) => (
            <Pegada key={i} feita={i <= passo} />
          ))}
        </View>
        <Botao rotulo={tela.botao} onPress={avancar} desativado={salvando} />
      </View>
    </KeyboardAvoidingView>
  );
}

function Escolha({
  icone,
  titulo,
  detalhe,
  ativa,
  onPress,
}: {
  icone: string;
  titulo: string;
  detalhe: string;
  ativa: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: ativa }}
      onPress={onPress}
      style={[
        styles.escolha,
        { backgroundColor: theme.card, borderColor: ativa ? theme.accent : 'transparent' },
      ]}>
      <Icone nome={icone} tamanho={30} cor={theme.accent} />
      <View style={styles.flex}>
        <ThemedText type="forte">{titulo}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {detalhe}
        </ThemedText>
      </View>
      {ativa && <Icone nome="check-circle" cor={theme.accent} />}
    </Pressable>
  );
}

function useTeclado() {
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setAberto(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setAberto(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return aberto;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  conteudo: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  rodape: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  pontos: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.two, paddingTop: Spacing.two },
  escolha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 76,
    padding: Spacing.three,
    borderRadius: Raio.cartao,
    borderWidth: 2.5,
  },
});
