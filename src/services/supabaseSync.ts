import { createClient } from '@supabase/supabase-js';
import { db, type GlicoDatabase } from '../db/database';
import { exportBackupPayload, type GlicoBackupPayload } from './backup';
import { loadByokCredentials } from './credentials';
import { backupExportSchema } from '../types/schemas';

/**
 * Last-Write-Wins merge by ISO-8601 updatedAt timestamp.
 */
export function mergeLastWriteWins<T extends { updatedAt: string }>(
  localItems: T[],
  remoteItems: T[],
  getKey: (item: T) => string
): T[] {
  const map = new Map<string, T>();
  for (const item of localItems) {
    map.set(getKey(item), item);
  }
  for (const remote of remoteItems) {
    const key = getKey(remote);
    const local = map.get(key);
    if (!local || remote.updatedAt > local.updatedAt) {
      map.set(key, remote);
    }
  }
  return Array.from(map.values());
}

export async function syncWithSupabase(
  dbInstance: GlicoDatabase = db
): Promise<{ ok: boolean; message: string }> {
  const creds = loadByokCredentials();
  if (!creds.supabaseUrl || !creds.supabaseAnonKey) {
    return {
      ok: false,
      message: 'Configura SUPABASE_URL y SUPABASE_ANON_KEY en Ajustes BYOK.',
    };
  }

  try {
    const client = createClient(creds.supabaseUrl, creds.supabaseAnonKey, {
      auth: { persistSession: false },
    });

    const localSnapshot = await exportBackupPayload(dbInstance);

    const { data: remoteRow, error: fetchError } = await client
      .from('glico_sync_snapshots')
      .select('payload, updated_at')
      .eq('id', 'default-user')
      .maybeSingle();

    if (fetchError) {
      return {
        ok: false,
        message: `Supabase: ${fetchError.message}. Crea la tabla glico_sync_snapshots en tu proyecto.`,
      };
    }

    let merged: GlicoBackupPayload = localSnapshot;
    if (remoteRow && remoteRow.payload) {
      const parsedRemote = backupExportSchema.safeParse(remoteRow.payload);
      if (parsedRemote.success) {
        const remote = parsedRemote.data;
        const mergedProfile =
          remote.profile &&
          (!localSnapshot.profile || remote.profile.updatedAt > localSnapshot.profile.updatedAt)
            ? remote.profile
            : localSnapshot.profile;

        merged = {
          schemaVersion: 2,
          exportedAt: new Date().toISOString(),
          profile: mergedProfile,
          foods: mergeLastWriteWins(localSnapshot.foods, remote.foods, (x) => x.id),
          meals: mergeLastWriteWins(localSnapshot.meals, remote.meals, (x) => x.id),
          dailyLogs: mergeLastWriteWins(localSnapshot.dailyLogs, remote.dailyLogs, (x) => x.date),
          pantry: mergeLastWriteWins(localSnapshot.pantry, remote.pantry, (x) => x.id),
          bodyMetrics: mergeLastWriteWins(
            localSnapshot.bodyMetrics,
            remote.bodyMetrics,
            (x) => x.id
          ),
        };

        await dbInstance.transaction(
          'rw',
          [
            dbInstance.profile,
            dbInstance.foods,
            dbInstance.meals,
            dbInstance.dailyLogs,
            dbInstance.pantry,
            dbInstance.bodyMetrics,
          ],
          async () => {
            if (merged.profile) await dbInstance.profile.put(merged.profile);
            if (merged.foods.length) await dbInstance.foods.bulkPut(merged.foods);
            if (merged.meals.length) await dbInstance.meals.bulkPut(merged.meals);
            if (merged.dailyLogs.length) await dbInstance.dailyLogs.bulkPut(merged.dailyLogs);
            if (merged.pantry.length) await dbInstance.pantry.bulkPut(merged.pantry);
            if (merged.bodyMetrics.length) await dbInstance.bodyMetrics.bulkPut(merged.bodyMetrics);
          }
        );
      }
    }

    const { error: upsertError } = await client.from('glico_sync_snapshots').upsert({
      id: 'default-user',
      payload: merged,
      updated_at: merged.exportedAt,
    });

    if (upsertError) {
      return {
        ok: false,
        message: `Error guardando en Supabase: ${upsertError.message}`,
      };
    }

    return {
      ok: true,
      message: 'Sincronización Last-Write-Wins completada con tu proyecto Supabase.',
    };
  } catch {
    return {
      ok: false,
      message: 'No se pudo conectar con Supabase. Verifica URL, clave y conexión.',
    };
  }
}
