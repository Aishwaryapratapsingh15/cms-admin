import { requirePermission } from "@/lib/guard";

export default requirePermission("users:read");
