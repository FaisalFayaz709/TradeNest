import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { hash } from 'bcrypt';
import { Client } from 'pg';
import { parseApiEnvironment } from '@tradenest/config';
import { RegisterSchema } from '@tradenest/contracts/auth';

// Offline, first-admin bootstrap for the local development database only.
// The password is read from stdin, never from arguments or a committed file.
class ProvisioningRefusal extends Error {}

async function provision(): Promise<void> {
  const environment = parseApiEnvironment(process.env);
  const target = new URL(environment.DATABASE_URL);
  if (
    environment.NODE_ENV !== 'development' ||
    !['postgres:', 'postgresql:'].includes(target.protocol) ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname) ||
    target.port !== '5432' ||
    target.pathname !== '/tradenest' ||
    target.hash ||
    [...target.searchParams].some(([key, value]) => key !== 'schema' || value !== 'public')
  ) {
    throw new ProvisioningRefusal('Refusing to provision outside the local development database tradenest on port 5432.');
  }
  if (process.argv.length !== 4 || process.stdin.isTTY) {
    throw new ProvisioningRefusal('Supply an email and name as arguments, and pipe the password through stdin.');
  }

  const input = RegisterSchema.pick({ email: true, name: true, password: true }).safeParse({
    email: process.argv[2],
    name: process.argv[3],
    password: readFileSync(0, 'utf8'),
  });
  if (!input.success || input.data.password.length < 12) {
    throw new ProvisioningRefusal('Use a valid email, a nonempty name, and a password of at least 12 characters and at most 72 UTF-8 bytes.');
  }
  const { email, name, password } = input.data;
  const passwordHash = await hash(password, environment.BCRYPT_ROUNDS);
  const db = new Client({
    connectionString: environment.DATABASE_URL,
    connectionTimeoutMillis: environment.DATABASE_CONNECTION_TIMEOUT_MS,
  });
  await db.connect();
  try {
    const database = await db.query<{ database: string }>('SELECT current_database() AS database');
    if (database.rows[0]?.database !== 'tradenest') {
      throw new ProvisioningRefusal('Connected database is not tradenest.');
    }
    await db.query('BEGIN');
    try {
      // Serialize the bootstrap with other user writes; concurrent runs cannot
      // both observe an empty admin set and create multiple initial admins.
      await db.query("SET LOCAL lock_timeout = '5s'");
      await db.query('LOCK TABLE public.users IN SHARE ROW EXCLUSIVE MODE');
      const existing = await db.query(
        "SELECT 1 FROM public.users WHERE role = 'ADMIN' OR lower(email) = $1 LIMIT 1",
        [email],
      );
      if (existing.rows.length !== 0) {
        throw new ProvisioningRefusal('An administrator or this email already exists. No account was changed.');
      }
      await db.query(
        `INSERT INTO public.users (id, email, password_hash, name, role, status)
         VALUES ($1::uuid, $2, $3, $4, 'ADMIN', 'ACTIVE')`,
        [randomUUID(), email, passwordHash, name],
      );
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
    console.log(`TradeNest administrator created: ${email}. Sign in using your chosen password.`);
  } finally {
    await db.end();
  }
}

try {
  await provision();
} catch (error) {
  // Do not print raw driver errors, connection URLs, input or password hashes.
  console.error(error instanceof ProvisioningRefusal ? error.message : 'Admin provisioning failed. Check the local API environment, database connection and migration status.');
  process.exitCode = 1;
}
