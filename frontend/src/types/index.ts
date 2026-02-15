export interface Device {
  id: string;
  name: string;
  shortId: string;
  status: 'online' | 'offline' | 'warning';
  cpu: number;
  ram: number;
  download: number;
  upload: number;
  uptime: string;
  lastSeen: string;
}

export interface NetworkStats {
  download: number;
  upload: number;
}

export interface DeviceStats {
  deviceId: string;
  deviceName: string;
  timestamps: string[];
  cpuData: number[];
  ramData: number[];
}

export type TimeRange = '1h' | '6h' | '12h' | '24h';

export interface ChartDataPoint {
  time: string;
  [key: string]: string | number;
}
