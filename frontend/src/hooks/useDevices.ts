import { useState, useEffect, useCallback } from 'react';

interface DeviceFromAPI {
  id: string;
  alias: string;
  cpu_percent: number;
  ram_percent: number;
  ram_used_gb: number;
  ram_total_gb: number;
  temp: number;
  net_up_speed: number;
  net_down_speed: number;
  uptime: number;
  active: boolean;
  last_seen: string;
  created_at: string;
}

const API_URL = '';

async function fetchDevices(): Promise<DeviceFromAPI[]> {
  const token = localStorage.getItem('token');
  const res = await fetch(`${API_URL}/devices`, {
    headers: token ? { 'Authorization': `Bearer ${token}` } : {}
  });
  if (!res.ok) throw new Error('Failed to fetch devices');
  return res.json();
}

export function useDevices(options?: { pollInterval?: number | false }) {
  const [devices, setDevices] = useState<DeviceFromAPI[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDevices = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchDevices();
      setDevices(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setDevices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDevices();
    
    const pollInterval = options?.pollInterval ?? 5000;
    
    // Если интервал false — не запускаем поллинг
    if (pollInterval === false) return;
    
    const interval = setInterval(loadDevices, pollInterval);
    return () => clearInterval(interval);
  }, [loadDevices, options?.pollInterval]); // <-- ЗДЕСЬ ДОБАВЛЕНО В ЗАВИСИМОСТИ

  return { devices, loading, error, refresh: loadDevices };
}