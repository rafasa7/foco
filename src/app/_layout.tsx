import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { DATABASE_NAME, migrar } from '@/db/database';
import { useTarefas } from '@/store/tarefas';

SplashScreen.preventAutoHideAsync();

// Lê as tarefas do banco uma vez, quando o app abre, e coloca no store.
function CarregarDados() {
  const db = useSQLiteContext();
  const carregar = useTarefas((s) => s.carregar);

  useEffect(() => {
    carregar(db);
  }, [db, carregar]);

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
