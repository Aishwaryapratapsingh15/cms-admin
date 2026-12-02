import { requirePermission } from "@/lib/guard";

export default requirePermission("dashboard:read");
