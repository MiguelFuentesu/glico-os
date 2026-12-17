import { describe, expect, it } from 'vitest';
import { mergeLastWriteWins } from './supabaseSync';

describe('supabaseSync Last-Write-Wins merge', () => {
  it('retains the record with newest updatedAt timestamp per key', () => {
    const local = [
      { id: '1', name: 'Old Local', updatedAt: '2026-12-17T10:00:00.000Z' },
      { id: '2', name: 'New Local', updatedAt: '2026-12-17T12:00:00.000Z' },
    ];
    const remote = [
      { id: '1', name: 'New Remote', updatedAt: '2026-12-17T11:00:00.000Z' },
      { id: '2', name: 'Old Remote', updatedAt: '2026-12-17T09:00:00.000Z' },
      { id: '3', name: 'Only Remote', updatedAt: '2026-12-17T08:00:00.000Z' },
    ];

    const merged = mergeLastWriteWins(local, remote, (item) => item.id);
    expect(merged).toHaveLength(3);
    expect(merged.find((m) => m.id === '1')?.name).toBe('New Remote');
    expect(merged.find((m) => m.id === '2')?.name).toBe('New Local');
    expect(merged.find((m) => m.id === '3')?.name).toBe('Only Remote');
  });
});
