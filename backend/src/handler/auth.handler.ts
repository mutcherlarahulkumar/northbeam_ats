import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { findUserById, findUserWithPasswordHashByEmail } from '../domain/auth.domain.js';
import type { AuthUser, LoginBody, LoginResponse, PublicUser } from '../model/auth.model.js';
import { UnauthorizedError } from '../utils/errors.js';
import { signAccessToken } from '../utils/jwt.js';

/** One message for an unknown email and a wrong password, so the response does not reveal which accounts exist. */
const INVALID_CREDENTIALS = 'Invalid email or password';

/** Compared against when the email is unknown, so both failures cost one bcrypt comparison. Same cost as seeded hashes. */
const DUMMY_HASH = bcrypt.hashSync(randomUUID(), 10);

export async function login({ email, password }: LoginBody): Promise<LoginResponse> {
  const user = await findUserWithPasswordHashByEmail(email);
  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordOk) throw new UnauthorizedError(INVALID_CREDENTIALS);

  return {
    token: signAccessToken({ sub: user.id, role: user.role }),
    user: { id: user.id, name: user.name, role: user.role },
  };
}

export async function getCurrentUser(authUser: AuthUser): Promise<PublicUser> {
  const user = await findUserById(authUser.id);
  if (!user) throw new UnauthorizedError();
  return user;
}
