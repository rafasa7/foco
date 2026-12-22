import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { Tela } from '@/components/tela';
import { ThemedText } from '@/components/themed-text';
import { Botao, Campo, Cartao, Opcao, Opcoes } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { criarRotinaMochila } from '@/db/rotinas';
import { useTheme } from '@/hooks/use-theme';
import { avisosNaHoraExata, cancelarTudo, pedirHoraExata } from '@/lib/notificacoes';
import { useCheckins } from '@/store/checkins';
import { usePerfil, type Aparencia, type Preferencias } from '@/store/perfil';
import { useRotinas } from '@/store/rotinas';
import { useTarefas } from '@/store/tarefas';
import { useTimer } from '@/store/timer';

const APARENCIAS: { valor: Aparencia; rotulo: string }[] = [
  { valor: 'sistema', rotulo: 'Igual ao celular' },
  { valor: 'claro', rotulo: 'Claro' },
  { valor: 'escuro', rotulo: 'Escuro' },
];

export default function AjustesScreen() {
  const db = useSQLiteContext();
  const perfil = usePerfil();
  const [nome, setNome] = useState(perfil.nome);
  const [exata, setExata] = useState(true);
  const [apagando, setApagando] = useState(false);

  useEffect(() => {
    avisosNaHoraExata().then(setExata).catch(() => {});
  }, []);

  const mudar = (m: Partial<Preferencias>) => perfil.salvar(db, m);

  async function apagarDados() {
    await cancelarTudo();
    await useTimer.getState().encerrar(db, false);
    await perfil.recomecar(db); // volta para o cadastro
    await Promise.all([
      useTarefas.getState().carregar(db),
      useRotinas.getState().carregar(db),
      useCheckins.getState().carregar(db),
    ]);
  }

  return (
    <Tela>
      <ThemedText type="titulo">Ajustes</ThemedText>

      <Cartao>
        <ThemedText type="secao">Como posso te chamar?</ThemedText>
        <Campo
          value={nome}
          onChangeText={setNome}
          onEndEditing={() => mudar({ nome: nome.trim() })}
          onBlur={() => mudar({ nome: nome.trim() })}
          maxLength={24}
          autoCapitalize="words"
          returnKeyType="done"
          accessibilityLabel="Seu nome ou apelido"
          placeholder="Seu nome ou apelido"
        />
        <ThemedText type="secao">Quem usa</ThemedText>
        <Opcoes>
          <Opcao rotulo="Eu" ativa={perfil.publico === 'adulto'} onPress={() => mudar({ publico: 'adulto' })} />
          <Opcao
            rotulo="Criança, com um adulto"
            ativa={perfil.publico === 'crianca'}
            onPress={async () => {
              await mudar({ publico: 'crianca' });
              await criarRotinaMochila(db);
              await useRotinas.getState().carregar(db);
            }}
          />
        </Opcoes>
      </Cartao>

      <Cartao>
        <ThemedText type="secao">Tamanho do Foco</ThemedText>
        <Opcoes>
          <Opcao rotulo="Grande" ativa={perfil.ilustrado} onPress={() => mudar({ ilustrado: true })} />
          <Opcao rotulo="Discreto" ativa={!perfil.ilustrado} onPress={() => mudar({ ilustrado: false })} />
        </Opcoes>
        <ThemedText type="secao">Cores</ThemedText>
        <Opcoes>
          {APARENCIAS.map((a) => (
            <Opcao key={a.valor} rotulo={a.rotulo} ativa={perfil.aparencia === a.valor} onPress={() => mudar({ aparencia: a.valor })} />
          ))}
        </Opcoes>
        <Chave rotulo="Animações" valor={perfil.movimento} onMudar={(movimento) => mudar({ movimento })} />
        <Chave rotulo="Sons" valor={perfil.som} onMudar={(som) => mudar({ som })} />
        <Chave rotulo="Vibração" valor={perfil.vibracao} onMudar={(vibracao) => mudar({ vibracao })} />
      </Cartao>

      {!exata && (
        <Cartao>
          <ThemedText type="secao">Avisos na hora certa</ThemedText>
          <ThemedText themeColor="textSecondary">
            O Android pode atrasar os lembretes para poupar bateria. Permita “Alarmes e lembretes”
            para o Foco avisar no minuto certo. Vale para os próximos lembretes que você criar.
          </ThemedText>
          <Botao tipo="suave" rotulo="Permitir" onPress={() => pedirHoraExata().then(setExata).catch(() => {})} />
        </Cartao>
      )}

      <Cartao>
        <ThemedText type="secao">Precisa de ajuda agora?</ThemedText>
        <Botao tipo="suave" rotulo="Ver com quem falar" icone="hand-heart-outline" onPress={() => router.push('/ajuda')} />
      </Cartao>

      <Cartao>
        <ThemedText type="secao">Seus dados</ThemedText>
        <ThemedText themeColor="textSecondary">
          Tudo o que você escreve fica só neste aparelho: não há conta, anúncio nem rastreamento. O Foco
          ajuda a organizar o dia; não faz diagnóstico nem substitui acompanhamento profissional.
        </ThemedText>
        {apagando ? (
          <>
            <ThemedText type="forte">Apagar tarefas, rotinas, check-ins e nome? Não dá para desfazer.</ThemedText>
            <View style={styles.linha}>
              <Botao tipo="suave" rotulo="Cancelar" onPress={() => setApagando(false)} style={styles.flex} />
              <Botao rotulo="Apagar tudo" onPress={apagarDados} style={styles.flex} />
            </View>
          </>
        ) : (
          <Botao tipo="texto" rotulo="Apagar meus dados" onPress={() => setApagando(true)} />
        )}
      </Cartao>
    </Tela>
  );
}

function Chave({ rotulo, valor, onMudar }: { rotulo: string; valor: boolean; onMudar: (v: boolean) => void }) {
  const theme = useTheme();
  return (
    <View style={styles.chave}>
      <ThemedText style={styles.flex}>{rotulo}</ThemedText>
      <Switch
        accessibilityLabel={rotulo}
        value={valor}
        onValueChange={onMudar}
        thumbColor="#FFFFFF"
        trackColor={{ true: theme.accent, false: theme.borda }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  linha: { flexDirection: 'row', gap: Spacing.two },
  chave: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
});
