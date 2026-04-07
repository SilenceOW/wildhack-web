import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { TransportRequestDetail } from "../api/types";

export function useTransportRequest(id: string | undefined) {
  return useQuery({
    queryKey: ["transport-request", id],
    queryFn: () => fetchJson<TransportRequestDetail>(`/transport-requests/${id}`),
    enabled: Boolean(id),
  });
}
