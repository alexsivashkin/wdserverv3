import type { Device, DeviceStats, TimeRange } from '@/types';

export const devices: Device[] = [
  {
    id: 'd191e38b-4c3a-4f8e-9b2d-1a2b3c4d5e6f',
    name: 'Render12',
    shortId: 'd191e38b...',
    status: 'online',
    cpu: 1.0,
    ram: 6.0,
    download: 28,
    upload: 501,
    uptime: '21ч 24м',
    lastSeen: '14:27',
  },
  {
    id: '32e3dac8-5d4b-5f9f-0c3e-2b3c4d5e6f7g',
    name: 'Render10',
    shortId: '32e3dac8...',
    status: 'online',
    cpu: 100.0,
    ram: 9.0,
    download: 3,
    upload: 1,
    uptime: '21ч 30м',
    lastSeen: '14:27',
  },
  {
    id: 'f3dc7425-6e5c-6a0a-1d4f-3c4d5e6f7g8h',
    name: 'Render11',
    shortId: 'f3dc7425...',
    status: 'online',
    cpu: 100.0,
    ram: 8.0,
    download: 4,
    upload: 479,
    uptime: '20ч 13м',
    lastSeen: '14:27',
  },
  {
    id: 'a4ed8536-7f6d-7b1b-2e5g-4d5e6f7g8h9i',
    name: 'Render08',
    shortId: 'a4ed8536...',
    status: 'warning',
    cpu: 85.5,
    ram: 12.5,
    download: 156,
    upload: 892,
    uptime: '18ч 45м',
    lastSeen: '14:25',
  },
  {
    id: 'b5fe9647-8g7e-8c2c-3f6h-5e6f7g8h9i0j',
    name: 'Render05',
    shortId: 'b5fe9647...',
    status: 'offline',
    cpu: 0,
    ram: 0,
    download: 0,
    upload: 0,
    uptime: '0ч 0м',
    lastSeen: '12:15',
  },
  {
    id: 'c6gf0758-9h8f-9d3d-4g7i-6f7g8h9i0j1k',
    name: 'Render15',
    shortId: 'c6gf0758...',
    status: 'online',
    cpu: 45.2,
    ram: 7.8,
    download: 67,
    upload: 234,
    uptime: '22ч 10м',
    lastSeen: '14:27',
  },
];

export function generateChartData(timeRange: TimeRange): DeviceStats[] {
  const hours = timeRange === '1h' ? 1 : timeRange === '6h' ? 6 : timeRange === '12h' ? 12 : 24;
  const pointsPerHour = 4;
  const totalPoints = hours * pointsPerHour;
  
  return devices.filter(d => d.status !== 'offline').map(device => {
    const timestamps: string[] = [];
    const cpuData: number[] = [];
    const ramData: number[] = [];
    
    const now = new Date();
    
    for (let i = totalPoints; i >= 0; i--) {
      const time = new Date(now.getTime() - i * (60 / pointsPerHour) * 60 * 1000);
      timestamps.push(time.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }));
      
      // Generate realistic CPU/RAM data with some variation
      const baseCpu = device.cpu;
      const baseRam = device.ram;
      
      cpuData.push(Math.max(0, Math.min(100, baseCpu + (Math.random() - 0.5) * 30)));
      ramData.push(Math.max(0, Math.min(100, baseRam + (Math.random() - 0.5) * 20)));
    }
    
    return {
      deviceId: device.id,
      deviceName: device.name,
      timestamps,
      cpuData,
      ramData,
    };
  });
}

export function getCombinedChartData(timeRange: TimeRange) {
  const stats = generateChartData(timeRange);
  if (stats.length === 0) return [];
  
  const data: Array<{ time: string; [key: string]: string | number }> = [];
  
  for (let i = 0; i < stats[0].timestamps.length; i++) {
    const point: { time: string; [key: string]: string | number } = {
      time: stats[0].timestamps[i],
    };
    
    stats.forEach(stat => {
      point[stat.deviceName] = Number(stat.cpuData[i].toFixed(1));
    });
    
    // Calculate average
    const avg = stats.reduce((sum, stat) => sum + stat.cpuData[i], 0) / stats.length;
    point['Среднее'] = Number(avg.toFixed(1));
    
    data.push(point);
  }
  
  return data;
}

export function getRAMChartData(timeRange: TimeRange) {
  const stats = generateChartData(timeRange);
  if (stats.length === 0) return [];
  
  const data: Array<{ time: string; [key: string]: string | number }> = [];
  
  for (let i = 0; i < stats[0].timestamps.length; i++) {
    const point: { time: string; [key: string]: string | number } = {
      time: stats[0].timestamps[i],
    };
    
    stats.forEach(stat => {
      point[stat.deviceName] = Number(stat.ramData[i].toFixed(1));
    });
    
    // Calculate average
    const avg = stats.reduce((sum, stat) => sum + stat.ramData[i], 0) / stats.length;
    point['Среднее'] = Number(avg.toFixed(1));
    
    data.push(point);
  }
  
  return data;
}
