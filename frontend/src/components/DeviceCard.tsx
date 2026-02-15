import { Activity, HardDrive, Download, Upload, Timer, Clock, BarChart3, Power, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DeviceCardProps {
  device: {
    id: string;
    name: string;
    shortId: string;
    status: string;
    cpu: number;
    ram: number;
    download: number;
    upload: number;
    uptime: string;
    lastSeen: string;
  };
  index: number;
  onStatsClick: () => void;
  onDelete: () => void;
}

export function DeviceCard({ device, index, onStatsClick, onDelete }: DeviceCardProps) {
  const isOnline = device.status === 'online';
  const isWarning = device.status === 'warning';
  const isOffline = device.status === 'offline';

  const statusColors = {
    online: 'bg-[hsl(142_76%_45%)]',
    warning: 'bg-[hsl(38_92%_50%)]',
    offline: 'bg-[hsl(0_84%_60%)]',
  };

  const statusGlow = {
    online: 'shadow-[0_0_15px_hsl(142_76%_45%/0.5)]',
    warning: 'shadow-[0_0_15px_hsl(38_92%_50%/0.5)]',
    offline: 'shadow-[0_0_15px_hsl(0_84%_60%/0.3)]',
  };

  const getCpuColor = (cpu: number) => {
    if (cpu < 30) return 'from-[hsl(142_76%_45%)] to-[hsl(142_76%_35%)]';
    if (cpu < 70) return 'from-[hsl(38_92%_50%)] to-[hsl(38_92%_40%)]';
    return 'from-[hsl(0_84%_60%)] to-[hsl(0_84%_50%)]';
  };

  const getRamColor = (ram: number) => {
    if (ram < 30) return 'from-[hsl(175_84%_42%)] to-[hsl(175_84%_32%)]';
    if (ram < 70) return 'from-[hsl(217_91%_60%)] to-[hsl(217_91%_50%)]';
    return 'from-[hsl(265_89%_58%)] to-[hsl(265_89%_48%)]';
  };

  return (
    <div 
      className={`
        relative group rounded-2xl overflow-hidden
        bg-gradient-to-br from-white/[0.05] to-white/[0.02]
        border border-white/[0.08]
        backdrop-blur-xl
        transition-all duration-500 ease-out
        hover:translate-y-[-6px]
        hover:shadow-[0_25px_50px_-12px_hsl(265_89%_58%/0.25)]
        hover:border-[hsl(265_89%_58%/0.3)]
        fade-in
      `}
      style={{ animationDelay: `${index * 0.1}s` }}
    >
      {/* Top gradient line */}
      <div className={`
        absolute top-0 left-0 right-0 h-1 
        bg-gradient-to-r ${isOnline ? 'from-[hsl(142_76%_45%)] to-[hsl(175_84%_42%)]' : 
          isWarning ? 'from-[hsl(38_92%_50%)] to-[hsl(38_92%_40%)]' :
          'from-[hsl(0_84%_60%)] to-[hsl(0_84%_50%)]'}
        opacity-80
      `} />

      {/* Shimmer effect */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.03] to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
      </div>

      <div className="relative p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h3 className="text-xl font-bold text-white mb-1 group-hover:text-[hsl(265_89%_70%)] transition-colors duration-300">
              {device.name}
            </h3>
            <p className="text-sm text-white/40 font-mono">{device.shortId}</p>
          </div>
          
          {/* Status badge */}
          <div className={`
            flex items-center gap-2 px-3 py-1.5 rounded-full
            bg-white/[0.05] border border-white/[0.1]
            ${isOnline ? 'border-[hsl(142_76%_45%)/0.3]' : ''}
            ${isWarning ? 'border-[hsl(38_92%_50%)/0.3]' : ''}
            ${isOffline ? 'border-[hsl(0_84%_60%)/0.3]' : ''}
          `}>
            <span className="relative flex h-2.5 w-2.5">
              {isOnline && (
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${statusColors[device.status]} opacity-75`} />
              )}
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${statusColors[device.status]} ${statusGlow[device.status]}`} />
            </span>
            <span className={`
              text-xs font-semibold uppercase tracking-wider
              ${isOnline ? 'text-[hsl(142_76%_55%)]' : ''}
              ${isWarning ? 'text-[hsl(38_92%_55%)]' : ''}
              ${isOffline ? 'text-[hsl(0_84%_65%)]' : ''}
            `}>
              {isOnline ? 'Онлайн' : isWarning ? 'Внимание' : 'Офлайн'}
            </span>
          </div>
        </div>

        {/* CPU & RAM Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* CPU */}
          <div className={`
            relative p-4 rounded-xl
            bg-gradient-to-br from-white/[0.05] to-transparent
            border border-white/[0.06]
            group/cpu hover:border-white/[0.12] transition-all duration-300
          `}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[hsl(265_89%_58%)] to-[hsl(265_89%_40%)] flex items-center justify-center">
                <Activity className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm text-white/60">CPU</span>
            </div>
            <div className="text-3xl font-bold text-white mb-2">
              {device.cpu.toFixed(1)}
              <span className="text-lg text-white/40 ml-1">%</span>
            </div>
            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full bg-gradient-to-r ${getCpuColor(device.cpu)} transition-all duration-1000 ease-out`}
                style={{ width: `${Math.min(device.cpu, 100)}%` }}
              />
            </div>
          </div>

          {/* RAM */}
          <div className={`
            relative p-4 rounded-xl
            bg-gradient-to-br from-white/[0.05] to-transparent
            border border-white/[0.06]
            group/ram hover:border-white/[0.12] transition-all duration-300
          `}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[hsl(175_84%_42%)] to-[hsl(175_84%_30%)] flex items-center justify-center">
                <HardDrive className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm text-white/60">RAM</span>
            </div>
            <div className="text-3xl font-bold text-white mb-2">
              {device.ram.toFixed(1)}
              <span className="text-lg text-white/40 ml-1">%</span>
            </div>
            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full bg-gradient-to-r ${getRamColor(device.ram)} transition-all duration-1000 ease-out`}
                style={{ width: `${Math.min(device.ram, 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Network Stats */}
        <div className={`
          grid grid-cols-3 gap-3 p-4 rounded-xl mb-5
          bg-white/[0.03] border border-white/[0.06]
        `}>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1.5 mb-1.5">
              <Download className="w-3.5 h-3.5 text-[hsl(175_84%_42%)]" />
              <span className="text-xs text-white/50">Приём</span>
            </div>
            <p className="text-sm font-semibold text-white">
              ↓ {device.download} <span className="text-white/50 text-xs">КБ/с</span>
            </p>
          </div>
          <div className="text-center border-x border-white/[0.06]">
            <div className="flex items-center justify-center gap-1.5 mb-1.5">
              <Upload className="w-3.5 h-3.5 text-[hsl(265_89%_58%)]" />
              <span className="text-xs text-white/50">Отправка</span>
            </div>
            <p className="text-sm font-semibold text-white">
              ↑ {device.upload} <span className="text-white/50 text-xs">КБ/с</span>
            </p>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1.5 mb-1.5">
              <Timer className="w-3.5 h-3.5 text-[hsl(38_92%_50%)]" />
              <span className="text-xs text-white/50">Аптайм</span>
            </div>
            <p className="text-sm font-semibold text-white">{device.uptime}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-white/40">
            <Clock className="w-4 h-4" />
            <span>{device.lastSeen}</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-9 px-3 gap-2 text-white/60 hover:text-white hover:bg-white/10 transition-all duration-300"
              onClick={onStatsClick}
            >
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">График</span>
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              className={`
                h-9 w-9 transition-all duration-300
                ${isOnline 
                  ? 'text-[hsl(142_76%_45%)] hover:text-[hsl(142_76%_55%)] hover:bg-[hsl(142_76%_45%/0.15)]' 
                  : 'text-[hsl(0_84%_60%)] hover:text-[hsl(0_84%_70%)] hover:bg-[hsl(0_84%_60%/0.15)]'
                }
              `}
            >
              <Power className="w-4 h-4" />
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 text-white/40 hover:text-[hsl(0_84%_60%)] hover:bg-[hsl(0_84%_60%/0.15)] transition-all duration-300"
              onClick={onDelete}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}