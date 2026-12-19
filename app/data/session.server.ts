import { createCookieSessionStorage, redirect } from "react-router";

export type UserRole = "Super Admin" | "Editor" | "Viewer";
export interface AuthUser {
  email: string;
  name: string;
  role: UserRole;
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
