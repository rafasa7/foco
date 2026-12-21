import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
} from 'react-native';

import { Mascote } from '@/components/mascote';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTarefas } from '@/store/tarefas';

// Captura rápida (Aula 04): botão "+" que aparece em todas as telas.
// Um toque abre o campo, já com o teclado aberto. Escreveu, apertou Enter: salvo.
export function CapturaRapida() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const adicionar = useTarefas((s) => s.adicionar);

  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState('');
  const [salvou, setSalvou] = useState(false);

  // Trava contra salvar duas vezes (Enter + toque em Salvar, ou toque duplo):
  // enquanto um salvamento está em andamento, os outros são ignorados.
  const salvando = useRef(false);

  async function salvar() {
    const titulo = texto.trim();
    if (!titulo || salvando.current) return;
    salvando.current = true;
    setTexto(''); // limpa já, antes de esperar o banco
    try {
      await adicionar(db, titulo);
      setSalvou(true); // mostra "Anotado!" e deixa o campo aberto para a próxima ideia
    } finally {
      salvando.current = false;
    }
  }

  function fechar() {
    setAberto(false);
    setTexto('');
    setSalvou(false);
  }

  return (
    <>
      <Pressable
        accessibilityLabel="Anotar algo rápido"
        onPress={() => setAberto(true)}
        style={({ pressed }) => [
          styles.botao,
          { backgroundColor: theme.accent, opacity: pressed ? 0.8 : 1 },
        ]}>
        <MaterialCommunityIcons name="plus" size={32} color={theme.background} />
      </Pressable>

      <Modal visible={aberto} transparent animationType="fade" onRequestClose={fechar}>
        {/* Tocar fora do cartão fecha a captura. */}
        <Pressable style={styles.fundo} onPress={fechar}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.centro}>
            <Pressable onPress={() => {}}>
              <ThemedView style={styles.cartao}>
                <ThemedView style={styles.cabecalho}>
                  <Mascote pose="lembrete" tamanho={64} />
                  <ThemedText type="smallBold" themeColor="accent" style={styles.flex}>
                    {salvou ? 'ANOTADO! MAIS ALGUMA COISA?' : 'O QUE ESTÁ NA SUA CABEÇA?'}
                  </ThemedText>
                </ThemedView>
                <TextInput
                  autoFocus
                  value={texto}
                  onChangeText={(t) => {
                    setTexto(t);
                    setSalvou(false);
                  }}
                  onSubmitEditing={salvar}
                  submitBehavior="submit"
                  returnKeyType="done"
                  placeholder="Ex.: pagar a conta de luz"
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.campo,
                    { color: theme.text, backgroundColor: theme.backgroundElement },
                  ]}
                />
                <ThemedView style={styles.acoes}>
                  <Pressable onPress={fechar} style={styles.acao}>
                    <ThemedText themeColor="textSecondary">Fechar</ThemedText>
                  </Pressable>
                  <Pressable
                    onPress={salvar}
                    style={[styles.acao, styles.salvar, { backgroundColor: theme.accent }]}>
                    <ThemedText type="smallBold" style={{ color: theme.background }}>
                      Salvar
                    </ThemedText>
                  </Pressable>
                </ThemedView>
              </ThemedView>
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  botao: {
    position: 'absolute',
    right: Spacing.four,
    bottom: BottomTabInset + Spacing.three,
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  fundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  centro: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.four,
  },
  cartao: {
    borderRadius: Spacing.four,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  campo: {
    fontSize: 18,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  acoes: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.two,
  },
  acao: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.five,
  },
  salvar: {},
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
});
