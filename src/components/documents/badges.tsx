import { Badge } from "@/components/ui/badge";
const S: Record<string, "navy" | "green" | "gray" | "red"> = { Received: "navy", "Under Review": "navy", Forwarded: "navy", Pending: "gray", "For Approval": "gray", Approved: "green", Completed: "green", Returned: "red", Archived: "gray" };
const P: Record<string, "navy" | "green" | "gray" | "red"> = { Urgent: "red", Confidential: "navy", Normal: "gray" };
export const StatusBadge = ({ status }: { status: string }) => <Badge tone={S[status] ?? "gray"}>{status}</Badge>;
export const PriorityBadge = ({ priority }: { priority: string }) => <Badge tone={P[priority] ?? "gray"}>{priority}</Badge>;
