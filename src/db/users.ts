import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

const DEFAULT_ADMIN_EMAILS = new Set(['harismunamdar015@gmail.com']);

export async function getOrCreateUser(uid: string, email: string, name?: string) {
  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    const normalizedEmail = email.trim().toLowerCase();
    const isBootstrapAdmin = DEFAULT_ADMIN_EMAILS.has(normalizedEmail);

    if (existing.length > 0) {
      const current = existing[0];
      const nextRole = isBootstrapAdmin ? 'admin' : current.role;
      const result = await db
        .update(users)
        .set({
          email: normalizedEmail,
          role: nextRole,
          ...(name && !current.name ? { name } : {}),
        })
        .where(eq(users.uid, uid))
        .returning();
      return result[0];
    }

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users);

    const assignedRole = isBootstrapAdmin || count === 0 ? 'admin' : 'customer';

    const result = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        name: name?.trim() || normalizedEmail.split('@')[0] || 'Pelanggan RestoKu',
        role: assignedRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Gagal menyinkronkan data pengguna.', { cause: error });
  }
}

export async function updateUserProfile(
  uid: string,
  data: { name: string; phone: string; address: string }
) {
  try {
    const result = await db
      .update(users)
      .set({
        name: data.name.trim(),
        phone: data.phone.trim(),
        address: data.address.trim(),
      })
      .where(eq(users.uid, uid))
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database query failed in updateUserProfile:', error);
    throw new Error('Gagal memperbarui profil pengguna.', { cause: error });
  }
}
