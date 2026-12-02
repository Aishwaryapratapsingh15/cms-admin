import { requirePermission } from "@/lib/guard";

export default requirePermission("media:read");
