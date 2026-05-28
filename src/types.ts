export interface RelayState {
  relay1: boolean;
  relay2: boolean;
  relay3: boolean;
  relay4: boolean;
}

export interface SensorData {
  temperature: number;
  humidity: number;
  last_update: string;
}

export interface ESP32Status {
  status: string;
  wifi_signal: string;
  ip_address: string;
  last_seen: string;
}

export interface CommandState {
  source: string;
  last_command: string;
  updated_at: string;
}

export interface ActivityLog {
  id: string;
  time: string;
  source: "web" | "telegram" | "esp32" | "system";
  event: string;
  type: "success" | "info" | "warning" | "command";
}

export interface SmartHomeState {
  relay: RelayState;
  sensor: SensorData;
  esp32: ESP32Status;
  command: CommandState;
}

export interface ChartDataPoint {
  time: string;
  temperature: number;
  humidity: number;
}
