import { useState } from 'react';
import { Header } from '@/components/Header';
import { NavigationTabs } from '@/components/NavigationTabs';
import { Dashboard } from '@/components/Dashboard';
import { Statistics } from '@/components/Statistics';

function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'statistics'>('dashboard');

  return (
    <div className="min-h-screen animated-gradient">
      <Header />
      
      <main className="container mx-auto px-4 sm:px-6 py-8">
        {/* Navigation Tabs */}
        <div className="flex justify-center mb-8">
          <NavigationTabs activeTab={activeTab} onTabChange={setActiveTab} />
        </div>

        {/* Content */}
        <div className="relative">
          {activeTab === 'dashboard' ? (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <Dashboard />
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <Statistics />
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-16 py-8 border-t border-white/[0.06]">
        <div className="container mx-auto px-6 text-center">
          <p className="text-sm text-white/30">
            FrameBakery PC Watch Dog Monitor &copy; 2024
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
