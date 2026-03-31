import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { Forecast } from "../api/types";

export function useForecasts(warehouseId: string) {
  return useQuery({
    queryKey: ["forecasts", warehouseId],
    queryFn: () => fetchJson<Forecast[]>(`/forecasts/${warehouseId}`),
    enabled: !!warehouseId,
  });
}
