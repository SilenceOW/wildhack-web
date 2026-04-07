import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type {
  ConfirmationStatus,
  ExecutionStatus,
  TransportRequestDetail,
  TransportRequestRow,
} from "../api/types";

export interface RequestsFilter {
  warehouse_id?: string;
  execution_status?: ExecutionStatus;
  confirmation_status?: ConfirmationStatus;
  limit?: number;
}

export function useTransportRequests(filter: RequestsFilter = {}) {
  const params = new URLSearchParams();
  if (filter.warehouse_id) params.set("warehouse_id", filter.warehouse_id);
  if (filter.execution_status) params.set("execution_status", filter.execution_status);
  if (filter.confirmation_status) params.set("confirmation_status", filter.confirmation_status);
  if (filter.limit) params.set("limit", String(filter.limit));
  const qs = params.toString();
  return useQuery({
    queryKey: ["transport-requests", filter],
    queryFn: () => fetchJson<TransportRequestRow[]>(`/transport-requests${qs ? "?" + qs : ""}`),
  });
}

export function useCreateRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { warehouse_id: string; vehicle_count?: number; dock_id?: string }) =>
      fetchJson<TransportRequestDetail>("/transport-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transport-requests"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useConfirmRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson<TransportRequestDetail>(`/transport-requests/${id}/confirm`, { method: "POST" }),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ["transport-requests"] });
      qc.invalidateQueries({ queryKey: ["transport-request", id] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useRejectRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson<TransportRequestDetail>(`/transport-requests/${id}/reject`, { method: "POST" }),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ["transport-requests"] });
      qc.invalidateQueries({ queryKey: ["transport-request", id] });
    },
  });
}

export function usePatchRequestFields() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: {
      id: string;
      vehicle_count?: number;
      dock_id?: string;
      time_slot_start?: string;
      time_slot_end?: string;
    }) => {
      const { id, ...body } = args;
      return fetchJson<TransportRequestDetail>(`/transport-requests/${id}/fields`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    },
    onSuccess: (_, args) => {
      qc.invalidateQueries({ queryKey: ["transport-requests"] });
      qc.invalidateQueries({ queryKey: ["transport-request", args.id] });
    },
  });
}

export function useBatchAuto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      fetchJson<TransportRequestRow[]>("/transport-requests/batch-auto", { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transport-requests"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
