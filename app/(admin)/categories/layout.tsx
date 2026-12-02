import { requirePermission } from "@/lib/guard";

export default requirePermission("categories:read");
