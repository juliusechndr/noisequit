import { db } from '@/db/db';
import type { JournalEntry } from '@/types';

export async function getJournalEntry(date: string): Promise<JournalEntry | undefined> {
  return db.journals.where('date').equals(date).first();
}

export async function upsertJournal(entry: Omit<JournalEntry, 'id'>): Promise<void> {
  const existing = await db.journals.where('date').equals(entry.date).first();
  if (existing?.id != null) {
    await db.journals.update(existing.id, { ...entry });
    return;
  }
  await db.journals.add(entry);
}

export async function deleteJournal(id: number): Promise<void> {
  await db.journals.delete(id);
}

/** Newest-first journal entries. */
export async function listJournalEntries(limit = 60): Promise<JournalEntry[]> {
  return db.journals.orderBy('date').reverse().limit(limit).toArray();
}

export async function listAllJournalEntries(): Promise<JournalEntry[]> {
  return db.journals.toArray();
}
