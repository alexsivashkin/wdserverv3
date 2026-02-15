import { useState, useEffect } from 'react';
import { useDevices } from '@/hooks/useDevices';
import { fetchDeviceStats } from '@/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Activity, HardDrive, Download, Upload, Clock } from 'lucide-react';

const periods = [
  { label: '1 час', value: 1 },
  { label: '2 часа', value: 2 },
  { label: '6 часов', value: 6 },
  { label: '24 часа', value: 24 },
  { label: 'Неделя', value: 168 },
];

interface DeviceStatPoint {
  time: string;
  deviceId: string;
  deviceName: string;
  cpu: number;
  ram: number;
  netDown: number;
  netUp: number;
}

export function Statistics() {
  const { devices } = useDevices({ pollInterval: false });
  const [hours, setHours] = useState(24);
  const [cpuData, setCpuData] = useState<any[]>([]);
  const [ramData, setRamData] = useState<any[]>([]);
  const [netDownData, setNetDownData] = useState<any[]>([]);
  const [netUpData, setNetUpData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const deviceList = devices || [];

  useEffect(() => {
    loadAllStats();
  }, [hours, deviceList]);

  const loadAllStats = async () => {
    if (deviceList.length === 0) return;
    
    setLoading(true);
    try {
      // Загружаем статистику для всех устройств параллельно
      const statsPromises = deviceList.map(async (device: any) => {
        try {
          const stats = await fetchDeviceStats(device.id, hours);
          return {
            deviceId: device.id,
            deviceName: device.alias || device.id,
            stats: stats || []
          };
        } catch (err) {
          return { deviceId: device.id, deviceName: device.id, stats: [] };
        }
      });

      const allStats = await Promise.all(statsPromises);
      
      // Преобразуем данные для графиков
      const cpuPoints: any[] = [];
      const ramPoints: any[] = [];
      const netDownPoints: any[] = [];
      const netUpPoints: any[] = [];

      // Группируем по времени
      const timeMap = new Map();

      allStats.forEach(({ deviceId, deviceName, stats }) => {
        stats.forEach((stat: any) => {
          const time = stat.time || stat.created_at;
          if (!timeMap.has(time)) {
            timeMap.set(time, { time });
          }
          const point = timeMap.get(time);
          point[`${deviceName}_cpu`] = stat.cpu || stat.cpu_percent || 0;
          point[`${deviceName}_ram`] = stat.ram || stat.ram_percent || 0;
          point[`${deviceName}_down`] = stat.net_down || stat.net_down_speed || 0;
          point[`${deviceName}_up`] = stat.net_up || stat.net_up_speed || 0;
        });
      });

      // Сортируем по времени
      const sortedPoints = Array.from(timeMap.values()).sort((a: any, b: any) => 
        new Date(a.time).getTime() - new Date(b.time).getTime()
      );

      // Форматируем время для отображения
      const formattedPoints = sortedPoints.map((p: any) => ({
        ...p,
        time: new Date(p.time).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
      }));

      setCpuData(formattedPoints);
      setRamData(formattedPoints);
      setNetDownData(formattedPoints);
      setNetUpData(formattedPoints);
    } catch (err) {
      console.error('Error loading stats:', err);
    } finally {
      setLoading(false);
    }
  };

  // Генерируем цвета для устройств
  const colors = [
    '#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00C49F', 
    '#FFBB28', '#FF8042', '#8dd1e1', '#a4de6c', '#d0ed57'
  ];

  const getDeviceColor = (index: number) => colors[index % colors.length];

  if (deviceList.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 text-white/50">
        <Activity className="w-16 h-16 mr-4 opacity-20" />
        <div>
          <p className="text-xl">Нет данных</p>
          <p className="text-sm mt-2">Подключите устройства для просмотра статистики</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-white">Общая статистика</h1>
        
        {/* Period selector */}
        <div className="flex items-center gap-2 bg-white/5 rounded-lg p-1">
          <Clock className="w-5 h-5 text-white/50 ml-2" />
          {periods.map((p) => (
            <button
              key={p.value}
              onClick={() => setHours(p.value)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                hours === p.value
                  ? 'bg-[hsl(265_89%_58%)] text-white'
                  : 'text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-96 text-white/50">
          Загрузка статистики...
        </div>
      ) : (
        <div className="space-y-6">
          {/* CPU Chart */}
          <div className="bg-white/[0.02] rounded-xl p-6 border border-white/[0.05]">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-white mb-4">
              <Activity className="w-6 h-6 text-[hsl(265_89%_58%)]" />
              Загрузка CPU по всем устройствам
            </h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={cpuData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="time" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(26, 26, 46, 0.95)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  {deviceList.map((device: any, index: number) => (
                    <Line
                      key={device.id}
                      type="monotone"
                      dataKey={`${device.alias || device.id}_cpu`}
                      name={device.alias || device.id}
                      stroke={getDeviceColor(index)}
                      strokeWidth={2}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* RAM Chart */}
          <div className="bg-white/[0.02] rounded-xl p-6 border border-white/[0.05]">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-white mb-4">
              <HardDrive className="w-6 h-6 text-[hsl(175_84%_42%)]" />
              Загрузка RAM по всем устройствам
            </h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={ramData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="time" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(26, 26, 46, 0.95)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  {deviceList.map((device: any, index: number) => (
                    <Line
                      key={device.id}
                      type="monotone"
                      dataKey={`${device.alias || device.id}_ram`}
                      name={device.alias || device.id}
                      stroke={getDeviceColor(index)}
                      strokeWidth={2}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Network Download Chart */}
          <div className="bg-white/[0.02] rounded-xl p-6 border border-white/[0.05]">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-white mb-4">
              <Download className="w-6 h-6 text-[hsl(142_76%_45%)]" />
              Сетевой приём (КБ/с)
            </h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={netDownData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="time" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(26, 26, 46, 0.95)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  {deviceList.map((device: any, index: number) => (
                    <Line
                      key={device.id}
                      type="monotone"
                      dataKey={`${device.alias || device.id}_down`}
                      name={device.alias || device.id}
                      stroke={getDeviceColor(index)}
                      strokeWidth={2}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Network Upload Chart */}
          <div className="bg-white/[0.02] rounded-xl p-6 border border-white/[0.05]">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-white mb-4">
              <Upload className="w-6 h-6 text-[hsl(38_92%_50%)]" />
              Сетевая отдача (КБ/с)
            </h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={netUpData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="time" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(26, 26, 46, 0.95)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  {deviceList.map((device: any, index: number) => (
                    <Line
                      key={device.id}
                      type="monotone"
                      dataKey={`${device.alias || device.id}_up`}
                      name={device.alias || device.id}
                      stroke={getDeviceColor(index)}
                      strokeWidth={2}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}