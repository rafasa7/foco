import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Mascote } from '@/components/mascote';
import { ThemedText } from '@/components/themed-text';
import { Botao, Campo, Cartao, Icone, Opcao, Opcoes } from '@/components/ui';
import { MaxContentWidth, Raio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { hojeTexto } from '@/lib/datas';
import { somarDias } from '@/db/database';
import { useTarefas } from '@/store/tarefas';

// Captura rápida: um toque abre o campo, já com o teclado. Escreveu, Enter:
// salvo. Dia e esforço são opcionais; pensar neles nunca atrasa a anotação.

const ESFORCOS = [
  { valor: 1, rotulo: 'Leve', icone: 'feather' },
  { valor: 3, rotulo: 'Pesada', icone: 'weight' },
];

export function CapturaRapida() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const { top } = useSafeAreaInsets();
  const adicionar = useTarefas((s) => s.adicionar);

  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState('');
  const [salvou, setSalvou] = useState(false);
  const [quando, setQuando] = useState<'hoje' | 'amanha' | null>(null);
  const [esforco, setEsforco] = useState(2);

  // Trava contra salvar duas vezes (Enter + toque em Guardar, ou toque duplo).
  const salvando = useRef(false);

  function limpar() {
    setTexto('');
    setQuando(null);
    setEsforco(2);
  }

  async function salvar() {
    const titulo = texto.trim();
    if (!titulo || salvando.current) return;
    salvando.current = true;
    const hoje = hojeTexto();
    const dia = quando === 'hoje' ? hoje : quando === 'amanha' ? somarDias(hoje, 1) : null;
    limpar();
    try {
      await adicionar(db, { titulo, dia, esforco });
      setSalvou(true); // deixa o campo aberto para a próxima ideia
    } finally {
      salvando.current = false;
    }
  }

  function fechar() {
    setAberto(false);
    setSalvou(false);
    limpar();
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Anotar algo rápido"
        onPress={() => setAberto(true)}
        style={({ pressed }) => [
          styles.barra,
          { backgroundColor: theme.background, opacity: pressed ? 0.8 : 1 },
        ]}>
        <ThemedText themeColor="textSecondary" style={styles.flex}>
          O que está na sua cabeça?
        </ThemedText>
        <View style={[styles.mais, { backgroundColor: theme.accent }]}>
          <Icone nome="plus" tamanho={26} cor={theme.onAccent} />
        </View>
      </Pressable>

      <Modal visible={aberto} transparent animationType="fade" onRequestClose={fechar}>
        <View style={[styles.fundo, { paddingTop: top + 96 }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={fechar} accessibilityLabel="Fechar" />
          {/* O cartão fica no alto da tela: o teclado nunca o cobre. */}
          <View style={styles.lugar}>
            {/* O Foco se debruça na beirada do cartão, com o bilhete na pata. */}
            <Mascote pose="lembrete" altura={116} sombra={false} style={styles.foco} />
            <Cartao>
              <ThemedText type="secao" accessibilityLiveRegion="polite">
                {salvou ? 'Anotado! Mais alguma coisa?' : 'Fala que eu anoto'}
              </ThemedText>
              <Campo
                autoFocus
                value={texto}
                onChangeText={(t) => {
                  setTexto(t);
                  if (t) setSalvou(false);
                }}
                onSubmitEditing={salvar}
                submitBehavior="submit"
                returnKeyType="done"
                accessibilityLabel="O que você quer anotar"
                placeholder="Ex.: pagar a conta de luz"
              />
              <Opcoes>
                <Opcao rotulo="Hoje" ativa={quando === 'hoje'} onPress={() => setQuando(quando === 'hoje' ? null : 'hoje')} />
                <Opcao rotulo="Amanhã" ativa={quando === 'amanha'} onPress={() => setQuando(quando === 'amanha' ? null : 'amanha')} />
                {ESFORCOS.map((e) => (
                  <Opcao
                    key={e.valor}
                    rotulo={e.rotulo}
                    icone={e.icone}
                    ativa={esforco === e.valor}
                    onPress={() => setEsforco(esforco === e.valor ? 2 : e.valor)}
                  />
                ))}
              </Opcoes>
              <View style={styles.acoes}>
                <Botao tipo="texto" rotulo="Fechar" onPress={fechar} />
                <Botao rotulo="Guardar" desativado={!texto.trim()} onPress={salvar} style={styles.flex} />
              </View>
            </Cartao>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  barra: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingLeft: Spacing.four,
    paddingRight: Spacing.one,
    borderRadius: Raio.total,
  },
  mais: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  fundo: { flex: 1, backgroundColor: 'rgba(10,18,28,0.6)', paddingHorizontal: Spacing.three },
  lugar: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  foco: { alignSelf: 'flex-end', marginRight: Spacing.four, marginBottom: -10, zIndex: 1 },
  acoes: { flexDirection: 'row', gap: Spacing.two },
});
