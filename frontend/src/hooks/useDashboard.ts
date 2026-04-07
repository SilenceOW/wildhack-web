import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { DashboardOverview } from "../api/types";

export function useDashboardOverview() {
  return useQuery({
    queryKey: ["dashboard", "overview"],
    queryFn: () => fetchJson<DashboardOverview>("/dashboard/overview"),
  });
}
