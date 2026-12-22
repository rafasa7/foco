import { AtkinsonHyperlegibleNext_400Regular } from '@expo-google-fonts/atkinson-hyperlegible-next/400Regular';
import { AtkinsonHyperlegibleNext_600SemiBold } from '@expo-google-fonts/atkinson-hyperlegible-next/600SemiBold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { Aviso } from '@/components/aviso';
import { Festa } from '@/components/festa';
import { DATABASE_NAME, limparApagados, migrar } from '@/db/database';
import { useMovimento } from '@/hooks/use-movimento';
import { useEscuro, useTheme } from '@/hooks/use-theme';
import { daquiA, diaDaRotina } from '@/lib/datas';
import { ouvirRespostas } from '@/lib/notificacoes';
import { useCheckins } from '@/store/checkins';
import { usePerfil } from '@/store/perfil';
import { useRotinas } from '@/store/rotinas';
import { useTarefas } from '@/store/tarefas';
import { useTimer } from '@/store/timer';

SplashScreen.preventAutoHideAsync();

export default function Raiz() {
  const [fontes, erroFontes] = useFonts({
    AtkinsonHyperlegibleNext_400Regular,
    AtkinsonHyperlegibleNext_600SemiBold,
    BricolageGrotesque_700Bold,
  });
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrar}>
      <App fontesProntas={fontes || erroFontes != null} />
    </SQLiteProvider>
  );
}

function App({ fontesProntas }: { fontesProntas: boolean }) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const escuro = useEscuro();
  const movimento = useMovimento();
  const cadastrado = usePerfil((s) => s.cadastrado);
  const [carregado, setCarregado] = useState(false);
  const pronto = carregado && fontesProntas;

  // Lê tudo do banco antes de mostrar a primeira tela (a abertura fica na
  // frente), para o app nunca piscar o cadastro para quem já se cadastrou.
  useEffect(() => {
    async function abrir() {
      try {
        await limparApagados(db);
        const config = await usePerfil.getState().carregar(db);
        await Promise.all([
          useTarefas.getState().carregar(db),
          useRotinas.getState().carregar(db),
          useCheckins.getState().carregar(db),
          useTimer.getState().restaurar(db, config.timer),
        ]);
      } catch (erro) {
        console.warn('Erro ao carregar os dados', erro);
      } finally {
        setCarregado(true);
      }
    }
    abrir();
  }, [db]);

  // O dia virou? Rotinas e check-in recomeçam, com o app aberto ou voltando.
  useEffect(() => {
    const conferir = () => {
      if (useRotinas.getState().dia === diaDaRotina()) return;
      usePerfil.getState().carregar(db);
      useRotinas.getState().carregar(db);
      useCheckins.getState().carregar(db);
      useTarefas.getState().carregar(db);
    };
    const id = setInterval(conferir, 60_000);
    const sub = AppState.addEventListener('change', (e) => e === 'active' && conferir());
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [db]);

  useEffect(() => {
    if (pronto) SplashScreen.hideAsync();
  }, [pronto]);

  // Toque numa notificação: abre a tela certa, conclui ou adia.
  useEffect(() => {
    if (!pronto || !cadastrado) return;
    return ouvirRespostas(({ acao, dados }) => {
      const { tarefas, concluir, lembrar } = useTarefas.getState();
      const tarefa = tarefas.find((t) => t.id === dados.tarefaId);
      if (tarefa && acao === 'feito') concluir(db, tarefa);
      else if (tarefa && acao === 'adiar') lembrar(db, tarefa, daquiA(10));
      else if (tarefa) router.push({ pathname: '/tarefa/[id]', params: { id: tarefa.id } });
      else if (dados.rotinaId) router.push({ pathname: '/rotina/[id]', params: { id: dados.rotinaId } });
      else if (dados.timer) router.navigate('/timer');
    });
  }, [pronto, cadastrado, db]);

  if (!pronto) return null;

  const base = escuro ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider
      value={{ ...base, colors: { ...base.colors, background: theme.background, primary: theme.accent } }}>
      <StatusBar style={escuro ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, animation: movimento ? 'default' : 'none' }}>
        <Stack.Protected guard={!cadastrado}>
          <Stack.Screen name="boas-vindas" />
        </Stack.Protected>
        <Stack.Protected guard={cadastrado}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="tarefa/[id]" />
          <Stack.Screen name="rotina/[id]" />
          <Stack.Screen name="timer" />
          <Stack.Screen name="respirar" />
          <Stack.Screen name="combinado" />
          <Stack.Screen name="ajustes" />
          <Stack.Screen name="ajuda" />
        </Stack.Protected>
      </Stack>
      <Aviso />
      <Festa />
    </ThemeProvider>
  );
}
