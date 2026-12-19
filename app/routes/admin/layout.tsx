import { useState } from "react";
import {
  Outlet,
  NavLink,
  Form,
  useLoaderData,
  Link,
  isRouteErrorResponse,
  useRouteError,
} from "react-router";
import {
  Container,
  Navbar,
  Nav,
  Offcanvas,
  Dropdown,
  Button,
  Badge,
  Alert,
} from "react-bootstrap";
import {
  HouseDoor,
  People,
  Gear,
  List,
  Bell,
  PersonCircle,
  BoxArrowRight,
  ShieldExclamation,
} from "react-bootstrap-icons";
import { requireUser } from "../../data/session.server";
import type { Route } from "./+types/layout";

export async function loader({ request }: Route.LoaderArgs) {
  const currentUser = await requireUser(request);
  return {
    currentUser,
    unreadNotifications: 3,
  };
}

export default function AdminLayout() {
  const { currentUser, unreadNotifications } = useLoaderData<typeof loader>();
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const isSuperAdmin = currentUser.role === "Super Admin";
  const closeMenu = () => setShowMobileMenu(false);

  const SidebarNav = () => (
    <Nav variant="pills" className="flex-column gap-1">
      <Nav.Item>
        <Nav.Link
          as={NavLink}
          to="/admin"
          end
          onClick={closeMenu}
          className="d-flex align-items-center gap-2 text-white"
        >
          <HouseDoor /> Dashboard
        </Nav.Link>
      </Nav.Item>
      <Nav.Item>
        <Nav.Link
          as={NavLink}
          to="/admin/users"
          onClick={closeMenu}
          className="d-flex align-items-center gap-2 text-white"
        >
          <People /> Users
        </Nav.Link>
      </Nav.Item>

      {/* Only render Settings for Super Admin */}
      {isSuperAdmin && (
        <Nav.Item>
          <Nav.Link
            as={NavLink}
            to="/admin/settings"
            onClick={closeMenu}
            className="d-flex align-items-center gap-2 text-white"
          >
            <Gear /> Settings
          </Nav.Link>
        </Nav.Item>
      )}
    </Nav>
  );

  return (
    <div className="d-flex min-vh-100">
      {/* Desktop Sidebar */}
      <aside
        className="bg-dark text-white p-3 d-none d-lg-flex flex-column"
        style={{ width: "250px", flexShrink: 0 }}
      >
        <div className="fs-5 fw-bold mb-4 px-2">Admin Panel</div>
        <SidebarNav />
      </aside>

      {/* Mobile Drawer */}
      <Offcanvas
        show={showMobileMenu}
        onHide={closeMenu}
        className="bg-dark text-white"
      >
        <Offcanvas.Header closeButton closeVariant="white">
          <Offcanvas.Title>Admin Panel</Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          <SidebarNav />
        </Offcanvas.Body>
      </Offcanvas>

      {/* Main Content */}
      <div className="flex-grow-1 d-flex flex-column min-w-0">
        <Navbar bg="white" className="border-bottom px-3 py-2">
          <Button
            variant="outline-secondary"
            className="d-lg-none me-2"
            onClick={() => setShowMobileMenu(true)}
            aria-label="Toggle menu"
          >
            <List size={20} />
          </Button>

          <Navbar.Brand className="d-lg-none fw-bold">Admin Panel</Navbar.Brand>

          <div className="ms-auto d-flex align-items-center gap-3">
            <Button variant="light" className="position-relative p-2">
              <Bell size={18} />
              {unreadNotifications > 0 && (
                <Badge
                  bg="danger"
                  pill
                  className="position-absolute top-0 start-100 translate-middle"
                >
                  {unreadNotifications}
                </Badge>
              )}
            </Button>

            <Dropdown align="end">
              <Dropdown.Toggle
                variant="light"
                id="user-dropdown"
                className="d-flex align-items-center gap-2"
              >
                <PersonCircle size={20} />
                <span className="d-none d-sm-inline">{currentUser.name}</span>
                <Badge bg={isSuperAdmin ? "primary" : "secondary"}>
                  {currentUser.role}
                </Badge>
              </Dropdown.Toggle>

              <Dropdown.Menu>
                <Dropdown.Header>{currentUser.email}</Dropdown.Header>
                {isSuperAdmin && (
                  <>
                    <Dropdown.Item as={Link} to="/admin/settings">
                      Settings
                    </Dropdown.Item>
                    <Dropdown.Divider />
                  </>
                )}
                <Form method="post" action="/logout">
                  <Dropdown.Item as="button" type="submit" className="text-danger">
                    <BoxArrowRight className="me-2" /> Logout
                  </Dropdown.Item>
                </Form>
              </Dropdown.Menu>
            </Dropdown>
          </div>
        </Navbar>

        <main className="p-4 flex-grow-1">
          <Container fluid>
            <Outlet />
          </Container>
        </main>
      </div>
    </div>
  );
}

// Catches 403 Forbidden responses thrown by requireRole()
export function ErrorBoundary() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 403) {
    return (
      <Container className="py-5" style={{ maxWidth: "600px" }}>
        <Alert variant="danger" className="shadow-sm">
          <Alert.Heading className="d-flex align-items-center gap-2">
            <ShieldExclamation /> 403 — Access Denied
          </Alert.Heading>
          <p className="mb-3">{error.data}</p>
          <Button as={Link as any} to="/admin" variant="outline-danger" size="sm">
            Return to Dashboard
          </Button>
        </Alert>
      </Container>
    );
  }

  throw error;
}
