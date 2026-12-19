import { useState, useEffect } from "react";
import { useLoaderData, Form, useNavigation } from "react-router";
import {
  Card,
  Table,
  Button,
  Badge,
  Modal,
  Form as BsForm,
} from "react-bootstrap";
import { PlusLg, Trash } from "react-bootstrap-icons";
import { getUsers, addUser, deleteUser } from "../../data/mockDb.server";
import type { Route } from "./+types/users";

export async function loader() {
  return { users: getUsers() };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "create") {
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const role = String(formData.get("role") || "Viewer");
    if (name && email) {
      addUser(name, email, role);
    }
  } else if (intent === "delete") {
    const id = Number(formData.get("id"));
    if (!Number.isNaN(id)) {
      deleteUser(id);
    }
  }

  return { ok: true };
}

export default function UsersPage() {
  const { users } = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const [showModal, setShowModal] = useState(false);

  const isSubmitting = navigation.state === "submitting";

  useEffect(() => {
    if (navigation.state === "loading") {
      setShowModal(false);
    }
  }, [navigation.state]);

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h3 mb-0">Users</h1>
        <Button
          variant="primary"
          className="d-flex align-items-center gap-2"
          onClick={() => setShowModal(true)}
        >
          <PlusLg /> Add User
        </Button>
      </div>

      <Card className="border-0 shadow-sm">
        <Table responsive hover className="mb-0 align-middle">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>#{user.id}</td>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{user.role}</td>
                <td>
                  <Badge bg={user.status === "Active" ? "success" : "secondary"}>
                    {user.status}
                  </Badge>
                </td>
                <td className="text-end">
                  <Form method="post" className="d-inline">
                    <input type="hidden" name="intent" value="delete" />
                    <input type="hidden" name="id" value={user.id} />
                    <Button
                      type="submit"
                      variant="outline-danger"
                      size="sm"
                      aria-label={`Delete ${user.name}`}
                    >
                      <Trash />
                    </Button>
                  </Form>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      {/* Add User Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Form method="post">
          <input type="hidden" name="intent" value="create" />
          <Modal.Header closeButton>
            <Modal.Title>Add New User</Modal.Title>
          </Modal.Header>
          <Modal.Body className="d-flex flex-column gap-3">
            <BsForm.Group>
              <BsForm.Label>Full Name</BsForm.Label>
              <BsForm.Control name="name" required placeholder="e.g. Tariq Zaid" />
            </BsForm.Group>
            <BsForm.Group>
              <BsForm.Label>Email</BsForm.Label>
              <BsForm.Control
                name="email"
                type="email"
                required
                placeholder="tariq@example.com"
              />
            </BsForm.Group>
            <BsForm.Group>
              <BsForm.Label>Role</BsForm.Label>
              <BsForm.Select name="role" defaultValue="Editor">
                <option value="Admin">Admin</option>
                <option value="Editor">Editor</option>
                <option value="Viewer">Viewer</option>
              </BsForm.Select>
            </BsForm.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save User"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  );
}
