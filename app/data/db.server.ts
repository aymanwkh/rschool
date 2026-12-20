import Database from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import type { Generated } from "kysely";
import { hashPassword, verifyPassword } from "./password.server";
import type { AuthUser, UserRole } from "./session.server";

type UserStatus = "Active" | "Pending";

interface UsersTable {
  id: Generated<number>;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  status: UserStatus;
}

interface AppDatabase {
  users: UsersTable;
}

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

export interface PaginatedUsersResult {
  users: UserRecord[];
  totalCount: number;
  totalPages: number;
  page: number;
  pageSize: number;
}

const globalForDb = globalThis as typeof globalThis & {
  __db?: Database.Database;
  __kyselyDb?: Kysely<AppDatabase>;
};
const sqliteDb = globalForDb.__db ?? new Database("admin.sqlite");
sqliteDb.pragma("journal_mode = WAL");

const db =
  globalForDb.__kyselyDb ??
  new Kysely<AppDatabase>({
    dialect: new SqliteDialect({ database: sqliteDb }),
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__db = sqliteDb;
  globalForDb.__kyselyDb = db;
}

const databaseReady = (async () => {
  await db.schema
    .createTable("users")
    .ifNotExists()
    .addColumn("id", "integer", (column) =>
      column.primaryKey().autoIncrement(),
    )
    .addColumn("name", "text", (column) => column.notNull())
    .addColumn("email", "text", (column) => column.notNull().unique())
    .addColumn("password_hash", "text", (column) => column.notNull())
    .addColumn("role", "text", (column) =>
      column.notNull().defaultTo("Viewer"),
    )
    .addColumn("status", "text", (column) =>
      column.notNull().defaultTo("Active"),
    )
    .execute();

  await db
    .updateTable("users")
    .set({ role: "Admin" })
    .where("role", "=", "Super Admin" as UserRole)
    .execute();

  const { count } = await db
    .selectFrom("users")
    .select((expression) => expression.fn.countAll<number>().as("count"))
    .executeTakeFirstOrThrow();

  if (count === 0) {
    await db
      .insertInto("users")
      .values([
        {
          name: "Admin User",
          email: "admin@example.com",
          password_hash: hashPassword("admin123"),
          role: "Admin",
          status: "Active",
        },
        {
          name: "Omar Hassan",
          email: "editor@example.com",
          password_hash: hashPassword("editor123"),
          role: "Editor",
          status: "Active",
        },
        {
          name: "Lina Mansour",
          email: "viewer@example.com",
          password_hash: hashPassword("viewer123"),
          role: "Viewer",
          status: "Pending",
        },
      ])
      .execute();
  }
})();

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "SQLITE_CONSTRAINT_UNIQUE"
  );
}

export async function addUser({
  name,
  email,
  password,
  role,
}: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<{ ok: boolean; error?: string }> {
  await databaseReady;
  try {
    await db
      .insertInto("users")
      .values({
        name,
        email: email.toLowerCase(),
        password_hash: hashPassword(password),
        role,
        status: "Active",
      })
      .execute();
    return { ok: true };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { ok: false, error: "A user with that email already exists." };
    }
    throw error;
  }
}

export async function deleteUser(id: number): Promise<void> {
  await databaseReady;
  await db.deleteFrom("users").where("id", "=", id).execute();
}

export async function authenticateUser(
  email: string,
  password: string,
): Promise<AuthUser | null> {
  await databaseReady;
  const row = await db
    .selectFrom("users")
    .select(["email", "name", "role", "password_hash"])
    .where("email", "=", email.toLowerCase())
    .executeTakeFirst();

  if (!row || !verifyPassword(password, row.password_hash)) return null;

  return {
    email: row.email,
    name: row.name,
    role: row.role,
  };
}

export async function updateUser({
  id,
  name,
  email,
  role,
  status,
  password,
}: {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  password?: string;
}): Promise<{ ok: boolean; error?: string }> {
  await databaseReady;
  try {
    const values = {
      name,
      email: email.toLowerCase(),
      role,
      status,
      ...(password?.trim() ? { password_hash: hashPassword(password) } : {}),
    };

    await db.updateTable("users").set(values).where("id", "=", id).execute();
    return { ok: true };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { ok: false, error: "Another user already uses that email." };
    }
    throw error;
  }
}

export async function getUserById(
  id: number,
): Promise<UserRecord | undefined> {
  await databaseReady;
  return db
    .selectFrom("users")
    .select(["id", "name", "email", "role", "status"])
    .where("id", "=", id)
    .executeTakeFirst();
}

export async function getPaginatedUsers({
  search = "",
  role = "",
  page = 1,
  pageSize = 5,
}: {
  search?: string;
  role?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedUsersResult> {
  await databaseReady;

  let query = db.selectFrom("users");
  if (search.trim()) {
    const pattern = `%${search.trim()}%`;
    query = query.where((expression) =>
      expression.or([
        expression("name", "like", pattern),
        expression("email", "like", pattern),
      ]),
    );
  }
  if (role && role !== "ALL") {
    query = query.where("role", "=", role as UserRole);
  }

  const { count } = await query
    .select((expression) => expression.fn.countAll<number>().as("count"))
    .executeTakeFirstOrThrow();
  const totalCount = count;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const offset = (safePage - 1) * pageSize;

  const users = await query
    .select(["id", "name", "email", "role", "status"])
    .orderBy("id", "asc")
    .limit(pageSize)
    .offset(offset)
    .execute();

  return {
    users,
    totalCount,
    totalPages,
    page: safePage,
    pageSize,
  };
}

export async function getUsers(): Promise<UserRecord[]> {
  await databaseReady;
  return db
    .selectFrom("users")
    .select(["id", "name", "email", "role", "status"])
    .orderBy("id", "asc")
    .execute();
}
