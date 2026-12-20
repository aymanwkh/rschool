import { createCookieSessionStorage, redirect } from "react-router";

export type UserRole = "Admin" | "Editor" | "Viewer";

export interface AuthUser {
  email: string;
  name: string;
  role: UserRole;
}

// Add these types and helpers to app/data/session.server.ts

export type Permission =
  | "users:read"
  | "users:create"
  | "users:update"
  | "users:delete"
  | "settings:manage";

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  Admin: [
    "users:read",
    "users:create",
    "users:update",
    "users:delete",
    "settings:manage",
  ],
  Editor: ["users:read", "users:create", "users:update"],
  Viewer: ["users:read"],
};

export function hasPermission(user: AuthUser, permission: Permission): boolean {
  return ROLE_PERMISSIONS[user.role]?.includes(permission) ?? false;
}

export async function requirePermission(
  request: Request,
  permission: Permission
): Promise<AuthUser> {
  const user = await requireUser(request);
  if (!hasPermission(user, permission)) {
    throw new Response(`Forbidden: Missing "${permission}" permission.`, {
      status: 403,
      statusText: "Forbidden",
    });
  }
  return user;
}

const sessionStorage = createCookieSessionStorage<{ user?: AuthUser }>({
  cookie: {
    name: "__admin_session",
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secrets: [process.env.SESSION_SECRET || "replace-with-strong-secret-in-prod"],
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
});

export async function getSession(request: Request) {
  return sessionStorage.getSession(request.headers.get("Cookie"));
}

export async function getOptionalUser(request: Request): Promise<AuthUser | null> {
  const session = await getSession(request);
  return session.get("user") ?? null;
}

export async function requireUser(request: Request): Promise<AuthUser> {
  const user = await getOptionalUser(request);
  if (!user) {
    const url = new URL(request.url);
    const redirectTo = encodeURIComponent(url.pathname + url.search);
    throw redirect(`/login?redirectTo=${redirectTo}`);
  }
  return user;
}
export async function requireRole(
  request: Request,
  allowedRoles: UserRole[]
): Promise<AuthUser> {
  const user = await requireUser(request);
  if (!allowedRoles.includes(user.role)) {
    throw new Response("Forbidden: You do not have permission to access this page.", {
      status: 403,
      statusText: "Forbidden",
    });
  }
  return user;
}

export async function createUserSession({
  request,
  user,
  redirectTo,
}: {
  request: Request;
  user: AuthUser;
  redirectTo: string;
}) {
  const session = await getSession(request);
  session.set("user", user);
  return redirect(redirectTo, {
    headers: {
      "Set-Cookie": await sessionStorage.commitSession(session),
    },
  });
}

export async function destroyUserSession(request: Request) {
  const session = await getSession(request);
  return redirect("/login", {
    headers: {
      "Set-Cookie": await sessionStorage.destroySession(session),
    },
  });
}
