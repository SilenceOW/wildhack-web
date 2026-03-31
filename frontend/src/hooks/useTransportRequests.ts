import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { TransportRequest } from "../api/types";

interface RequestFilters {
  warehouse_id?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

export function useTransportRequests(filters: RequestFilters = {}) {
  const params = new URLSearchParams();
  if (filters.warehouse_id) params.set("warehouse_id", filters.warehouse_id);
  if (filters.status) params.set("status", filters.status);
  if (filters.limit) params.set("limit", String(filters.limit));
  if (filters.offset) params.set("offset", String(filters.offset));
  const qs = params.toString();

  return useQuery({
    queryKey: ["transport-requests", filters],
    queryFn: () =>
      fetchJson<TransportRequest[]>(`/transport-requests${qs ? `?${qs}` : ""}`),
    staleTime: 10_000,
  });
}

export function useTransportRequest(id: string) {
  return useQuery({
    queryKey: ["transport-requests", id],
    queryFn: () => fetchJson<TransportRequest>(`/transport-requests/${id}`),
    enabled: !!id,
  });
}

export function useUpdateRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string;
      dock_id?: string | null;
      vehicle_count?: number;
      status?: string;
    }) =>
      fetchJson<TransportRequest>(`/transport-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transport-requests"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
