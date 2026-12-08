'use server';

import { eq, inArray, sql } from 'drizzle-orm';
import { updateTag } from 'next/cache';
import { db } from '@/db';
import { shows } from '@/db/schema';
import { assertAdmin } from '@/lib/admin/guard';
import { type ShowInput, writeShow } from '@/lib/admin/showWrite';
import type { ActionResult } from '@/lib/admin/validate';

export type { ShowInput } from '@/lib/admin/showWrite';

export async function saveShow(existingId: string | null, input: ShowInput) {
  await assertAdmin();
  const result = await writeShow(existingId, input);
  if (!result.error) updateTag('catalog');
  return result;
}

/** 목록에서 고른 공연을 한꺼번에 공개/비공개로 바꾼다. 공개 시각은 saveShow 와 같은 규칙으로 둔다. */
export async function setShowsPublished(ids: string[], publish: boolean): Promise<ActionResult & { count?: number }> {
  await assertAdmin();
  if (ids.length === 0) return { count: 0 };
  const rows = await db
    .update(shows)
    .set({ isPublished: publish, publishedAt: publish ? sql`coalesce(${shows.publishedAt}, now())` : null })
    .where(inArray(shows.id, ids))
    .returning({ id: shows.id });
  updateTag('catalog');
  return { count: rows.length };
}

export async function deleteShow(id: string): Promise<ActionResult> {
  await assertAdmin();
  await db.delete(shows).where(eq(shows.id, id));
  updateTag('catalog');
  return { id };
}
