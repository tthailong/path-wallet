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

  // Fetch user profile on token change
  useEffect(() => {
    if (!token) {
      setUserProfile(null);
      return;
    }

    async function fetchProfile() {
      try {
        const profile = await authApi.getProfile();
        setUserProfile(profile);
      } catch (e: any) {
        console.error("Failed to fetch user profile", e);
        if (e.response) {
          localStorage.removeItem('path_token');
          setToken(null);
          setUserProfile(null);
        }
      }
    }
    fetchProfile();
  }, [token]);

  // Syncing with backend API where possible
  useEffect(() => {
    if (!token) return;

    async function loadBackendData() {
      try {
        const val = await walletApi.getValuation();
        if (val) {
          const now = new Date();
          const pad = (n: number) => n.toString().padStart(2, '0');
          setLastUpdated(`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} ${pad(now.getDate())}/${pad(now.getMonth()+1)}/${now.getFullYear()}`);
        }
      } catch (e: any) {
        console.log("Backend offline or connection failed. Operating in standalone demo mode.");
        if (e.response?.status === 401) {
          localStorage.removeItem('path_token');
          setToken(null);
        }
      }
    }
    loadBackendData();
    const interval = setInterval(loadBackendData, 30000);
    return () => clearInterval(interval);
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
