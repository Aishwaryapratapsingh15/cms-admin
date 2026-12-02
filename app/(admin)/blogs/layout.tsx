import { requirePermission } from "@/lib/guard";

export default requirePermission("blogs:read");
