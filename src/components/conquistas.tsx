import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Botao, Cartao, Icone } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { MEDALHAS, type Medalha, type Numeros } from '@/db/conquistas';
import { useTheme } from '@/hooks/use-theme';

// Conquistas em forma de medalhinha de coleira. Mostra as ganhas e só a mais
// próxima: uma lista de coisas que faltam seria mais uma cobrança.
export function Conquistas({ numeros: n }: { numeros: Numeros }) {
  const theme = useTheme();
  const [todas, setTodas] = useState(false);

  const ganhas = MEDALHAS.filter((m) => m.valor(n) >= m.meta);
  const faltam = MEDALHAS.filter((m) => m.valor(n) < m.meta).sort(
    (a, b) => b.valor(n) / b.meta - a.valor(n) / a.meta,
  );
  const proxima = faltam[0];

  return (
    <Cartao>
      <ThemedText type="secao">Conquistas</ThemedText>
      {(ganhas.length > 0 || todas) && (
        <View style={styles.grade}>
          {(todas ? [...ganhas, ...faltam] : ganhas).map((m) => (
            <Medalhao key={m.id} medalha={m} ganha={ganhas.includes(m)} />
          ))}
        </View>
      )}
      {proxima && !todas && (
        <View style={styles.proxima}>
          <ThemedText type="small" themeColor="textSecondary">
            A mais perto: {proxima.nome} ({proxima.valor(n)} de {proxima.meta})
          </ThemedText>
          <View style={[styles.trilho, { backgroundColor: theme.background }]}>
            <View
              style={[
                styles.barra,
                { width: `${(proxima.valor(n) / proxima.meta) * 100}%`, backgroundColor: theme.warm },
              ]}
            />
          </View>
        </View>
      )}
      {faltam.length > 1 && (
        <Botao tipo="texto" rotulo={todas ? 'Mostrar menos' : 'Ver todas'} onPress={() => setTodas(!todas)} />
      )}
    </Cartao>
  );
}

function Medalhao({ medalha, ganha }: { medalha: Medalha; ganha: boolean }) {
  const theme = useTheme();
  const cor = ganha ? theme.warm : theme.borda;
  return (
    <View
      style={styles.medalha}
      accessible
      accessibilityLabel={`${medalha.nome}, ${ganha ? 'conquistada' : 'ainda não'}`}>
      <View style={[styles.argola, { borderColor: cor }]} />
      <View
        style={[
          styles.disco,
          { borderColor: cor, backgroundColor: ganha ? theme.warmSuave : 'transparent' },
        ]}>
        <Icone nome={medalha.icone} tamanho={30} cor={cor} />
      </View>
      <ThemedText type="small" themeColor={ganha ? 'text' : 'textSecondary'} style={styles.nome}>
        {medalha.nome}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  grade: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.three },
  medalha: { width: '33.33%', alignItems: 'center', paddingHorizontal: Spacing.one },
  argola: { width: 14, height: 14, borderRadius: 7, borderWidth: 2.5, marginBottom: -5 },
  disco: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  nome: { textAlign: 'center', fontSize: 15, lineHeight: 20 },
  proxima: { gap: Spacing.two },
  trilho: { height: 12, borderRadius: 6, overflow: 'hidden' },
  barra: { height: '100%', borderRadius: 6 },
});
