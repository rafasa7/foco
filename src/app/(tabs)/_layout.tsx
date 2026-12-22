import { TabList, Tabs, TabSlot, TabTrigger, type TabListProps, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CapturaRapida } from '@/components/captura-rapida';
import { ThemedText } from '@/components/themed-text';
import { Icone } from '@/components/ui';
import { MaxContentWidth, Raio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// As três abas. A captura rápida fica presa acima delas, sempre no mesmo
// lugar e ao alcance do polegar, sem nunca cobrir o conteúdo da tela.
export default function AbasLayout() {
  const theme = useTheme();
  return (
    <Tabs style={[styles.tela, { backgroundColor: theme.background }]}>
      <TabSlot style={styles.tela} />
      {/* A TabList precisa ser filha direta de Tabs; por isso o "asChild". */}
      <TabList asChild>
        <Base>
          <TabTrigger name="index" href="/" asChild>
            <Aba rotulo="Agora" icone="paw" />
          </TabTrigger>
          <TabTrigger name="tarefas" href="/tarefas" asChild>
            <Aba rotulo="Tarefas" icone="format-list-checks" />
          </TabTrigger>
          <TabTrigger name="eu" href="/eu" asChild>
            <Aba rotulo="Eu" icone="account-heart-outline" />
          </TabTrigger>
        </Base>
      </TabList>
    </Tabs>
  );
}

function Base({ children }: TabListProps) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.base, { backgroundColor: theme.card, paddingBottom: bottom + Spacing.two }]}>
      <CapturaRapida />
      <View accessibilityRole="tablist" style={styles.abas}>
        {children}
      </View>
    </View>
  );
}

function Aba({
  rotulo,
  icone,
  isFocused,
  ...props
}: Omit<TabTriggerSlotProps, 'ref'> & {
  rotulo: string;
  icone: string;
  ref?: ComponentProps<typeof Pressable>['ref'];
}) {
  const theme = useTheme();
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      style={styles.aba}>
      <View style={[styles.icone, isFocused && { backgroundColor: theme.suave }]}>
        <Icone nome={icone} cor={isFocused ? theme.accent : theme.textSecondary} />
      </View>
      <ThemedText
        type={isFocused ? 'forte' : 'default'}
        themeColor={isFocused ? 'accent' : 'textSecondary'}
        style={styles.rotulo}>
        {rotulo}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  base: {
    paddingTop: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderTopLeftRadius: Raio.cartao,
    borderTopRightRadius: Raio.cartao,
    gap: Spacing.two,
    alignItems: 'center',
  },
  abas: { width: '100%', maxWidth: MaxContentWidth, flexDirection: 'row' },
  aba: { flex: 1, alignItems: 'center', minHeight: 56, justifyContent: 'center' },
  icone: {
    width: 64,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rotulo: { fontSize: 14, lineHeight: 20 },
});
