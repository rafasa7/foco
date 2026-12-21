import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState, useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { DATABASE_NAME, migrar } from '@/db/database';
import { useCheckins } from '@/store/checkins';
import { useRotinas } from '@/store/rotinas';
import { useTarefas } from '@/store/tarefas';

SplashScreen.preventAutoHideAsync();

// Lê tarefas e rotinas do banco quando o app abre e coloca nos stores.
// Aula 08: também recarrega quando o app volta para a tela, para a
// rotina "zerar" se o dia virou com o app aberto em segundo plano.
function CarregarDados() {
  const db = useSQLiteContext();
  const carregarTarefas = useTarefas((s) => s.carregar);
  const carregarRotinas = useRotinas((s) => s.carregar);
  const carregarCheckins = useCheckins((s) => s.carregar);

  useEffect(() => {
    carregarTarefas(db);
    carregarRotinas(db);
    carregarCheckins(db);
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        carregarRotinas(db);
        carregarCheckins(db);
      }
    });
    return () => sub.remove();
  }, [db, carregarTarefas, carregarRotinas, carregarCheckins]);

  return null;
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    // SQLiteProvider abre o banco uma vez e deixa ele disponível para todas as telas.
    // onInit roda as migrações (cria as tabelas na primeira vez).
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrar}>
      <CarregarDados />
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <AppTabs />
      </ThemeProvider>
    </SQLiteProvider>
  );
}
