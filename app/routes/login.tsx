import {
  Form,
  useActionData,
  useNavigation,
  useSearchParams,
  redirect,
} from "react-router";
import {
  Container,
  Card,
  Form as BsForm,
  Button,
  Alert,
} from "react-bootstrap";
import { ShieldLock } from "react-bootstrap-icons";
import {
  createUserSession,
  getOptionalUser,
  type AuthUser,
} from "../data/session.server";
import type { Route } from "./+types/login";

const DEMO_ACCOUNTS: Record<string, { password: string; user: AuthUser }> = {
  "admin@example.com": {
    password: "admin123",
    user: { email: "admin@example.com", name: "Admin User", role: "Super Admin" },
  },
  "editor@example.com": {
    password: "editor123",
    user: { email: "editor@example.com", name: "Omar Hassan", role: "Editor" },
  },
};

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getOptionalUser(request);
  if (user) {
    return redirect("/admin");
  }
  return null;
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const rawRedirect = String(formData.get("redirectTo") || "/admin");
  const redirectTo = rawRedirect.startsWith("/") ? rawRedirect : "/admin";

  const account = DEMO_ACCOUNTS[email];
  if (account && account.password === password) {
    return createUserSession({
      request,
      user: account.user,
      redirectTo,
    });
  }

  return { error: "Invalid email or password." };
}

export default function LoginPage() {
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/admin";

  const isSubmitting = navigation.state === "submitting";

  return (
    <Container className="d-flex align-items-center justify-content-center min-vh-100">
      <Card className="border-0 shadow-sm w-100" style={{ maxWidth: "420px" }}>
        <Card.Body className="p-4">
          <div className="text-center mb-4">
            <div className="d-inline-flex align-items-center justify-content-center bg-primary text-white rounded-circle p-3 mb-2">
              <ShieldLock size={24} />
            </div>
            <h1 className="h4 fw-bold mb-1">Admin Sign In</h1>
            <div className="text-muted small">
              <div>Super Admin: <code>admin@example.com</code> / <code>admin123</code></div>
              <div>Editor: <code>editor@example.com</code> / <code>editor123</code></div>
            </div>
          </div>

          {actionData?.error && (
            <Alert variant="danger" className="py-2 small">
              {actionData.error}
            </Alert>
          )}

          <Form method="post" className="d-flex flex-column gap-3">
            <input type="hidden" name="redirectTo" value={redirectTo} />

            <BsForm.Group controlId="loginEmail">
              <BsForm.Label>Email address</BsForm.Label>
              <BsForm.Control
                type="email"
                name="email"
                defaultValue="editor@example.com"
                required
              />
            </BsForm.Group>

            <BsForm.Group controlId="loginPassword">
              <BsForm.Label>Password</BsForm.Label>
              <BsForm.Control
                type="password"
                name="password"
                defaultValue="editor123"
                required
              />
            </BsForm.Group>

            <Button
              type="submit"
              variant="primary"
              className="w-100 mt-1"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Signing in..." : "Sign In"}
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
}
