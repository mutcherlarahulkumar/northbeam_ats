import { withUserContext } from '../db/db.js';
import type { StaffMember, StaffQuery } from '../model/staff.model.js';

const STAFF_COLUMNS = 'u.user_id AS "userId", u.name, u.role, u.department';

/** Staff the signed-in user may look up: gold.visible_staff_ids() (migration 0006) decides. */
export async function listStaff(userId: string, { role }: StaffQuery): Promise<StaffMember[]> {
  return withUserContext(userId, async (client) => {
    const { rows } = await client.query<StaffMember>(
      `SELECT ${STAFF_COLUMNS}
       FROM gold.dim_user u
       WHERE u.user_id IN (SELECT gold.visible_staff_ids())
         AND ($1::text IS NULL OR u.role = $1)
       ORDER BY u.name, u.user_id`,
      [role ?? null],
    );
    return rows;
  });
}

/** One staff member, or null when they do not exist or are not visible to the signed-in user. */
export async function findStaffMember(userId: string, staffId: string): Promise<StaffMember | null> {
  return withUserContext(userId, async (client) => {
    const { rows } = await client.query<StaffMember>(
      `SELECT ${STAFF_COLUMNS}
       FROM gold.dim_user u
       WHERE u.user_id = $1 AND u.user_id IN (SELECT gold.visible_staff_ids())`,
      [staffId],
    );
    return rows[0] ?? null;
  });
}
