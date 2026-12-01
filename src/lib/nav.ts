export const ADMIN_NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/documents", label: "Document Management", icon: "documents" },
  { href: "/admin/incoming", label: "Incoming Documents", icon: "incoming" },
  { href: "/admin/outgoing", label: "Outgoing Documents", icon: "outgoing" },
  { href: "/admin/tracking", label: "Document Tracking", icon: "tracking" },
  { href: "/admin/departments", label: "Departments", icon: "departments" },
  { href: "/admin/users", label: "User Management", icon: "users" },
  { href: "/admin/reports", label: "Reports", icon: "reports" },
  { href: "/admin/activity-logs", label: "Activity Logs", icon: "logs" },
  { href: "/admin/settings", label: "Settings", icon: "settings" },
] as const;
export const USER_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/my-documents", label: "My Documents", icon: "documents" },
  { href: "/tracking", label: "Document Tracking", icon: "tracking" },
  { href: "/notifications", label: "Notifications", icon: "bell" },
  { href: "/profile", label: "My Profile", icon: "profile" },
] as const;
