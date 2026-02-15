import { Monitor, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full">
      {/* Glassmorphism background */}
      <div className="absolute inset-0 bg-[hsl(220_20%_4%/0.8)] backdrop-blur-xl border-b border-white/[0.08]" />
      
      <div className="relative flex items-center justify-between h-16 px-6">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[hsl(265_89%_58%)] to-[hsl(175_84%_42%)] flex items-center justify-center">
              <Monitor className="w-5 h-5 text-white" />
            </div>
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-[hsl(265_89%_58%)] to-[hsl(175_84%_42%)] blur-lg opacity-50" />
          </div>
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">
              FrameBakery PC
            </h1>
            <p className="text-xs text-white/40">Watch Dog Monitor</p>
          </div>
        </div>

        {/* Logout button */}
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 text-white/60 hover:text-white hover:bg-white/10 transition-all duration-300"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Выйти</span>
        </Button>
      </div>
    </header>
  );
}
