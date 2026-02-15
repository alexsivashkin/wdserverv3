import { useState } from 'react';
import { useDevices } from '@/hooks/useDevices';
import { DeviceCard } from './DeviceCard';
import { DeviceStatsModal } from './DeviceStatsModal';
import { Server, Activity, Wifi, AlertTriangle } from 'lucide-react';

// Преобразуем API данные в формат для DeviceCard
function mapDevice(d: any) {
  return {
    id: d.id,
    name: d.alias || d.id,
    shortId: d.id.slice(0, 8),
    status: d.active ? 'online' : 'offline',
    cpu: d.cpu_percent || 0,
    ram: d.ram_percent || 0,
    download: d.net_down_speed || 0,
    upload: d.net_up_speed || 0,
    uptime: formatUptime(d.uptime || 0),
    lastSeen: d.last_seen ? new Date(d.last_seen).toLocaleTimeString() : '-'
  };
}

function formatUptime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return `${hours}ч ${mins}м`;
}

export function Dashboard() {
  const { devices, loading, error, refresh } = useDevices();
  const [selectedDevice, setSelectedDevice] = useState<any>(null);

  // Защита от null
  const deviceList = devices || [];
  
  const onlineCount = deviceList.filter((d: any) => d.active).length;
  const offlineCount = deviceList.filter((d: any) => !d.active).length;
  const totalNetwork = deviceList.reduce((acc: number, d: any) => 
    acc + (d.net_down_speed || 0) + (d.net_up_speed || 0), 0
  );

  const stats = [
    { label: 'Всего устройств', value: deviceList.length, icon: Server, gradient: 'from-[hsl(265_89%_58%)] to-[hsl(265_89%_40%)]' },
    { label: 'Онлайн', value: onlineCount, icon: Activity, gradient: 'from-[hsl(142_76%_45%)] to-[hsl(142_76%_35%)]' },
    { label: 'Трафик', value: `${Math.round(totalNetwork)} КБ/с`, icon: Wifi, gradient: 'from-[hsl(175_84%_42%)] to-[hsl(175_84%_32%)]' },
    { label: 'Офлайн', value: offlineCount, icon: AlertTriangle, gradient: 'from-[hsl(38_92%_50%)] to-[hsl(0_84%_60%)]' },
  ];

  if (loading && deviceList.length === 0) {
    return <div className="text-white p-8">Загрузка устройств...</div>;
  }

  if (error) {
    return <div className="text-red-400 p-8">Ошибка: {error}</div>;
  }

  return (
    <div className="space-y-8 p-6">
      {/* Статистика */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="relative p-5 rounded-2xl bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/[0.08]">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-white/50 mb-1">{stat.label}</p>
                  <p className="text-2xl font-bold text-white">{stat.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-br ${stat.gradient}`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Список устройств */}
      {deviceList.length === 0 ? (
        <div className="text-center text-white/50 py-20">
          <Server className="w-16 h-16 mx-auto mb-4 opacity-20" />
          <p className="text-xl">Нет устройств</p>
          <p className="text-sm mt-2">Подключите первое устройство через API</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {deviceList.map((device, index) => (
            <DeviceCard 
              key={device.id} 
              device={mapDevice(device)} 
              index={index}
              onStatsClick={() => setSelectedDevice(device)}
              onDelete={refresh}
            />
          ))}
        </div>
      )}

      {/* Модальное окно с графиками */}
      {selectedDevice && (
        <DeviceStatsModal
          deviceId={selectedDevice.id}
          deviceName={selectedDevice.alias || selectedDevice.id}
          onClose={() => setSelectedDevice(null)}
          onDelete={refresh}
        />
      )}
    </div>
  );
}