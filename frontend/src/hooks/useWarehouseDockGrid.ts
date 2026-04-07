import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { DockGridResponse } from "../api/types";

export function useWarehouseDockGrid(warehouseId: string | undefined) {
  return useQuery({
    queryKey: ["warehouse", warehouseId, "dock-grid"],
    queryFn: () => fetchJson<DockGridResponse>(`/warehouses/${warehouseId}/dock-grid`),
    enabled: Boolean(warehouseId),
  });
}
