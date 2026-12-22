import type { SQLiteDatabase } from 'expo-sqlite';

// Preferências guardadas como "chave = valor" (valor em JSON).

export async function lerConfig(db: SQLiteDatabase): Promise<Record<string, unknown>> {
  const linhas = await db.getAllAsync<{ chave: string; valor: string }>('SELECT chave, valor FROM config');
  const saida: Record<string, unknown> = {};
  for (const l of linhas) {
    try {
      saida[l.chave] = JSON.parse(l.valor);
    } catch {
      // valor estragado: ignora e usa o padrão
    }
  }
  return saida;
}

export function gravarConfig(db: SQLiteDatabase, chave: string, valor: unknown) {
  if (valor == null) return db.runAsync('DELETE FROM config WHERE chave = ?', chave);
  return db.runAsync(
    'INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor',
    chave,
    JSON.stringify(valor),
  );
}

// Apaga TUDO do aparelho e volta ao começo (Ajustes > Apagar meus dados).
export async function apagarTudo(db: SQLiteDatabase) {
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM passos; DELETE FROM tarefas; DELETE FROM checkins;
      DELETE FROM rotina_feitos; DELETE FROM rotinas WHERE id = 3;
      DELETE FROM rotina_itens; DELETE FROM sessoes; DELETE FROM config;
      UPDATE rotinas SET lembrete = 0, hora = CASE id WHEN 1 THEN '08:00' ELSE '22:00' END;
      INSERT INTO rotina_itens (rotina_id, texto, ordem) VALUES
        (1, 'Beber um copo d''água', 1), (1, 'Escovar os dentes', 2), (1, 'Ver as prioridades do dia', 3),
        (2, 'Anotar o que ficou na cabeça', 1), (2, 'Separar as coisas de amanhã', 2),
        (2, 'Deixar o celular longe da cama', 3);
    `);
  });
}
