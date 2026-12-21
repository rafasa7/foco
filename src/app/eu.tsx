import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { RotinaModal } from '@/components/rotina-modal';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useRotinas } from '@/store/rotinas';

// Aba "Eu": rotinas (Aula 08). Check-in e conquistas chegam nas Aulas 09 e 10.
export default function EuScreen() {
  const theme = useTheme();
  const rotinas = useRotinas((s) => s.rotinas);
  const itens = useRotinas((s) => s.itens);
  const [aberta, setAberta] = useState<number | null>(null);

  return (
    <Screen title="Eu" subtitle="Como você está hoje?">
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

      <ThemedText themeColor="textSecondary" style={styles.centro}>
        Check-in de energia e conquistas chegam nas próximas aulas.
      </ThemedText>

      <RotinaModal rotinaId={aberta} onFechar={() => setAberta(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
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
