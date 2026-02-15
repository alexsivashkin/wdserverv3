import { useState, useEffect } from 'react';
import { X, Clock, Trash2, Activity, HardDrive, Wifi } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { fetchDeviceStats, deleteDevice } from '@/api';

interface DeviceStatsModalProps {
  deviceId: string;
  deviceName: string;
  onClose: () => void;
  onDelete: () => void;
}

const periods = [
  { label: '1 час', value: 1 },
  { label: '2 часа', value: 2 },
  { label: '6 часов', value: 6 },
  { label: '24 часа', value: 24 },
  { label: 'Неделя', value: 168 },
];

// Генерация временных точек с шагом 5 минут
const generateTimePoints = (hours: number) => {
  const points = [];
  const now = new Date();
  const step = 5 * 60 * 1000; // 5 минут в мс
  const totalPoints = hours * 12; // 12 точек в час
  
  for (let i = totalPoints; i >= 0; i--) {
    const time = new Date(now.getTime() - (i * step));
    points.push({
      time: time.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      timestamp: time.getTime(),
      cpu: 0,
      ram: 0,
      netDown: 0,
      netUp: 0,
      hasData: false
    });
  }
  return points;
};

export function DeviceStatsModal({ deviceId, deviceName, onClose, onDelete }: DeviceStatsModalProps) {
  const [hours, setHours] = useState(24);
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, [hours, deviceId]);

const loadStats = async () => {
  try {
    setLoading(true);
    const serverData = await fetchDeviceStats(deviceId, hours);
    
    console.log('Received stats:', serverData); // Для отладки
    
    // Генерируем базовые точки с нулями
    const timePoints = generateTimePoints(hours);
    
    // Если есть данные с сервера - заполняем их
    if (serverData && Array.isArray(serverData) && serverData.length > 0) {
      serverData.forEach((record: any) => {
        const recordTime = new Date(record.time || record.created_at || record.Time);
        const recordTimeMs = recordTime.getTime();
        
        const cpu = record.cpu || record.cpu_percent || 0;
        const ram = record.ram || record.ram_percent || 0;
        const netDown = record.net_down || record.net_down_speed || 0;
        const netUp = record.net_up || record.net_up_speed || 0;
        
        // Находим ближайшую временную точку (в пределах 5 минут)
        let closestPoint = null;
        let minDiff = Infinity;
        
        timePoints.forEach(p => {
          const diff = Math.abs(p.timestamp - recordTimeMs);
          if (diff < minDiff && diff < 5 * 60 * 1000) { // 5 минут допуск
            minDiff = diff;
            closestPoint = p;
          }
        });
        
        if (closestPoint) {
          closestPoint.cpu = cpu;
          closestPoint.ram = ram;
          closestPoint.netDown = netDown;
          closestPoint.netUp = netUp;
          closestPoint.hasData = true;
          console.log('Matched:', recordTime.toLocaleTimeString(), '->', closestPoint.time);
        } else {
          // Если не нашли близкую точку, добавляем новую (для реальных данных)
          console.log('No match for:', recordTime.toLocaleTimeString());
        }
      });
    }
    
    setData(timePoints);
  } catch (err) {
    console.error('Stats error:', err);
    setData(generateTimePoints(hours));
  } finally {
    setLoading(false);
  }
};

  const handleDelete = async () => {
    if (!confirm(`Удалить устройство "${deviceName}"?`)) return;
    try {
      await deleteDevice(deviceId);
      onDelete();
      onClose();
    } catch (err) {
      alert('Ошибка удаления');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="relative w-full max-w-5xl max-h-[90vh] overflow-auto bg-gradient-to-br from-[#1a1a2e] to-[#16213e] rounded-2xl border border-white/[0.1] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/[0.1]">
          <div>
            <h2 className="text-2xl font-bold text-white">{deviceName}</h2>
            <p className="text-sm text-white/50 mt-1">ID: {deviceId}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleDelete}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>Удалить</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            >
              <X className="w-6 h-6 text-white/70" />
            </button>
          </div>
        </div>

        {/* Period selector */}
        <div className="flex items-center gap-2 p-6 border-b border-white/[0.1] overflow-x-auto">
          <Clock className="w-5 h-5 text-white/50 mr-2" />
          {periods.map((p) => (
            <button
              key={p.value}
              onClick={() => setHours(p.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                hours === p.value
                  ? 'bg-[hsl(265_89%_58%)] text-white'
                  : 'bg-white/5 text-white/60 hover:bg-white/10'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center h-96 text-white/50">
              Загрузка...
            </div>
          ) : (
            <div className="space-y-6">
              {/* CPU & RAM Chart */}
              <div className="bg-white/[0.02] rounded-xl p-4 border border-white/[0.05]">
                <h3 className="flex items-center gap-2 text-lg font-semibold text-white mb-4">
                  <Activity className="w-5 h-5 text-[hsl(265_89%_58%)]" />
                  Загрузка CPU и RAM
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                      <XAxis 
                        dataKey="time" 
                        stroke="rgba(255,255,255,0.5)" 
                        fontSize={12}
                        interval="preserveStartEnd"
                      />
                      <YAxis stroke="rgba(255,255,255,0.5)" fontSize={12} unit="%" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgba(26, 26, 46, 0.95)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: '8px',
                        }}
                        labelStyle={{ color: 'rgba(255,255,255,0.7)' }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="cpu"
                        name="CPU %"
                        stroke="hsl(265, 89%, 58%)"
                        strokeWidth={2}
                        dot={false}
                        connectNulls
                      />
                      <Line
                        type="monotone"
                        dataKey="ram"
                        name="RAM %"
                        stroke="hsl(175, 84%, 42%)"
                        strokeWidth={2}
                        dot={false}
                        connectNulls
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Network Chart */}
              <div className="bg-white/[0.02] rounded-xl p-4 border border-white/[0.05]">
                <h3 className="flex items-center gap-2 text-lg font-semibold text-white mb-4">
                  <Wifi className="w-5 h-5 text-[hsl(142_76%_45%)]" />
                  Сетевой трафик (КБ/с)
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                      <XAxis 
                        dataKey="time" 
                        stroke="rgba(255,255,255,0.5)" 
                        fontSize={12}
                        interval="preserveStartEnd"
                      />
                      <YAxis stroke="rgba(255,255,255,0.5)" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgba(26, 26, 46, 0.95)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: '8px',
                        }}
                        labelStyle={{ color: 'rgba(255,255,255,0.7)' }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="netDown"
                        name="Приём"
                        stroke="hsl(142, 76%, 45%)"
                        strokeWidth={2}
                        dot={false}
                        connectNulls
                      />
                      <Line
                        type="monotone"
                        dataKey="netUp"
                        name="Отправка"
                        stroke="hsl(38, 92%, 50%)"
                        strokeWidth={2}
                        dot={false}
                        connectNulls
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Legend */}
              <div className="text-center text-sm text-white/40">
                Где нет данных - отображается 0. Точки данных обновляются каждые 5 минут.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}