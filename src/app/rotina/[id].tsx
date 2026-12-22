import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { Hora } from '@/components/hora';
import { Mascote } from '@/components/mascote';
import { Tela } from '@/components/tela';
import { ThemedText } from '@/components/themed-text';
import { BotaoIcone, Campo, Cartao, Icone, Medalhinha } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { comNome, usePerfil } from '@/store/perfil';
import { useRotinas } from '@/store/rotinas';

// Uma rotina: a lista do dia. Editar fica atrás de um botão, para a lista
// continuar limpa e ninguém apagar um item sem querer.
export default function RotinaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const theme = useTheme();
  const nome = usePerfil((s) => s.nome);
  const rotina = useRotinas((s) => s.rotinas.find((r) => r.id === Number(id)));
  const todos = useRotinas((s) => s.itens);
  const { marcar, adicionarItem, apagarItem, mudarHora, ligarLembrete } = useRotinas();
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState('');

  if (!rotina) return <Tela>{null}</Tela>;

  const itens = todos.filter((i) => i.rotina_id === rotina.id);
  const feitos = itens.filter((i) => i.feito_hoje).length;
  const completa = itens.length > 0 && feitos === itens.length;

  function adicionar() {
    adicionarItem(db, rotina!.id, texto);
    setTexto('');
  }

  return (
    <Tela
      direita={
        <BotaoIcone
          icone={editando ? 'check' : 'pencil-outline'}
          rotulo={editando ? 'Terminar de editar' : 'Editar rotina'}
          onPress={() => setEditando(!editando)}
        />
      }>
      <View style={styles.topo}>
        <View style={styles.flex}>
          <ThemedText type="titulo">Rotina da {rotina.nome.toLowerCase()}</ThemedText>
          <ThemedText themeColor={completa ? 'warm' : 'textSecondary'} accessibilityLiveRegion="polite">
            {completa ? `${comNome('Completa', nome)}!` : `${feitos} de ${itens.length} feitos`}
          </ThemedText>
        </View>
        <Mascote
          pose={completa ? 'sequencia' : rotina.id === 2 ? 'pausa' : 'mascote'}
          altura={rotina.id === 2 && !completa ? 96 : 132}
          halo
        />
      </View>

      <Cartao style={styles.lista}>
        {itens.map((i) => (
          <View key={i.id} style={styles.item}>
            <Medalhinha feita={!!i.feito_hoje} rotulo={i.texto} onPress={() => marcar(db, i)} />
            <Pressable style={styles.texto} onPress={() => marcar(db, i)} accessible={false}>
              <ThemedText
                type="forte"
                style={i.feito_hoje ? styles.riscado : undefined}
                themeColor={i.feito_hoje ? 'textSecondary' : 'text'}>
                {i.texto}
              </ThemedText>
            </Pressable>
            {editando && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Apagar ${i.texto}`}
                onPress={() => apagarItem(db, i)}
                style={styles.apagar}>
                <Icone nome="close" tamanho={20} cor={theme.textSecondary} />
              </Pressable>
            )}
          </View>
        ))}
        {(editando || itens.length === 0) && (
          <View style={styles.novo}>
            <Campo
              value={texto}
              onChangeText={setTexto}
              onSubmitEditing={adicionar}
              submitBehavior="submit"
              returnKeyType="done"
              accessibilityLabel="Novo item"
              placeholder="Novo item"
              style={styles.flex}
            />
            <BotaoIcone
              icone="plus"
              rotulo="Adicionar item"
              cor={theme.onAccent}
              onPress={adicionar}
              style={{ backgroundColor: theme.accent }}
            />
          </View>
        )}
      </Cartao>

      {editando ? (
        <Cartao>
          <ThemedText type="secao">Horário</ThemedText>
          <Hora valor={rotina.hora} onMudar={(h) => mudarHora(db, rotina, h)} />
          <View style={styles.aviso}>
            <ThemedText style={styles.flex}>Me avisar todo dia</ThemedText>
            <Switch
              accessibilityLabel="Me avisar todo dia"
              value={rotina.lembrete === 1}
              onValueChange={(v) => ligarLembrete(db, rotina, v)}
              thumbColor="#FFFFFF"
              trackColor={{ true: theme.accent, false: theme.borda }}
            />
          </View>
        </Cartao>
      ) : (
        <ThemedText type="small" themeColor="textSecondary" style={styles.centro}>
          Amanhã começa de novo, sem nada pendente.
        </ThemedText>
      )}
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topo: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.three, paddingHorizontal: Spacing.two },
  lista: { gap: 0, paddingVertical: Spacing.two, paddingHorizontal: Spacing.two },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: 64 },
  texto: { flex: 1, minHeight: 64, justifyContent: 'center', paddingHorizontal: Spacing.two },
  apagar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  novo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.two },
  aviso: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  riscado: { textDecorationLine: 'line-through' },
  centro: { textAlign: 'center' },
});
