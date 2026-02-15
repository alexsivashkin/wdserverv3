import { useState, useEffect } from 'react';
import { fetchDevices, DeviceFromAPI } from '@/api';

export function useDevices() {
  // Важно: начальное значение пустой массив, не null!
  const [devices, setDevices] = useState<DeviceFromAPI[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDevices = async () => {
    try {
      setLoading(true);
      const data = await fetchDevices();
      
      // Защита от null/undefined - всегда массив
      setDevices(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setDevices([]); // При ошибке тоже пустой массив, не null
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDevices();
    const interval = setInterval(loadDevices, 5000);
    return () => clearInterval(interval);
  }, []);

  return { devices, loading, error, refresh: loadDevices };
}