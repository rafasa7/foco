import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { checkinDeHoje, useCheckins } from '@/store/checkins';

// Check-in de 3 toques (Aula 09): um toque em cada linha e pronto.
// Salva sozinho quando as três estão escolhidas. Dá para mudar no mesmo dia.

const PERGUNTAS = [
  { chave: 'humor', rotulo: 'Humor', emojis: ['😞', '🙁', '😐', '🙂', '😄'] },
  { chave: 'energia', rotulo: 'Energia', emojis: ['🪫', '🔋', '🔋', '🔋', '⚡'] },
  { chave: 'foco', rotulo: 'Foco', emojis: ['🌫️', '☁️', '⛅', '🌤️', '☀️'] },
] as const;

type Chave = (typeof PERGUNTAS)[number]['chave'];
type Respostas = Partial<Record<Chave, number>>;

export function Checkin() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const semana = useCheckins((s) => s.semana);
  const salvar = useCheckins((s) => s.salvar);
  const hoje = checkinDeHoje(semana);

  const [respostas, setRespostas] = useState<Respostas>({});

  // Se já tem check-in hoje, mostra as respostas salvas.
  useEffect(() => {
    if (hoje) setRespostas({ humor: hoje.humor, energia: hoje.energia, foco: hoje.foco });
  }, [hoje?.dia, hoje?.humor, hoje?.energia, hoje?.foco]); // eslint-disable-line react-hooks/exhaustive-deps

  async function escolher(chave: Chave, valor: number) {
    const novas = { ...respostas, [chave]: valor };
    setRespostas(novas);
    if (novas.humor && novas.energia && novas.foco) {
      await salvar(db, { humor: novas.humor, energia: novas.energia, foco: novas.foco });
    }
  }

  const completo = respostas.humor && respostas.energia && respostas.foco;

  return (
    <ThemedView type="backgroundElement" style={styles.cartao}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {completo ? 'CHECK-IN DE HOJE ✓' : 'CHECK-IN DE HOJE (3 TOQUES)'}
      </ThemedText>

      {PERGUNTAS.map((p) => (
        <View key={p.chave} style={styles.linha}>
          <ThemedText type="small" style={styles.rotulo}>
            {p.rotulo}
          </ThemedText>
          <View style={styles.opcoes}>
            {[1, 2, 3, 4, 5].map((n) => {
              const ativo = respostas[p.chave] === n;
              return (
                <Pressable
                  key={n}
                  onPress={() => escolher(p.chave, n)}
                  accessibilityLabel={`${p.rotulo} ${n} de 5`}
                  style={[
                    styles.opcao,
                    {
                      backgroundColor: ativo ? theme.backgroundSelected : 'transparent',
                      borderColor: ativo ? theme.accent : 'transparent',
                    },
                  ]}>
                  <ThemedText style={[styles.emoji, { opacity: ativo ? 1 : 0.45 }]}>
                    {p.emojis[n - 1]}
                  </ThemedText>
                  <ThemedText type="small" themeColor={ativo ? 'accent' : 'textSecondary'}>
                    {n}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}

      {completo && respostas.energia! <= 2 && (
        <ThemedText type="small" themeColor="accent">
          Energia baixa hoje. Tudo bem: a aba Agora vai sugerir coisas leves. 🌿
        </ThemedText>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  cartao: {
    alignSelf: 'stretch',
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.two,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rotulo: {
    width: 70,
  },
  opcoes: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  opcao: {
    alignItems: 'center',
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderRadius: Spacing.three,
    borderWidth: 1.5,
  },
  emoji: {
    fontSize: 22,
    lineHeight: 28,
  },
});
