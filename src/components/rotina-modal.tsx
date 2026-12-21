import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { somarMinutos, useRotinas } from '@/store/rotinas';

// Tela de uma rotina (Aula 08): checklist do dia + ajustes.
type Props = {
  rotinaId: number | null;
  onFechar: () => void;
};

export function RotinaModal({ rotinaId, onFechar }: Props) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const rotina = useRotinas((s) => s.rotinas.find((r) => r.id === rotinaId));
  const todos = useRotinas((s) => s.itens);
  const { marcar, adicionarItem, apagarItem, mudarHora, ligarLembrete } = useRotinas();

  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState('');

  const itens = todos.filter((i) => i.rotina_id === rotinaId);
  const feitos = itens.filter((i) => i.feito_hoje).length;
  const completa = itens.length > 0 && feitos === itens.length;

  async function adicionar() {
    if (!rotina || !texto.trim()) return;
    const t = texto;
    setTexto('');
    await adicionarItem(db, rotina.id, t);
  }

  async function trocarLembrete(ligado: boolean) {
    if (!rotina) return;
    setAviso((await ligarLembrete(db, rotina, ligado)) ?? '');
  }

  function fechar() {
    setTexto('');
    setAviso('');
    onFechar();
  }

  return (
    <Modal visible={rotina != null} animationType="slide" onRequestClose={fechar}>
      <ThemedView style={styles.tela}>
        <SafeAreaView style={styles.safe}>
          {rotina && (
            <>
              <Pressable onPress={fechar} hitSlop={12}>
                <MaterialCommunityIcons name="arrow-left" size={28} color={theme.text} />
              </Pressable>

              <ThemedView style={styles.titulo}>
                <MaterialCommunityIcons
                  name={rotina.icone as keyof typeof MaterialCommunityIcons.glyphMap}
                  size={34}
                  color={theme.accent}
                />
                <ThemedText type="subtitle">Rotina da {rotina.nome.toLowerCase()}</ThemedText>
              </ThemedView>

              <ThemedText themeColor={completa ? 'accent' : 'textSecondary'}>
                {completa
                  ? 'Rotina completa hoje! 🌱'
                  : `${feitos} de ${itens.length} hoje. Amanhã começa do zero, sem pendência.`}
              </ThemedText>

              <ScrollView contentContainerStyle={styles.lista} keyboardShouldPersistTaps="handled">
                {itens.map((i) => (
                  <Pressable key={i.id} onPress={() => marcar(db, i)} onLongPress={() => apagarItem(db, i.id)}>
                    <ThemedView type="backgroundElement" style={styles.item}>
                      <MaterialCommunityIcons
                        name={i.feito_hoje ? 'check-circle' : 'circle-outline'}
                        size={26}
                        color={i.feito_hoje ? theme.accent : theme.textSecondary}
                      />
                      <ThemedText
                        style={[styles.flex, i.feito_hoje ? styles.riscado : undefined]}
                        themeColor={i.feito_hoje ? 'textSecondary' : 'text'}>
                        {i.texto}
                      </ThemedText>
                    </ThemedView>
                  </Pressable>
                ))}

                <TextInput
                  value={texto}
                  onChangeText={setTexto}
                  onSubmitEditing={adicionar}
                  submitBehavior="submit"
                  returnKeyType="done"
                  placeholder="+ Adicionar item"
                  placeholderTextColor={theme.textSecondary}
                  style={[styles.campo, { color: theme.text, borderColor: theme.backgroundSelected }]}
                />
                <ThemedText type="small" themeColor="textSecondary">
                  Toque para marcar · segure para apagar. Poucos itens funcionam melhor que muitos.
                </ThemedText>
              </ScrollView>

              {/* Ajustes: horário e lembrete diário */}
              <ThemedView type="backgroundElement" style={styles.ajustes}>
                <ThemedView type="backgroundElement" style={styles.linha}>
                  <ThemedText>Horário</ThemedText>
                  <ThemedView type="backgroundElement" style={styles.hora}>
                    <Pressable onPress={() => mudarHora(db, rotina, somarMinutos(rotina.hora, -30))} hitSlop={10}>
                      <MaterialCommunityIcons name="minus-circle-outline" size={28} color={theme.accent} />
                    </Pressable>
                    <ThemedText type="smallBold" style={styles.horaTexto}>
                      {rotina.hora}
                    </ThemedText>
                    <Pressable onPress={() => mudarHora(db, rotina, somarMinutos(rotina.hora, 30))} hitSlop={10}>
                      <MaterialCommunityIcons name="plus-circle-outline" size={28} color={theme.accent} />
                    </Pressable>
                  </ThemedView>
                </ThemedView>
                <ThemedView type="backgroundElement" style={styles.linha}>
                  <ThemedText>Me avisar todo dia</ThemedText>
                  <Switch
                    value={rotina.lembrete === 1}
                    onValueChange={trocarLembrete}
                    trackColor={{ true: theme.accent, false: theme.backgroundSelected }}
                  />
                </ThemedView>
                {aviso !== '' && (
                  <ThemedText type="small" themeColor="textSecondary">
                    {aviso}
                  </ThemedText>
                )}
              </ThemedView>
            </>
          )}
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  safe: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    gap: Spacing.three,
  },
  titulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  lista: {
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  flex: { flex: 1 },
  riscado: { textDecorationLine: 'line-through' },
  campo: {
    fontSize: 18,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  ajustes: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.three,
  },
  linha: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hora: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  horaTexto: {
    fontSize: 20,
    minWidth: 60,
    textAlign: 'center',
  },
});
