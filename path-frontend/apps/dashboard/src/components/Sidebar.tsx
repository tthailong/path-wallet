

interface SidebarProps {
  activeTab: 'dashboard' | 'gold' | 'cash' | 'settings';
  setActiveTab: (tab: 'dashboard' | 'gold' | 'cash' | 'settings') => void;
}

export default function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  return (
    <nav 
      aria-label="Điều hướng chính" 
      className="w-full md:w-sidebar-width h-auto md:h-full fixed bottom-0 md:bottom-auto md:left-0 border-t md:border-t-0 md:border-r border-white/10 shadow-xl bg-gradient-to-b from-secondary-container to-sidebar-red-end flex md:flex-col py-2 md:py-gutter z-50 order-last md:order-first" 
      style={{
        background: 'linear-gradient(165deg, rgb(74, 0, 0) 0%, rgb(42, 0, 0) 35%, rgb(26, 0, 0) 100%), linear-gradient(45deg, transparent 45%, rgba(255, 255, 255, 0.05) 50%, transparent 55%)',
        backgroundBlendMode: 'overlay',
        backdropFilter: 'blur(12px)',
        boxShadow: 'rgba(255, 255, 255, 0.15) -1px 0px 0px 0px inset, rgba(255, 255, 255, 0.2) 1px 1px 2px inset, rgba(0, 0, 0, 0.5) 10px 0px 30px'
      }}
    >
      <div className="hidden md:block absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-white/10 to-transparent pointer-events-none rounded-t-xl" />
      
      {/* Brand Header */}
      <header className="hidden md:flex flex-col items-center justify-center h-[160px] mb-4 shadow-lg shrink-0">
        <div 
          className="w-[72px] h-[72px] rounded-full bg-gold-gradient flex items-center justify-center mb-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]" 
          style={{
            background: 'radial-gradient(circle at 30% 30%, rgb(255, 250, 205) 0%, rgb(212, 175, 55) 50%, rgb(170, 124, 17) 100%)',
            boxShadow: 'rgba(212, 175, 55, 0.4) 0px 0px 15px, rgba(255, 255, 255, 0.4) 0px 1px 1px inset'
          }}
        >
          <span aria-hidden="true" className="font-brand-display text-bg-canvas text-4xl font-bold">P</span>
        </div>
        <div className="font-brand-display tracking-wider text-2xl text-transparent bg-clip-text bg-gradient-to-b from-[#D4AF37] via-[#FFFACD] to-[#AA7C11] font-black">PATH</div>
        <p className="font-brand-tagline text-deep-gold uppercase font-semibold text-center text-[10px]">Persist, Ambition, Try, Hope</p>
      </header>

      {/* Navigation Links */}
      <div className="flex-1 px-2 md:px-3 flex flex-row md:flex-col justify-around md:justify-start md:space-y-2 overflow-x-auto md:overflow-y-auto custom-scrollbar drop-shadow-md pb-safe">
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col md:flex-row items-center gap-1 md:gap-3 px-2 md:px-4 py-2 rounded-lg font-bold transition-[background-color,border-color,opacity] duration-100 min-w-[70px] text-center md:text-left ${
            activeTab === 'dashboard' 
              ? 'bg-white/10 backdrop-blur-md border border-white/20 text-white' 
              : 'text-on-surface-variant opacity-85 hover:opacity-100 hover:bg-white/5 border border-transparent'
          }`}
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[20px] md:text-[18px]">monitoring</span>
          <span className="font-label-ui text-[10px] md:text-[13px] leading-tight">Bảng điều khiển</span>
        </button>
        
        <button 
          onClick={() => setActiveTab('gold')}
          className={`flex flex-col md:flex-row items-center gap-1 md:gap-3 px-2 md:px-4 py-2 rounded-lg font-bold transition-[background-color,border-color,opacity] duration-100 min-w-[70px] text-center md:text-left ${
            activeTab === 'gold' 
              ? 'bg-white/10 backdrop-blur-md border border-white/20 text-white' 
              : 'text-on-surface-variant opacity-85 hover:opacity-100 hover:bg-white/5 border border-transparent'
          }`}
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[20px] md:text-[18px]">payments</span>
          <span className="font-label-ui text-[10px] md:text-[13px] leading-tight">Tài sản Vàng</span>
        </button>
        
        <button 
          onClick={() => setActiveTab('cash')}
          className={`flex flex-col md:flex-row items-center gap-1 md:gap-3 px-2 md:px-4 py-2 rounded-lg font-bold transition-[background-color,border-color,opacity] duration-100 min-w-[70px] text-center md:text-left ${
            activeTab === 'cash' 
              ? 'bg-white/10 backdrop-blur-md border border-white/20 text-white' 
              : 'text-on-surface-variant opacity-85 hover:opacity-100 hover:bg-white/5 border border-transparent'
          }`}
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[20px] md:text-[18px]">account_balance_wallet</span>
          <span className="font-label-ui text-[10px] md:text-[13px] leading-tight">Tiền mặt</span>
        </button>

        <div className="hidden md:block mt-4 border-t border-white/10 pt-4 space-y-2">
          <button 
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg font-bold transition-[background-color,border-color,opacity] duration-100 text-left ${
              activeTab === 'settings' 
                ? 'bg-white/10 backdrop-blur-md border border-white/20 text-white' 
                : 'text-on-surface-variant opacity-85 hover:opacity-100 hover:bg-white/5 border border-transparent'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[18px]">settings</span>
            <span className="font-label-ui text-[13px]">Cài đặt</span>
          </button>
        </div>
      </div>

      {/* User Profile Footer */}
      <div className="hidden md:block mt-auto px-4 pb-2 shrink-0">
        <div className="flex items-center gap-3 bg-white/5 backdrop-blur-md p-3 rounded-lg border border-white/15 shadow-lg">
          <div 
            className="w-9 h-9 rounded-full bg-gold-gradient flex items-center justify-center shrink-0" 
            style={{
              background: 'radial-gradient(circle at 30% 30%, rgb(255, 250, 205) 0%, rgb(212, 175, 55) 60%, rgb(170, 124, 17) 100%)',
              boxShadow: 'rgba(0, 0, 0, 0.3) 0px 4px 6px -1px, rgba(255, 255, 255, 0.4) 0px 1px 1px inset'
            }}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-bg-canvas text-[20px]">person</span>
          </div>
          <div className="min-w-0">
            <p className="font-block-header text-[13px] text-white truncate">Admin Path</p>
            <p className="font-label-ui text-[11px] text-on-surface-variant truncate">Quản lý</p>
          </div>
        </div>
      </div>
    </nav>
  );
}
