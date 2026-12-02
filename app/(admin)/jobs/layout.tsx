import { requirePermission } from "@/lib/guard";

export default requirePermission("jobs:read");
