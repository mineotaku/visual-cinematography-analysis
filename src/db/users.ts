import { desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { analyses, users } from './schema.ts';

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  name?: string;
  photoUrl?: string | null;
}) {
  const safeName =
    params.name?.trim() ||
    params.email.split('@')[0] ||
    'Filmmaker';

  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, params.uid))
      .limit(1);

    if (existing.length > 0) {
      const current = existing[0];
      if (
        current.email !== params.email ||
        (params.photoUrl && current.photoUrl !== params.photoUrl)
      ) {
        const updated = await db
          .update(users)
          .set({
            email: params.email,
            photoUrl: params.photoUrl ?? current.photoUrl,
          })
          .where(eq(users.id, current.id))
          .returning();
        return updated[0];
      }
      return current;
    }

    const inserted = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: params.email,
        name: safeName,
        photoUrl: params.photoUrl ?? null,
        role: 'Film Student',
        bio: '',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: params.email,
          photoUrl: params.photoUrl ?? null,
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Failed to sync user profile in database:', error);
    throw new Error('Unable to access user profile right now.', { cause: error });
  }
}

export async function updateUserProfile(
  userId: number,
  updates: { name: string; role: string; bio: string }
) {
  try {
    const updated = await db
      .update(users)
      .set({
        name: updates.name,
        role: updates.role,
        bio: updates.bio,
      })
      .where(eq(users.id, userId))
      .returning();

    return updated[0] ?? null;
  } catch (error) {
    console.error('Failed to update user profile:', error);
    throw new Error('Unable to update user profile right now.', { cause: error });
  }
}

export async function getUserStats(userId: number) {
  try {
    const rows = await db
      .select({
        cameraShot: analyses.cameraShot,
        lightingStyle: analyses.lightingStyle,
        colourStyle: analyses.colourStyle,
        processingTimeMs: analyses.processingTimeMs,
      })
      .from(analyses)
      .where(eq(analyses.userId, userId))
      .orderBy(desc(analyses.createdAt));

    if (rows.length === 0) {
      return {
        totalAnalyses: 0,
        favoriteShot: null,
        favoriteLighting: null,
        favoriteColourStyle: null,
        avgProcessingMs: null,
      };
    }

    const countMode = (values: string[]) => {
      const freq = new Map<string, number>();
      for (const v of values) {
        freq.set(v, (freq.get(v) ?? 0) + 1);
      }
      let top = values[0];
      let max = 0;
      for (const [k, c] of freq.entries()) {
        if (c > max) {
          max = c;
          top = k;
        }
      }
      return top;
    };

    const avgProcessingMs = Math.round(
      rows.reduce((sum, r) => sum + r.processingTimeMs, 0) / rows.length
    );

    return {
      totalAnalyses: rows.length,
      favoriteShot: countMode(rows.map((r) => r.cameraShot)),
      favoriteLighting: countMode(rows.map((r) => r.lightingStyle)),
      favoriteColourStyle: countMode(rows.map((r) => r.colourStyle)),
      avgProcessingMs,
    };
  } catch (error) {
    console.error('Failed to compute user stats:', error);
    throw new Error('Unable to load user statistics right now.', { cause: error });
  }
}
