import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Cartao } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { deTexto, diaDaRotina } from '@/lib/datas';
import { useTheme } from '@/hooks/use-theme';
import { useCheckins } from '@/store/checkins';

// Energia da semana: uma barra por dia. Dia sem check-in fica vazio, sem
// cobrança. Só aparece com 2 check-ins ou mais: antes disso não diz nada.

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const NOMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const NIVEL = ['', 'baixa', 'baixa', 'média', 'alta', 'alta'];
const ALTURA = 84;

export function GraficoSemana() {
  const theme = useTheme();
  const semana = useCheckins((s) => s.semana);
  if (semana.length < 2) return null;

  const dias = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const texto = diaDaRotina(d);
    return { texto, nome: DIAS[deTexto(texto).getDay()], checkin: semana.find((c) => c.dia === texto) };
  });
  const maior = [...semana].sort((a, b) => b.energia - a.energia)[0];
  const varia = semana.some((c) => c.energia !== maior.energia);

  return (
    <Cartao>
      <ThemedText type="secao">Sua energia na semana</ThemedText>
      <View style={styles.barras}>
        {dias.map((d) => (
          <View
            key={d.texto}
            style={styles.coluna}
            accessible
            accessibilityLabel={`${d.nome}: ${d.checkin ? `energia ${NIVEL[d.checkin.energia]}` : 'sem check-in'}`}>
            <View style={[styles.trilho, { backgroundColor: theme.background }]}>
              {d.checkin && (
                <View
                  style={[styles.barra, { height: (d.checkin.energia / 5) * ALTURA, backgroundColor: theme.accent }]}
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
        {varia
          ? `Seu dia com mais energia foi ${NOMES[deTexto(maior.dia).getDay()]}. Bom para lembrar ao planejar.`
          : 'Sua energia ficou parecida nos dias em que você marcou.'}
      </ThemedText>
    </Cartao>
  );
}

const styles = StyleSheet.create({
  barras: { flexDirection: 'row', justifyContent: 'space-between' },
  coluna: { alignItems: 'center', gap: Spacing.one },
  trilho: { width: 28, height: ALTURA, borderRadius: 14, justifyContent: 'flex-end', overflow: 'hidden' },
  barra: { width: '100%', borderRadius: 14 },
});
