import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { hojeTexto } from '@/db/rotinas';
import { useTheme } from '@/hooks/use-theme';
import { useCheckins } from '@/store/checkins';

// Gráfico da semana (Aula 09): uma barra de energia por dia, feito só com Views.
// Altura da barra = energia (1 a 5). Dia sem check-in fica vazio, sem cobrança.

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const ALTURA = 90;

export function GraficoSemana() {
  const theme = useTheme();
  const semana = useCheckins((s) => s.semana);

  // Monta os 7 últimos dias, do mais antigo para hoje.
  const dias = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const texto = hojeTexto(d);
    return { texto, nome: DIAS[d.getDay()], checkin: semana.find((c) => c.dia === texto) };
  });

  const media = (campo: 'humor' | 'energia' | 'foco') =>
    semana.length ? (semana.reduce((s, c) => s + c[campo], 0) / semana.length).toFixed(1) : '–';

  return (
    <ThemedView type="backgroundElement" style={styles.cartao}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        ENERGIA NA SEMANA
      </ThemedText>

      <View style={styles.barras}>
        {dias.map((d) => (
          <View key={d.texto} style={styles.coluna}>
            <View style={[styles.trilho, { backgroundColor: theme.background }]}>
              {d.checkin && (
                <View
                  style={[
                    styles.barra,
                    {
                      height: (d.checkin.energia / 5) * ALTURA,
                      backgroundColor: theme.accent,
                      opacity: d.checkin.energia <= 2 ? 0.5 : 1,
                    },
                  ]}
                />
              )}
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {d.nome}
            </ThemedText>
          </View>
        ))}
      </View>

      <ThemedText type="small" themeColor="textSecondary">
        Médias: humor {media('humor')} · energia {media('energia')} · foco {media('foco')}
      </ThemedText>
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
  barras: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  coluna: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  trilho: {
    width: 26,
    height: ALTURA,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barra: {
    width: '100%',
    borderRadius: 8,
  },
});
