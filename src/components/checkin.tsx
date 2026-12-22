import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Cartao, Icone } from '@/components/ui';
import { Raio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { checkinDeHoje, useCheckins } from '@/store/checkins';
import { useRotinas } from '@/store/rotinas';

// Check-in de três toques. Três níveis, com palavra e desenho: escolher entre
// cinco baterias parecidas cansava mais do que ajudava. No banco continuam
// as notas de 1 a 5 (1, 3 e 5), então o histórico antigo segue valendo.

const NIVEIS = [1, 3, 5];
const PERGUNTAS = [
  {
    chave: 'humor',
    rotulo: 'Humor',
    opcoes: [
      ['emoticon-sad-outline', 'Difícil'],
      ['emoticon-neutral-outline', 'Normal'],
      ['emoticon-happy-outline', 'Bom'],
    ],
  },
  {
    chave: 'energia',
    rotulo: 'Energia',
    opcoes: [
      ['battery-20', 'Baixa'],
      ['battery-50', 'Média'],
      ['battery', 'Alta'],
    ],
  },
  {
    chave: 'foco',
    rotulo: 'Atenção',
    opcoes: [
      ['weather-fog', 'Nublada'],
      ['weather-partly-cloudy', 'Vai e vem'],
      ['weather-sunny', 'Clara'],
    ],
  },
] as const;

type Chave = (typeof PERGUNTAS)[number]['chave'];
type Respostas = Partial<Record<Chave, number>>;

export function Checkin() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const semana = useCheckins((s) => s.semana);
  const salvar = useCheckins((s) => s.salvar);
  const hoje = checkinDeHoje(semana);
  // O que já foi salvo hoje, com os toques ainda não salvos por cima. Os
  // toques valem só para o dia em que foram dados: virou o dia, em branco.
  const dia = useRotinas((s) => s.dia);
  const [toques, setToques] = useState<{ dia: string; valores: Respostas }>({ dia, valores: {} });
  const respostas: Respostas = {
    ...(hoje && { humor: hoje.humor, energia: hoje.energia, foco: hoje.foco }),
    ...(toques.dia === dia && toques.valores),
  };

  async function escolher(chave: Chave, valor: number) {
    const novas = { ...respostas, [chave]: valor };
    setToques({ dia, valores: novas });
    if (novas.humor && novas.energia && novas.foco) {
      await salvar(db, { humor: novas.humor, energia: novas.energia, foco: novas.foco });
    }
  }

  // Notas antigas 2 e 4 caem no nível mais próximo.
  const nivel = (v?: number) => (v == null ? null : v <= 2 ? 1 : v === 3 ? 3 : 5);

  return (
    <Cartao>
      <ThemedText type="secao">Como você está hoje?</ThemedText>
      {PERGUNTAS.map((p) => (
        <View key={p.chave} style={styles.pergunta}>
          <ThemedText type="small" themeColor="textSecondary">
            {p.rotulo}
          </ThemedText>
          <View style={styles.opcoes}>
            {p.opcoes.map(([icone, palavra], i) => {
              const ativa = nivel(respostas[p.chave]) === NIVEIS[i];
              const cor = ativa ? theme.onAccent : theme.text;
              return (
                <Pressable
                  key={palavra}
                  accessibilityRole="radio"
                  accessibilityLabel={`${p.rotulo}: ${palavra}`}
                  accessibilityState={{ checked: ativa }}
                  onPress={() => escolher(p.chave, NIVEIS[i])}
                  style={[styles.opcao, { backgroundColor: ativa ? theme.accent : theme.background }]}>
                  <Icone nome={icone} tamanho={28} cor={cor} />
                  <ThemedText type="small" style={{ color: cor }}>
                    {palavra}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      {hoje && hoje.energia <= 2 && (
        <ThemedText type="small">Obrigado por contar. Hoje eu trago as coisas leves primeiro.</ThemedText>
      )}
    </Cartao>
  );
}

const styles = StyleSheet.create({
  pergunta: { gap: Spacing.one },
  opcoes: { flexDirection: 'row', gap: Spacing.two },
  opcao: {
    flex: 1,
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Raio.campo,
  },
});
