import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { Warehouse, WarehouseDetail, Dock } from "../api/types";

export function useWarehouses() {
  return useQuery({
    queryKey: ["warehouses"],
    queryFn: () => fetchJson<Warehouse[]>("/warehouses"),
  });
}

export function useWarehouseDetail(id: string) {
  return useQuery({
    queryKey: ["warehouses", id],
    queryFn: () => fetchJson<WarehouseDetail>(`/warehouses/${id}`),
    enabled: !!id,
  });
}

export function useWarehouseDocks(id: string) {
  return useQuery({
    queryKey: ["warehouses", id, "docks"],
    queryFn: () => fetchJson<Dock[]>(`/warehouses/${id}/docks`),
    enabled: !!id,
  });
}
