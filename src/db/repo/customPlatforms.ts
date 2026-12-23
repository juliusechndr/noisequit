import { db } from '@/db/db';
import type { CustomPlatform } from '@/types';

export async function listCustomPlatforms(): Promise<CustomPlatform[]> {
  return db.customPlatforms.orderBy('name').toArray();
}

export async function findCustomPlatform(name: string): Promise<CustomPlatform | undefined> {
  return db.customPlatforms.where('name').equals(name).first();
}

/** Insert or update a custom platform record (keyed by canonical name). */
export async function upsertCustomPlatform(
  input: Omit<CustomPlatform, 'id' | 'createdAt'>
): Promise<void> {
  const existing = await findCustomPlatform(input.name);
  if (existing?.id != null) {
    await db.customPlatforms.update(existing.id, {
      slug: input.slug,
      color: input.color,
      sourceInput: input.sourceInput ?? existing.sourceInput,
    });
    return;
  }
  await db.customPlatforms.add({ ...input, createdAt: new Date().toISOString() });
}
