import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

/**
 * Valid 12-round bcrypt hash used when an email is not found so login always
 * performs a full bcrypt comparison and prevents user-enumeration via timing.
 */
const DUMMY_PASSWORD_HASH =
  "$2b$12$oT8XgTiba5NpYdwgvc49U.kJcPsallInz9/T9rrM3JEnMk.B/5Otq";

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}

export async function verifyPasswordSafe(
  plainPassword: string,
  passwordHash?: string | null
): Promise<boolean> {
  const isMatch = await bcrypt.compare(
    plainPassword,
    passwordHash || DUMMY_PASSWORD_HASH
  );
  return Boolean(passwordHash) && isMatch;
}
