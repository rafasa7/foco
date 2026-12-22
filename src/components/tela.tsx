import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BotaoIcone } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function voltar() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

// Moldura das telas internas: voltar sempre no mesmo canto, conteúdo que
// rola e, se houver, uma ação principal fixa embaixo.
export function Tela({
  children,
  direita,
  rodape,
}: {
  children: ReactNode;
  direita?: ReactNode;
  rodape?: ReactNode;
}) {
  const theme = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.flex, { backgroundColor: theme.background }]}>
      <View style={[styles.topo, { paddingTop: top + Spacing.two }]}>
        <BotaoIcone icone="arrow-left" rotulo="Voltar" onPress={voltar} />
        <View style={styles.direita}>{direita}</View>
      </View>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.conteudo, { paddingBottom: rodape ? Spacing.four : bottom + Spacing.five }]}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {rodape && (
        <View style={[styles.rodape, { backgroundColor: theme.card, paddingBottom: bottom + Spacing.three }]}>
          {rodape}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
  },
  direita: { flexDirection: 'row', gap: Spacing.two },
  conteudo: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.three,
  },
  rodape: {
    paddingTop: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: Spacing.two,
  },
});
