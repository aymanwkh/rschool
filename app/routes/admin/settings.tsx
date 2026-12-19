import { Form, useActionData } from "react-router";
import { Card, Form as BsForm, Button, Alert } from "react-bootstrap";
import { requireRole } from "../../data/session.server";
import type { Route } from "./+types/settings";

export async function loader({ request }: Route.LoaderArgs) {
  await requireRole(request, ["Super Admin"]);
  return null;
}

export async function action({ request }: Route.ActionArgs) {
  await requireRole(request, ["Super Admin"]);
  const formData = await request.formData();
  const siteName = String(formData.get("siteName") || "");
  return { saved: true, siteName };
}

export default function SettingsPage() {
  const actionData = useActionData<typeof action>();

  return (
    <>
      <h1 className="h3 mb-4">Settings (Super Admin Only)</h1>

      {actionData?.saved && (
        <Alert variant="success" dismissible>
          Settings saved for <strong>{actionData.siteName}</strong>.
        </Alert>
      )}

      <Card className="border-0 shadow-sm" style={{ maxWidth: "600px" }}>
        <Card.Body>
          <Form method="post" className="d-flex flex-column gap-3">
            <BsForm.Group>
              <BsForm.Label>Application Name</BsForm.Label>
              <BsForm.Control
                name="siteName"
                defaultValue="Admin Panel"
                required
              />
            </BsForm.Group>
            <BsForm.Group>
              <BsForm.Check
                type="switch"
                id="maintenance-switch"
                label="Enable maintenance mode"
              />
            </BsForm.Group>
            <div>
              <Button type="submit" variant="primary">
                Save Changes
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </>
  );
}
