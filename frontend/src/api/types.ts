export interface Warehouse {
  id: string;
  name: string;
  capacity: number;
  current_load: number;
  created_at: string;
}

export interface WarehouseDetail extends Warehouse {
  dock_count: number;
  active_requests: number;
  load_percent: number;
  predicted_vehicles: number;
  confirmed_vehicles: number;
  deficit: number;
}

export interface Dock {
  id: string;
  name: string;
  is_active: boolean;
  schedules: DockSchedule[];
}

export interface DockSchedule {
  id: string;
  time_slot_start: string;
  time_slot_end: string;
  status: string;
}

export interface TransportRequest {
  id: string;
  warehouse_id: string;
  dock_id: string | null;
  time_slot_start: string;
  time_slot_end: string;
  vehicle_count: number;
  status: "auto_created" | "confirmed" | "rejected" | "completed";
  author: "system" | "manual";
  created_at: string;
  updated_at: string;
}

export interface WarehouseSummary {
  warehouse_id: string;
  warehouse_name: string;
  capacity: number;
  current_load: number;
  load_percent: number;
  predicted_vehicles_needed: number;
  confirmed_vehicles: number;
  deficit: number;
  is_overflow_risk: boolean;
  is_deficit_alert: boolean;
}

export interface DashboardOverview {
  warehouses: WarehouseSummary[];
  total_warehouses: number;
  alerts_count: number;
}

export interface DeviationItem {
  warehouse_id: string;
  warehouse_name: string;
  route_id: number;
  timestamp: string;
  predicted_volume: number;
  actual_volume: number;
  deviation_percent: number;
}

export interface Forecast {
  id: string;
  route_id: number;
  timestamp: string;
  predicted_volume: number;
  model_version: string;
  created_at: string;
}

export interface AppConfig {
  truck_capacity: number;
  forecast_interval_minutes: number;
  planning_horizon_hours: number;
  overflow_threshold_percent: number;
  deficit_alert_threshold: number;
}
