

interface TopbarProps {
  lastUpdated: string;
  onProfileClick?: () => void;
}

export default function Topbar({ lastUpdated, onProfileClick }: TopbarProps) {
  return (
    <header 
      className="h-header-height w-full sticky top-0 z-40 border-b flex justify-between items-center px-4 md:px-canvas-padding shadow-sm shrink-0" 
      style={{
        backdropFilter: 'blur(12px)',
        backgroundColor: 'rgba(24, 28, 29, 0.85)',
        borderBottom: '1px solid rgb(69, 71, 74)'
      }}
    >
      <div className="flex items-center gap-3">
        {/* Mobile User Profile Circle */}
        <button 
          onClick={onProfileClick}
          aria-label="Thông tin người dùng"
          className="md:hidden w-8 h-8 rounded-full flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-transform"
          style={{
            background: 'radial-gradient(circle at 30% 30%, rgb(255, 250, 205) 0%, rgb(212, 175, 55) 60%, rgb(170, 124, 17) 100%)',
            boxShadow: 'rgba(0, 0, 0, 0.3) 0px 2px 4px, rgba(255, 255, 255, 0.4) 0px 1px 1px inset'
          }}
        >
          <span aria-hidden="true" className="material-symbols-outlined text-bg-canvas text-[18px]">person</span>
        </button>
        <h1 className="font-headline-dashboard text-on-surface truncate">Bảng điều khiển</h1>
      </div>
      <div className="flex items-center gap-2 md:gap-6">
        {/* Status Pills */}
        <div className="flex flex-col md:flex-row items-end md:items-center gap-1 md:gap-3">
          <div className="flex items-center gap-2 bg-surface-container-highest border border-outline-variant/20 px-2 md:px-3 py-1 rounded-full whitespace-nowrap">
            <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-[#10B981] animate-pulse"></div>
            <span className="font-metric-badge text-on-surface-variant text-[9px] md:text-[11px]">Trực tuyến</span>
          </div>
          <div className="bg-surface-container-highest px-2 md:px-3 py-1 rounded-full whitespace-nowrap">
            <span className="font-metric-badge text-on-surface-variant text-[9px] sm:text-[11px]">Cập nhật: {lastUpdated}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
