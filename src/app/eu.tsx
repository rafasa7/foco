import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { Checkin } from '@/components/checkin';
import { GraficoSemana } from '@/components/grafico-semana';
import { RotinaModal } from '@/components/rotina-modal';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useRotinas } from '@/store/rotinas';

// Aba "Eu": check-in e semana (Aula 09) e rotinas (Aula 08). Conquistas na Aula 10.
export default function EuScreen() {
  const theme = useTheme();
  const rotinas = useRotinas((s) => s.rotinas);
  const itens = useRotinas((s) => s.itens);
  const [aberta, setAberta] = useState<number | null>(null);

  return (
    <Screen title="Eu" subtitle="Como você está hoje?">
      <ScrollView style={styles.rolagem} contentContainerStyle={styles.conteudo}>
      {/* Aula 09: check-in e gráfico da semana */}
      <Checkin />
      <GraficoSemana />

      <ThemedView style={styles.secao}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          ROTINAS
        </ThemedText>
        {rotinas.map((r) => {
          const dela = itens.filter((i) => i.rotina_id === r.id);
          const feitos = dela.filter((i) => i.feito_hoje).length;
          const completa = dela.length > 0 && feitos === dela.length;
          return (
            <Pressable key={r.id} onPress={() => setAberta(r.id)}>
              <ThemedView type="backgroundElement" style={styles.cartao}>
                <MaterialCommunityIcons
                  name={r.icone as keyof typeof MaterialCommunityIcons.glyphMap}
                  size={30}
                  color={theme.accent}
                />
                <ThemedView type="backgroundElement" style={styles.textos}>
                  <ThemedText>Rotina da {r.nome.toLowerCase()}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {r.hora}
                    {r.lembrete ? ' · 🔔' : ''} · {completa ? 'completa hoje 🌱' : `${feitos} de ${dela.length}`}
                  </ThemedText>
                </ThemedView>
                <MaterialCommunityIcons name="chevron-right" size={26} color={theme.textSecondary} />
              </ThemedView>
            </Pressable>
          );
        })}
      </ThemedView>

      <ThemedText type="small" themeColor="textSecondary" style={styles.centro}>
        Conquistas chegam na próxima aula.
      </ThemedText>
      </ScrollView>

      <RotinaModal rotinaId={aberta} onFechar={() => setAberta(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  rolagem: {
    alignSelf: 'stretch',
  },
  conteudo: {
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    paddingBottom: 96, // espaço para o botão "+"
  },
  secao: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
  cartao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  textos: {
    flex: 1,
  },
  centro: {
    textAlign: 'center',
  },
});
