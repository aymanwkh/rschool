import { useLoaderData, Link } from "react-router";
import { Row, Col, Card, Table, Badge, Button } from "react-bootstrap";
import { getUsers } from "../../data/db.server";

export async function loader() {
  const users = await getUsers();
  return {
    stats: [
      { label: "Total Users", value: String(users.length), trend: "+12%" },
      { label: "Active Sessions", value: "342", trend: "+5%" },
      { label: "Pending Orders", value: "19", trend: "-2%" },
      { label: "Monthly Revenue", value: "$24,500", trend: "+18%" },
    ],
    recentUsers: users.slice(-5),
  };
}

export default function AdminDashboard() {
  const { stats, recentUsers } = useLoaderData<typeof loader>();

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h3 mb-0">Dashboard Overview</h1>
        <Button as={Link as any} to="/admin/users" variant="primary" size="sm">
          Manage Users
        </Button>
      </div>

      <Row className="g-3 mb-4">
        {stats.map((stat) => (
          <Col key={stat.label} xs={12} sm={6} xl={3}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Body>
                <div className="text-muted small mb-1">{stat.label}</div>
                <div className="d-flex align-items-baseline justify-content-between">
                  <span className="h4 mb-0 fw-bold">{stat.value}</span>
                  <Badge bg={stat.trend.startsWith("+") ? "success" : "warning"}>
                    {stat.trend}
                  </Badge>
                </div>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white py-3 fw-semibold">
          Recent Users
        </Card.Header>
        <Table responsive hover className="mb-0 align-middle">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {recentUsers.map((user) => (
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
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
