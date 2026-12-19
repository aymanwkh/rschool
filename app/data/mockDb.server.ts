export interface UserRecord {
  id: number;
  name: string;
  email: string;
  role: string;
  status: "Active" | "Pending";
}

let users: UserRecord[] = [
  { id: 1, name: "Sara Ali", email: "sara@example.com", role: "Admin", status: "Active" },
  { id: 2, name: "Omar Hassan", email: "omar@example.com", role: "Editor", status: "Pending" },
  { id: 3, name: "Lina Mansour", email: "lina@example.com", role: "Viewer", status: "Active" },
];

export function getUsers(): UserRecord[] {
  return users;
}

export function addUser(name: string, email: string, role: string): void {
  const nextId = users.length > 0 ? Math.max(...users.map((u) => u.id)) + 1 : 1;
  users = [
    ...users,
    { id: nextId, name, email, role, status: "Active" },
  ];
}

export function deleteUser(id: number): void {
  users = users.filter((u) => u.id !== id);
}
