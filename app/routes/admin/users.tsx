import { useState, useEffect } from "react";
import { useLoaderData, useActionData, Form, useNavigation, useSearchParams, useFetcher } from "react-router";
import {
  Card,
  Table,
  Button,
  Badge,
  Modal,
  Alert,
  Form as BsForm,
  OverlayTrigger,
  Tooltip,
  Row,
  Col,
  InputGroup,
  Pagination,
} from "react-bootstrap";
import { PlusLg, PencilSquare, Trash, Lock, PersonCheck, Search, XCircle, ExclamationTriangleFill } from "react-bootstrap-icons";
import {
  getPaginatedUsers,
  addUser,
  updateUser,
  deleteUser,
  getUserById,
} from "../../data/db.server";
import type { UserRecord } from "../../data/db.server";
import {
  requireUser,
  hasPermission,
  requirePermission,
  type UserRole,
} from "../../data/session.server";
import type { Route } from "./+types/users";
import { confirmDelete } from "~/utils/confirmDelete";
import { showToast } from "~/utils/showToast";
const ROLES: UserRole[] = ["Admin", "Editor", "Viewer"];
export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const url = new URL(request.url);

  const search = url.searchParams.get("q") || "";
  const role = url.searchParams.get("role") || "ALL";
  const page = Number(url.searchParams.get("page") || "1") || 1;
  const paginated = await getPaginatedUsers({
    search,
    role,
    page,
    pageSize: 5,
  });
  return {
    ...paginated,
    filters: { search, role },
    currentUserEmail: user.email.toLowerCase(),
    canCreate: hasPermission(user, "users:create"),
    canUpdate: hasPermission(user, "users:update"),
    canDelete: hasPermission(user, "users:delete"),
  };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = String(formData.get("intent") || "");

  if (intent === "create") {
    await requirePermission(request, "users:create");
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");
    const role = String(formData.get("role") || "Viewer") as UserRole;

    if (!name || !email || password.length < 6) {
      return {
        intent,
        error: "Name, email, and a password (min 6 chars) are required.",
      };
    }

    const result = await addUser({ name, email, password, role });
    if (!result.ok) {
      return { intent, error: result.error };
    }
    return { ok: true, intent };
  }

  if (intent === "update") {
    const currentUser = await requirePermission(request, "users:update");
    const id = Number(formData.get("id"));
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const role = String(formData.get("role") || "Viewer") as UserRole;
    const status = String(formData.get("status") || "Active") as
      | "Active"
      | "Pending";
    const password = String(formData.get("password") || "");

    if (Number.isNaN(id) || !name || !email) {
      return { intent, error: "Valid user ID, name, and email are required." };
    }

    const targetUser = await getUserById(id);
    if (!targetUser) {
      return { intent, error: "User not found." };
    }

    const isSelf =
      targetUser.email.toLowerCase() === currentUser.email.toLowerCase();

    if (isSelf && role !== targetUser.role) {
      return {
        intent,
        error: "Self-protection: You cannot change your own role.",
      };
    }

    if (isSelf && status !== "Active") {
      return {
        intent,
        error: "Self-protection: You cannot deactivate your own account.",
      };
    }

    if (password.length > 0 && password.length < 6) {
      return {
        intent,
        error: "New password must be at least 6 characters.",
      };
    }
    const result = await updateUser({ id, name, email, role, status, password });
    if (!result.ok) {
      return { intent, error: result.error };
    }
    return { ok: true, intent };
  }

  if (intent === "delete") {
    const currentUser = await requirePermission(request, "users:delete");
    const id = Number(formData.get("id"));
    if (Number.isNaN(id)) {
      return { intent, error: "Invalid user ID." };
    }

    const targetUser = await getUserById(id);
    if (
      targetUser &&
      targetUser.email.toLowerCase() === currentUser.email.toLowerCase()
    ) {
      return {
        intent,
        error: "Self-protection: You cannot delete your own logged-in account.",
      };
    }
    await deleteUser(id);
    return { ok: true, intent };
  }

  return { ok: false };
}

export default function UsersPage() {
  const {
    users,
    totalCount,
    totalPages,
    page,
    filters,
    currentUserEmail,
    canCreate,
    canUpdate,
    canDelete,
  } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
const [searchParams, setSearchParams] = useSearchParams();
  const isSubmitting = navigation.state === "submitting";
const deleteFetcher = useFetcher<{ ok?: boolean; error?: string }>();

const handleDelete = async (user: UserRecord) => {
  const confirmed = await confirmDelete({
    title: "Confirm Deletion",
    confirmLabel: "Delete User",
    message: "Are you sure you want to permanently delete",
  });

  if (confirmed) {
    deleteFetcher.submit(
      { intent: "delete", id: String(user.id) },
      { method: "post" }
    );
  }
};

  useEffect(() => {
    if (actionData?.ok) {
      setShowCreateModal(false);
      setEditingUser(null);
        if (actionData.intent === "create") {
      showToast({
        message: "The new user account has been added.",
        variant: "success",
      });
    } else if (actionData.intent === "update") {
      showToast({
        message: "User details were saved successfully.",
        variant: "success",
      });
    }
    }
  }, [actionData]);
function updateQueryParams(updates: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (!value || value === "ALL") {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    setSearchParams(next);
  }

  const hasActiveFilters =
    filters.search.length > 0 || filters.role !== "ALL";
  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 mb-1">Users</h1>
          <div className="text-muted small">
            Showing {users.length} of {totalCount} user
            {totalCount === 1 ? "" : "s"}
          </div>
        </div>
        {canCreate && (
          <Button
            variant="primary"
            className="d-flex align-items-center gap-2"
            onClick={() => setShowCreateModal(true)}
          >
            <PlusLg /> Add User
          </Button>
        )}
      </div>
<Card className="border-0 shadow-sm mb-3">
        <Card.Body className="py-3">
          <Form
            method="get"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              updateQueryParams({
                q: String(fd.get("q") || ""),
                role: String(fd.get("role") || "ALL"),
                page: "1",
              });
            }}
          >
            <Row className="g-2 align-items-center">
              <Col xs={12} md={6}>
                <InputGroup>
                  <InputGroup.Text className="bg-white">
                    <Search className="text-muted" />
                  </InputGroup.Text>
                  <BsForm.Control
                    key={filters.search}
                    name="q"
                    defaultValue={filters.search}
                    placeholder="Search by name or email..."
                    aria-label="Search users"
                  />
                </InputGroup>
              </Col>

              <Col xs={12} sm={6} md={3}>
                <BsForm.Select
                  name="role"
                  value={filters.role}
                  aria-label="Filter by role"
                  onChange={(e) =>
                    updateQueryParams({
                      q: filters.search,
                      role: e.target.value,
                      page: "1",
                    })
                  }
                >
                  <option value="ALL">All Roles</option>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </BsForm.Select>
              </Col>

              <Col xs={12} sm={6} md={3} className="d-flex gap-2">
                <Button type="submit" variant="primary" className="flex-grow-1">
                  Search
                </Button>
                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="outline-secondary"
                    title="Clear filters"
                    onClick={() => setSearchParams({})}
                  >
                    <XCircle />
                  </Button>
                )}
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>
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
            {users.map((user) => {
              const isSelf = user.email.toLowerCase() === currentUserEmail;
              return (
                <tr key={user.id}>
                  <td>#{user.id}</td>
                  <td>
                    <span>{user.name}</span>
                    {isSelf && (
                      <Badge bg="info" text="dark" className="ms-2">
                        You
                      </Badge>
                    )}
                  </td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                  <td>
                    <Badge bg={user.status === "Active" ? "success" : "secondary"}>
                      {user.status}
                    </Badge>
                  </td>
                  <td className="text-end">
                    <div className="d-inline-flex align-items-center gap-2">
                      {canUpdate && (
                        <Button
                          variant="outline-primary"
                          size="sm"
                          aria-label={`Edit ${user.name}`}
                          onClick={() => setEditingUser(user)}
                        >
                          <PencilSquare />
                        </Button>
                      )}
                      {canDelete ? (
                        isSelf ? (
                          <OverlayTrigger
                            placement="left"
                            overlay={
                              <Tooltip>
                                You cannot delete your own account
                              </Tooltip>
                            }
                          >
                            <span className="text-muted small d-inline-flex align-items-center gap-1 px-2">
                              <PersonCheck /> Protected
                            </span>
                          </OverlayTrigger>
                        ) : (
                          <Button
                            variant="outline-danger"
                            size="sm"
                            aria-label={`Delete ${user.name}`}
                            onClick={() => handleDelete(user)}
                          >
                            <Trash />
                          </Button>
                        )
                      ) : (
                        !canUpdate && (
                          <OverlayTrigger
                            placement="left"
                            overlay={<Tooltip>Read-only access</Tooltip>}
                          >
                            <span className="text-muted small d-inline-flex align-items-center gap-1">
                              <Lock /> Restricted
                            </span>
                          </OverlayTrigger>
                        )
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
        {totalPages > 1 && (
          <Card.Footer className="d-flex justify-content-center">
            <Pagination className="mb-0" aria-label="User pages">
              <Pagination.Prev
                aria-label="Previous page"
                disabled={page === 1}
                onClick={() =>
                  updateQueryParams({ page: String(page - 1) })
                }
              />
              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (pageNumber) => (
                  <Pagination.Item
                    key={pageNumber}
                    active={pageNumber === page}
                    onClick={() =>
                      updateQueryParams({ page: String(pageNumber) })
                    }
                  >
                    {pageNumber}
                  </Pagination.Item>
                ),
              )}
              <Pagination.Next
                aria-label="Next page"
                disabled={page === totalPages}
                onClick={() =>
                  updateQueryParams({ page: String(page + 1) })
                }
              />
            </Pagination>
          </Card.Footer>
        )}
      </Card>

      {/* Create User Modal */}
      {canCreate && (
        <Modal
          show={showCreateModal}
          onHide={() => setShowCreateModal(false)}
          centered
        >
          <Form method="post">
            <input type="hidden" name="intent" value="create" />
            <Modal.Header closeButton>
              <Modal.Title>Add New User</Modal.Title>
            </Modal.Header>
            <Modal.Body className="d-flex flex-column gap-3">
              {actionData?.intent === "create" && actionData?.error && (
                <Alert variant="danger" className="py-2 small mb-0">
                  {actionData.error}
                </Alert>
              )}
              <BsForm.Group>
                <BsForm.Label>Full Name</BsForm.Label>
                <BsForm.Control
                  name="name"
                  required
                  placeholder="e.g. Tariq Zaid"
                />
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
                <BsForm.Label>Initial Password</BsForm.Label>
                <BsForm.Control
                  name="password"
                  type="password"
                  minLength={6}
                  required
                  placeholder="Minimum 6 characters"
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
              <Button
                variant="secondary"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Save User"}
              </Button>
            </Modal.Footer>
          </Form>
        </Modal>
      )}

      {/* Edit User Modal */}
      {canUpdate && (
        <Modal
          show={Boolean(editingUser)}
          onHide={() => setEditingUser(null)}
          centered
        >
          {editingUser && (
            <Form method="post" key={editingUser.id}>
              <input type="hidden" name="intent" value="update" />
              <input type="hidden" name="id" value={editingUser.id} />
              <Modal.Header closeButton>
                <Modal.Title>Edit User #{editingUser.id}</Modal.Title>
              </Modal.Header>
              <Modal.Body className="d-flex flex-column gap-3">
                {actionData?.intent === "update" && actionData?.error && (
                  <Alert variant="danger" className="py-2 small mb-0">
                    {actionData.error}
                  </Alert>
                )}
                <BsForm.Group>
                  <BsForm.Label>Full Name</BsForm.Label>
                  <BsForm.Control
                    name="name"
                    defaultValue={editingUser.name}
                    required
                  />
                </BsForm.Group>
                <BsForm.Group>
                  <BsForm.Label>Email</BsForm.Label>
                  <BsForm.Control
                    name="email"
                    type="email"
                    defaultValue={editingUser.email}
                    required
                  />
                </BsForm.Group>
                <BsForm.Group>
                  <BsForm.Label>Role</BsForm.Label>
                  <BsForm.Select name="role" defaultValue={editingUser.role}>
                    <option value="Admin">Admin</option>
                  <option value="Editor">Editor</option>
                  <option value="Viewer">Viewer</option>
                  </BsForm.Select>
                </BsForm.Group>
                <BsForm.Group>
                  <BsForm.Label>Status</BsForm.Label>
                  <BsForm.Select name="status" defaultValue={editingUser.status}>
                    <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  </BsForm.Select>
                </BsForm.Group>
                <BsForm.Group>
                  <BsForm.Label>Reset Password (Optional)</BsForm.Label>
                  <BsForm.Control
                    name="password"
                    type="password"
                    minLength={6}
                    placeholder="Leave blank to keep current password"
                  />
                </BsForm.Group>
              </Modal.Body>
              <Modal.Footer>
                <Button
                  variant="secondary"
                  onClick={() => setEditingUser(null)}
                >
                  Cancel
                  {isSubmitting ? "Updating..." : "Update User"}
                </Button>
                <Button type="submit" variant="primary" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : "Save User"}
                </Button>

              </Modal.Footer>
            </Form>
          )}
        </Modal>
      )}

    </>
  );
}