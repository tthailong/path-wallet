

interface TopbarProps {
  lastUpdated: string;
}

export default function Topbar({ lastUpdated }: TopbarProps) {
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
        {/* Mobile Brand Logo */}
        <div className="md:hidden w-8 h-8 rounded-full bg-gold-gradient flex items-center justify-center shadow-sm">
          <span aria-hidden="true" className="font-brand-display text-bg-canvas text-sm font-bold">P</span>
        </div>
        <h1 className="font-headline-dashboard text-on-surface truncate">Bảng điều khiển</h1>
      </div>
      <div className="flex items-center gap-2 md:gap-6">
        {/* Status Pills */}
        <div className="flex flex-col md:flex-row items-end md:items-center gap-1 md:gap-3">
          <div className="flex items-center gap-2 bg-surface-container-highest border border-outline-variant/20 px-2 md:px-3 py-1 rounded-full whitespace-nowrap">
            <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-[#10B981] animate-pulse"></div>
            <span className="font-metric-badge text-on-surface-variant text-[9px] md:text-[11px]">Trực tuyến</span>
          </div>
          <div className="bg-surface-container-highest px-2 md:px-3 py-1 rounded-full hidden sm:block whitespace-nowrap">
            <span className="font-metric-badge text-on-surface-variant text-[11px]">Cập nhật: {lastUpdated}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
