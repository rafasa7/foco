import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Botao, Icone } from '@/components/ui';
import { MaxContentWidth, Raio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { amanhaAs, daquiA } from '@/lib/datas';
import { useTarefas, type ProximoPasso } from '@/store/tarefas';
import { useTimer } from '@/store/timer';

// "Agora não". Travar quase sempre tem um motivo, e cada motivo pede uma
// saída diferente (ideia da terapia cognitivo-comportamental para TDAH):
// tarefa grande se quebra, falta de energia se contorna, hora errada se adia.
export function AgoraNao({
  proximo,
  visivel,
  onFechar,
}: {
  proximo: ProximoPasso;
  visivel: boolean;
  onFechar: () => void;
}) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const { adiar, pular } = useTarefas();
  const iniciar = useTimer((s) => s.iniciar);
  const [adiando, setAdiando] = useState(false);
  const { tarefa, passo } = proximo;

  function sair(depois?: () => void) {
    setAdiando(false);
    onFechar();
    depois?.();
  }

  return (
    <Modal visible={visivel} transparent animationType="fade" onRequestClose={() => sair()}>
      <View style={styles.fundo}>
        <Pressable style={styles.flex} onPress={() => sair()} accessibilityLabel="Fechar" />
        <View style={[styles.folha, { backgroundColor: theme.background, paddingBottom: bottom + Spacing.three }]}>
          <View style={styles.conteudo}>
            <ThemedText type="subtitulo">{adiando ? 'Volto com ela quando?' : 'Tudo bem. O que pegou?'}</ThemedText>
            {adiando ? (
              <>
                <Motivo icone="clock-outline" titulo="Daqui a 1 hora" onPress={() => sair(() => adiar(db, tarefa, daquiA(60)))} />
                <Motivo icone="clock-plus-outline" titulo="Daqui a 3 horas" onPress={() => sair(() => adiar(db, tarefa, daquiA(180)))} />
                <Motivo icone="weather-sunset-up" titulo="Amanhã cedo" onPress={() => sair(() => adiar(db, tarefa, amanhaAs(7)))} />
              </>
            ) : (
              <>
                <Motivo
                  icone="scissors-cutting"
                  titulo="Parece grande demais"
                  detalhe="Vamos cortar um pedaço bem pequeno"
                  onPress={() => sair(() => router.push({ pathname: '/tarefa/[id]', params: { id: tarefa.id } }))}
                />
                <Motivo
                  icone="battery-20"
                  titulo="Estou sem energia"
                  detalhe="Só 5 minutos, e depois pode parar"
                  onPress={() =>
                    sair(async () => {
                      await iniciar(
                        db,
                        {
                          tipo: 'foco',
                          tarefaId: tarefa.id,
                          passoId: passo?.id ?? null,
                          texto: passo?.texto ?? tarefa.titulo,
                        },
                        5,
                      );
                      router.push('/timer');
                    })
                  }
                />
                <Motivo
                  icone="clock-outline"
                  titulo="Não é a hora"
                  detalhe="Eu guardo e trago de volta"
                  onPress={() => setAdiando(true)}
                />
                {proximo.fila > 1 && (
                  <Motivo
                    icone="swap-horizontal"
                    titulo="Quero ver outra"
                    detalhe={`Tem mais ${proximo.fila - 1} esperando`}
                    onPress={() => sair(() => pular(tarefa.id))}
                  />
                )}
              </>
            )}
            <Botao
              tipo="texto"
              rotulo={adiando ? 'Voltar' : 'Fechar'}
              onPress={() => (adiando ? setAdiando(false) : sair())}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Motivo({
  icone,
  titulo,
  detalhe,
  onPress,
}: {
  icone: string;
  titulo: string;
  detalhe?: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.motivo, { backgroundColor: theme.card, opacity: pressed ? 0.75 : 1 }]}>
      <Icone nome={icone} tamanho={28} cor={theme.accent} />
      <View style={styles.flex}>
        <ThemedText type="forte">{titulo}</ThemedText>
        {detalhe && (
          <ThemedText type="small" themeColor="textSecondary">
            {detalhe}
          </ThemedText>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fundo: { flex: 1, backgroundColor: 'rgba(10,18,28,0.6)' },
  folha: { borderTopLeftRadius: Raio.palco, borderTopRightRadius: Raio.palco, padding: Spacing.four },
  conteudo: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Spacing.two },
  motivo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 68,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Raio.campo,
  },
});
