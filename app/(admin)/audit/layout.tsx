import { requirePermission } from "@/lib/guard";

export default requirePermission("audit:read");
