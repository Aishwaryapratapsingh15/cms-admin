import { requirePermission } from "@/lib/guard";

export default requirePermission("tags:read");
