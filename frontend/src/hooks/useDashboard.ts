import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { DashboardOverview, DeviationItem } from "../api/types";

export function useDashboardOverview() {
  return useQuery({
    queryKey: ["dashboard", "overview"],
    queryFn: () => fetchJson<DashboardOverview>("/dashboard/overview"),
    refetchInterval: 30_000,
    staleTime: 10_000,
  });
}

export function useDeviations() {
  return useQuery({
    queryKey: ["dashboard", "deviations"],
    queryFn: () =>
      fetchJson<{ items: DeviationItem[] }>("/dashboard/deviations"),
    staleTime: 10_000,
  });
}
