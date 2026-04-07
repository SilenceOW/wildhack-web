export type Priority = "high" | "medium" | "low";
export type ExecutionStatus =
  | "pending" | "scheduled" | "in_progress" | "completing" | "completed";
export type ConfirmationStatus = "pending" | "confirmed" | "rejected";
export type RequestSource = "auto" | "auto_edited" | "manual";
export type CellState = "free" | "occupied" | "planned" | "recommended";
export type EventType =
  | "created" | "recommended" | "field_changed" | "comment_added"
  | "confirmed" | "rejected" | "scheduled" | "started" | "completed";
export type EventActor = "system" | "dispatcher";

export interface WarehouseRef { id: string; name: string; }
export interface DockRef { id: string; name: string; }

export interface DashboardInfo {
  warehouses_count: number;
  total_required_vehicles: number;
  pending_confirmation_count: number;
}

export interface WarehouseRow {
  id: string;
  name: string;
  priority: Priority;
  predicted_volume: number;
  required_vehicles: number;
  ordered_vehicles: number;
  deficit: number;
  risk_slot_start: string | null;
}

export interface DashboardOverview {
  info: DashboardInfo;
  warehouses: WarehouseRow[];
}

export interface TransportRequestRow {
  id: string;
  number: number;
  warehouse: WarehouseRef;
  dock: DockRef | null;
  time_slot_start: string;
  time_slot_end: string;
  recommended_vehicles: number | null;
  vehicle_count: number;
  execution_status: ExecutionStatus;
  confirmation_status: ConfirmationStatus;
  source: RequestSource;
  created_at: string;
}

export interface TransportRequestEvent {
  id: string;
  created_at: string;
  event_type: EventType;
  actor: EventActor;
  payload: Record<string, unknown>;
}

export interface TransportRequestDetail extends TransportRequestRow {
  recommended_dock: DockRef | null;
  recommended_slot_start: string | null;
  recommendation_reason: string | null;
  events: TransportRequestEvent[];
}

export interface DockGridCell {
  hour: number;
  state: CellState;
  request_id: string | null;
}

export interface DockGridDock {
  id: string;
  name: string;
  cells: DockGridCell[];
}

export interface DockGridInfo {
  busy_docks: number;
  total_docks: number;
  deficit: number;
  pending_count: number;
}

export interface DockGridResponse {
  warehouse: { id: string; name: string };
  info: DockGridInfo;
  docks: DockGridDock[];
}
