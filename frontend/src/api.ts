// API клиент для Go сервера

export interface DeviceFromAPI {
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

// Получаем токен из localStorage
const getToken = () => localStorage.getItem('token') || '';

export async function fetchDevices() {
  const res = await fetch(`${API_URL}/devices`, {
    headers: {
      'Authorization': `Bearer ${getToken()}`
    }
  });
  if (!res.ok) throw new Error('Failed to fetch');
  return res.json();
}

export async function login(username: string, password: string) {
  const res = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (!res.ok) throw new Error('Login failed');
  const data = await res.json();
  localStorage.setItem('token', data.token);
  return data;
}

export async function fetchDeviceStats(deviceId: string, hours: number) {
  const token = localStorage.getItem('token');
  const res = await fetch(`${API_URL}/device/${deviceId}/stats?hours=${hours}`, {
    headers: token ? { 'Authorization': `Bearer ${token}` } : {}
  });
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
}

export async function deleteDevice(deviceId: string) {
  const token = localStorage.getItem('token');
  const res = await fetch(`${API_URL}/device/${deviceId}`, {
    method: 'DELETE',
    headers: token ? { 'Authorization': `Bearer ${token}` } : {}
  });
  if (!res.ok) throw new Error('Failed to delete');
  return res.json();
}