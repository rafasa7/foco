import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Mascote } from '@/components/mascote';
import { ThemedText } from '@/components/themed-text';
import { Botao, Icone, Medalhinha } from '@/components/ui';
import { MaxContentWidth, Raio, Spacing } from '@/constants/theme';
import type { Tarefa } from '@/db/database';
import { useTheme } from '@/hooks/use-theme';
import { formatarQuando, hojeTexto, nomeDoDia } from '@/lib/datas';
import { usePerfil } from '@/store/perfil';
import { disponivelAgora, useTarefas } from '@/store/tarefas';

const VISIVEIS = 5; // mais que isso de uma vez já pesa

// Aba "Tarefas": o que é para agora em cima, o resto guardado e fechado.
export default function TarefasScreen() {
  const { top } = useSafeAreaInsets();
  const tarefas = useTarefas((s) => s.tarefas);
  const ilustrado = usePerfil((s) => s.ilustrado);
  const [todas, setTodas] = useState(false);

  const agora = tarefas
    .filter((t) => disponivelAgora(t))
    .sort((a, b) => b.prioridade - a.prioridade || Number(b.dia != null) - Number(a.dia != null));
  const depois = tarefas
    .filter((t) => !t.feita && !disponivelAgora(t))
    .sort((a, b) => (a.dia ?? '').localeCompare(b.dia ?? ''));
  const feitas = tarefas
    .filter((t) => t.feita)
    .sort((a, b) => (b.feita_em ?? '').localeCompare(a.feita_em ?? ''))
    .slice(0, 30);

  return (
    <ScrollView contentContainerStyle={[styles.conteudo, { paddingTop: top + Spacing.four }]}>
      <View style={styles.topo}>
        <View style={styles.flex}>
          <ThemedText type="titulo">Tarefas</ThemedText>
          {agora.length > 0 && (
            <ThemedText themeColor="textSecondary">Uma de cada vez.</ThemedText>
          )}
        </View>
        {/* O Foco se debruça na beirada da lista. */}
        {agora.length > 0 && (
          <Mascote pose="lembrete" altura={ilustrado ? 128 : 96} sombra={false} style={styles.foco} />
        )}
      </View>

      {agora.length === 0 && (
        <View style={styles.vazio}>
          <Mascote pose="lembrete" altura={190} sombra={false} />
          <ThemedText type="secao" style={styles.centro}>
            {depois.length ? 'Nada para hoje' : 'Sua cabeça está livre'}
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.centro}>
            Lembrou de algo? Escreva aqui embaixo, e o Foco guarda para você.
          </ThemedText>
        </View>
      )}

      {agora.length > 0 && (
        <View style={styles.lista}>
          {(todas ? agora : agora.slice(0, VISIVEIS)).map((t) => (
            <Item key={t.id} tarefa={t} />
          ))}
          {agora.length > VISIVEIS && (
            <Botao
              tipo="texto"
              rotulo={todas ? 'Mostrar menos' : `Mostrar mais ${agora.length - VISIVEIS}`}
              onPress={() => setTodas(!todas)}
            />
          )}
        </View>
      )}

      <Grupo titulo="Depois" tarefas={depois} />
      <Grupo titulo="Feitas" tarefas={feitas} />
    </ScrollView>
  );
}

function Grupo({ titulo, tarefas }: { titulo: string; tarefas: Tarefa[] }) {
  const [aberto, setAberto] = useState(false);
  if (tarefas.length === 0) return null;
  return (
    <View style={styles.lista}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: aberto }}
        onPress={() => setAberto(!aberto)}
        style={styles.grupo}>
        <ThemedText type="secao" style={styles.flex}>
          {titulo} ({tarefas.length})
        </ThemedText>
        <Icone nome={aberto ? 'chevron-up' : 'chevron-down'} />
      </Pressable>
      {aberto && tarefas.map((t) => <Item key={t.id} tarefa={t} />)}
    </View>
  );
}

function Item({ tarefa: t }: { tarefa: Tarefa }) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const passos = useTarefas((s) => s.passos);
  const { concluir, reabrir } = useTarefas();
  const dela = passos.filter((p) => p.tarefa_id === t.id);

  const detalhes: string[] = [];
  if (!t.feita) {
    const adiada = t.adiada_ate ? new Date(t.adiada_ate) : null;
    if (adiada && adiada > new Date()) detalhes.push(`Volta ${formatarQuando(adiada)}`);
    // Dia que já passou aparece como "Hoje": nada de "atrasada".
    else if (t.dia) detalhes.push(nomeDoDia(t.dia < hojeTexto() ? hojeTexto() : t.dia));
    if (dela.length) detalhes.push(`${dela.filter((p) => p.feito).length} de ${dela.length} passos`);
    if (t.esforco === 1) detalhes.push('Leve');
    if (t.esforco === 3) detalhes.push('Pesada');
  }

  return (
    <View style={[styles.item, { backgroundColor: t.feita ? 'transparent' : theme.card }]}>
      <Medalhinha
        feita={!!t.feita}
        rotulo={t.feita ? `Reabrir ${t.titulo}` : `Concluir ${t.titulo}`}
        onPress={() => (t.feita ? reabrir(db, t) : concluir(db, t))}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/tarefa/[id]', params: { id: t.id } })}
        style={({ pressed }) => [styles.textos, pressed && styles.apertado]}>
        <View style={styles.flex}>
          <ThemedText
            type={t.feita ? 'default' : 'forte'}
            themeColor={t.feita ? 'textSecondary' : 'text'}
            style={t.feita ? styles.riscado : undefined}>
            {t.titulo}
          </ThemedText>
          {detalhes.length > 0 && (
            <ThemedText type="small" themeColor="textSecondary">
              {detalhes.join(' · ')}
            </ThemedText>
          )}
        </View>
        {!t.feita && t.lembrete_em && new Date(t.lembrete_em) > new Date() && (
          <Icone nome="bell-outline" tamanho={20} cor={theme.textSecondary} />
        )}
        {!t.feita && t.prioridade === 1 && <Icone nome="star" cor={theme.warm} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  conteudo: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.four,
    gap: Spacing.three,
  },
  lista: { gap: Spacing.two },
  topo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  foco: { marginBottom: -Spacing.three - 6, zIndex: 1 },
  grupo: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 68,
    paddingLeft: Spacing.two,
    borderRadius: Raio.campo,
  },
  textos: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 68,
    paddingVertical: 12,
    paddingLeft: Spacing.one,
    paddingRight: Spacing.three,
  },
  flex: { flex: 1 },
  apertado: { opacity: 0.7 },
  riscado: { textDecorationLine: 'line-through' },
  vazio: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.four },
  centro: { textAlign: 'center' },
});
