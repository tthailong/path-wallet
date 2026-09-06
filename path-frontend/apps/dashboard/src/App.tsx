import { useState, useEffect } from 'react';
import { walletApi, authApi } from 'shared-api';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import DashboardPage from './pages/DashboardPage';
import GoldPage from './pages/GoldPage';
import CashPage from './pages/CashPage';
import SettingsPage from './pages/SettingsPage';
import AuthPage from './pages/AuthPage';

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('path_token'));
  const [userProfile, setUserProfile] = useState<{ fullName: string; email: string } | null>(null);

  // Navigation active tab (Sidebar tabs)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'gold' | 'cash' | 'settings'>('dashboard');

  // API synchronization and update timestamp states
  const [lastUpdated, setLastUpdated] = useState<string>('13:11:39 04/08/2026');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Serialized startup sequence:
  // 1. Fetch profile first (auth-service must be up before wallet-core-service calls)
  // 2. Only AFTER profile succeeds, start the wallet polling interval with a
  //    2-second grace delay so wallet-core-service finishes its cold start.
  useEffect(() => {
    if (!token) {
      setUserProfile(null);
      return;
    }

    let intervalId: ReturnType<typeof setInterval> | null = null;
    let graceTimer: ReturnType<typeof setTimeout> | null = null;
    let isMounted = true;

    async function loadBackendData() {
      try {
        const val = await walletApi.getValuation();
        if (val && isMounted) {
          const now = new Date();
          const pad = (n: number) => n.toString().padStart(2, '0');
          setLastUpdated(`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} ${pad(now.getDate())}/${pad(now.getMonth()+1)}/${now.getFullYear()}`);
        }
      } catch (e: any) {
        console.log('Backend offline or connection failed. Operating in standalone demo mode.');
        if (e.response?.status === 401 && isMounted) {
          localStorage.removeItem('path_token');
          setToken(null);
        }
      }
    }

    async function startup() {
      // Step 1: fetch profile (auth-service)
      try {
        const profile = await authApi.getProfile();
        if (!isMounted) return;
        setUserProfile(profile);
      } catch (e: any) {
        console.error('Failed to fetch user profile', e);
        if (e.response && isMounted) {
          localStorage.removeItem('path_token');
          setToken(null);
          setUserProfile(null);
        }
        return; // abort — don't start wallet polling if auth failed
      }

      // Step 2: wait 2s grace period, then start wallet polling so
      // wallet-core-service has time to complete its own cold start.
      graceTimer = setTimeout(() => {
        if (!isMounted) return;
        loadBackendData();
        intervalId = setInterval(loadBackendData, 30000);
      }, 2000);
    }

    startup();

    return () => {
      isMounted = false;
      if (graceTimer) clearTimeout(graceTimer);
      if (intervalId) clearInterval(intervalId);
    };
  }, [token]);

  // Action: Simulate pricing reload
  const handleReload = async (callback?: () => Promise<void>) => {
    setIsRefreshing(true);
    try {
      if (callback) {
        await callback();
      }
    } catch (err) {
      console.error("Failed to run reload callback", err);
    } finally {
      setIsRefreshing(false);
      const now = new Date();
      const pad = (n: number) => n.toString().padStart(2, '0');
      setLastUpdated(`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} ${pad(now.getDate())}/${pad(now.getMonth()+1)}/${now.getFullYear()}`);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('path_token');
    setToken(null);
  };

  if (!token) {
    return <AuthPage onLoginSuccess={(t) => setToken(t)} />;
  }

  return (
    <div className="w-full h-full flex flex-col md:flex-row bg-bg-canvas text-on-surface">
      {/* Skip link for a11y */}
      <a 
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-btn-red-cta text-white p-2 z-[100] rounded" 
        href="#main-content"
      >
        Bỏ qua tới nội dung chính
      </a>

      {/* Left Sidebar Layout component */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} userProfile={userProfile} />

      {/* Main Content Area */}
      <main 
        id="main-content" 
        className="md:ml-sidebar-width flex-1 flex flex-col h-[calc(100vh-60px)] md:h-full bg-bg-frame relative w-full overflow-hidden"
      >
        {/* Top App Bar component */}
        <Topbar lastUpdated={lastUpdated} userProfile={userProfile} onProfileClick={() => setActiveTab('settings')} />

        {/* Tab Routing Manager */}
        {activeTab === 'dashboard' && (
          <DashboardPage 
            isRefreshing={isRefreshing}
            handleReload={handleReload}
            userEmail={userProfile?.email || null}
          />
        )}
        
        {activeTab === 'gold' && (
          <GoldPage 
            userEmail={userProfile?.email || null} 
            onBackToDashboard={() => setActiveTab('dashboard')} 
          />
        )}
        
        {activeTab === 'cash' && (
          <CashPage 
            userEmail={userProfile?.email || null} 
            onBackToDashboard={() => setActiveTab('dashboard')} 
          />
        )}
        
        {activeTab === 'settings' && (
          <SettingsPage 
            userProfile={userProfile}
            onProfileUpdate={async () => {
              try {
                const profile = await authApi.getProfile();
                setUserProfile(profile);
              } catch (e) {
                console.error(e);
              }
            }}
            onBackToDashboard={() => setActiveTab('dashboard')} 
            onLogout={handleLogout}
          />
        )}
      </main>
    </div>
  );
}
