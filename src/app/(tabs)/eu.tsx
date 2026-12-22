import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Checkin } from '@/components/checkin';
import { Conquistas } from '@/components/conquistas';
import { GraficoSemana } from '@/components/grafico-semana';
import { Palco } from '@/components/palco';
import { ThemedText } from '@/components/themed-text';
import { Botao, BotaoIcone, Cartao, Icone, Pegada } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { calcularNumeros, type Numeros } from '@/db/conquistas';
import { useTheme } from '@/hooks/use-theme';
import { useCheckins } from '@/store/checkins';
import { comNome, usePerfil } from '@/store/perfil';
import { useRotinas } from '@/store/rotinas';
import { useTarefas } from '@/store/tarefas';
import { useTimer } from '@/store/timer';

// Aba "Eu": como estou, minhas rotinas e o que já fiz.
export default function EuScreen() {
  const db = useSQLiteContext();
  const { nome, ilustrado } = usePerfil();
  const [numeros, setNumeros] = useState<Numeros | null>(null);

  // Recalcula sempre que algo muda.
  const tarefas = useTarefas((s) => s.tarefas);
  const passos = useTarefas((s) => s.passos);
  const itens = useRotinas((s) => s.itens);
  const semana = useCheckins((s) => s.semana);
  const timer = useTimer((s) => s.timer);
  useEffect(() => {
    calcularNumeros(db).then(setNumeros).catch((e) => console.warn('Erro nas conquistas', e));
  }, [db, tarefas, passos, itens, semana, timer]);

  const feitas = numeros?.semana ?? 0;
  const fala = feitas
    ? `${feitas} ${feitas === 1 ? 'tarefa concluída' : 'tarefas concluídas'} na semana. ${comNome('Boa', nome)}!`
    : `${comNome('Oi', nome)}! Este canto é seu.`;

  return (
    <ScrollView contentContainerStyle={styles.rolagem}>
      <Palco
        pose={feitas ? 'sequencia' : 'mascote'}
        fala={fala}
        altura={ilustrado ? 252 : 192}
        alturaFoco={ilustrado ? 150 : 108}
        chao={48}
        topo={
          <>
            <View />
            <BotaoIcone icone="cog-outline" rotulo="Ajustes" onPress={() => router.push('/ajustes')} />
          </>
        }
      />
      <View style={styles.conteudo}>
        <Checkin />
        <Rotinas />
        <Combinado />
        <Cartao>
          <ThemedText type="secao">Um minuto para respirar</ThemedText>
          <ThemedText themeColor="textSecondary">
            Quando a cabeça estiver cheia, o Foco respira com você.
          </ThemedText>
          <Botao tipo="suave" icone="weather-windy" rotulo="Respirar" onPress={() => router.push('/respirar')} />
        </Cartao>
        {numeros && <Conquistas numeros={numeros} />}
        <GraficoSemana />
      </View>
    </ScrollView>
  );
}

function Rotinas() {
  const theme = useTheme();
  const { rotinas, itens } = useRotinas();
  return (
    <Cartao style={styles.lista}>
      <ThemedText type="secao">Rotinas</ThemedText>
      {rotinas.map((r) => {
        const dela = itens.filter((i) => i.rotina_id === r.id);
        const feitos = dela.filter((i) => i.feito_hoje).length;
        const completa = dela.length > 0 && feitos === dela.length;
        return (
          <Pressable
            key={r.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/rotina/[id]', params: { id: r.id } })}
            style={({ pressed }) => [styles.rotina, pressed && styles.apertado]}>
            <Icone nome={r.icone} tamanho={28} cor={theme.accent} />
            <View style={styles.flex}>
              <ThemedText type="forte">{r.nome}</ThemedText>
              <ThemedText type="small" themeColor={completa ? 'warm' : 'textSecondary'}>
                {r.hora} · {completa ? 'completa hoje' : `${feitos} de ${dela.length} feitos`}
              </ThemedText>
            </View>
            {r.lembrete === 1 && <Icone nome="bell-outline" tamanho={20} cor={theme.textSecondary} />}
            <Icone nome="chevron-right" cor={theme.textSecondary} />
          </Pressable>
        );
      })}
    </Cartao>
  );
}

function Combinado() {
  const theme = useTheme();
  const { combinado, diasCombinado, publico } = usePerfil();
  const crianca = publico === 'crianca';

  if (!combinado) {
    return (
      <Cartao>
        <ThemedText type="secao">{crianca ? 'Nosso combinado' : 'Meu combinado'}</ThemedText>
        <ThemedText themeColor="textSecondary">
          {crianca
            ? 'Escolham juntos algo gostoso para fazer depois de alguns dias de rotina.'
            : 'Escolha um presente para você depois de alguns dias de rotina.'}
        </ThemedText>
        <Botao tipo="suave" rotulo="Combinar" icone="gift-outline" onPress={() => router.push('/combinado')} />
      </Cartao>
    );
  }

  const cumprido = diasCombinado >= combinado.meta;
  return (
    <Cartao style={{ backgroundColor: theme.warmSuave }}>
      <ThemedText type="secao">{cumprido ? 'Combinado cumprido!' : combinado.premio}</ThemedText>
      <View
        style={styles.patas}
        accessible
        accessibilityLabel={`${Math.min(diasCombinado, combinado.meta)} de ${combinado.meta} dias`}>
        {Array.from({ length: combinado.meta }, (_, i) => (
          <Pegada key={i} feita={i < diasCombinado} tamanho={28} cor={theme.warm} />
        ))}
      </View>
      <ThemedText>
        {cumprido
          ? `Chegou a hora: ${combinado.premio}.`
          : `${diasCombinado} de ${combinado.meta} dias de rotina`}
      </ThemedText>
      <NovoCombinado cumprido={cumprido} />
    </Cartao>
  );
}

function NovoCombinado({ cumprido }: { cumprido: boolean }) {
  const db = useSQLiteContext();
  const salvar = usePerfil((s) => s.salvar);
  return cumprido ? (
    <Botao
      rotulo="Já aproveitei, novo combinado"
      onPress={async () => {
        await salvar(db, { combinado: null });
        router.push('/combinado');
      }}
    />
  ) : (
    <Botao tipo="texto" rotulo="Mudar" onPress={() => router.push('/combinado')} />
  );
}

const styles = StyleSheet.create({
  rolagem: { paddingBottom: Spacing.four },
  conteudo: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    marginTop: -24,
    gap: Spacing.three,
  },
  lista: { gap: Spacing.one },
  rotina: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 64 },
  apertado: { opacity: 0.7 },
  flex: { flex: 1 },
  patas: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
