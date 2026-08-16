import React, { useState, useEffect } from 'react';
import { walletApi } from 'shared-api';
import { CurrencyType } from 'shared-types';

interface BlockConfig {
  id: string;
  title: string;
  category: 'Vàng SJC' | 'Vàng PNJ' | 'Tiền mặt' | 'Ngoại tệ';
  currency: CurrencyType;
  trend: string;
  trendDirection: 'up' | 'down';
  label: string;
  value: string;
  sparklinePoints: number[];
  isWide?: boolean;
  isPLTrend?: boolean;
  colSpan?: number;
  rowSpan?: number;
  scrapeTargetUrl?: string | null;
  customSelector?: string | null;
}

export default function App() {
  // Navigation active tab (Sidebar tabs)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'gold' | 'cash' | 'settings'>('dashboard');

  // Board catalog selection tabs (Top bar categories)
  const [catalogTab, setCatalogTab] = useState<'Tất cả' | 'Vàng SJC' | 'Vàng PNJ' | 'Tiền mặt' | 'Ngoại tệ'>('Tất cả');

  // Layout mode state
  const [editMode, setEditMode] = useState<boolean>(false);
  const [sizePreset, setSizePreset] = useState<'small' | 'large'>('small');
  
  // Searching and filtering
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Add block modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [newBlockTitle, setNewBlockTitle] = useState<string>('');
  const [newBlockCategory, setNewBlockCategory] = useState<'Vàng SJC' | 'Vàng PNJ' | 'Tiền mặt' | 'Ngoại tệ'>('Vàng SJC');
  const [newBlockCurrency, setNewBlockCurrency] = useState<CurrencyType>('VND');
  const [newBlockUrl, setNewBlockUrl] = useState<string>('');
  const [newBlockSelector, setNewBlockSelector] = useState<string>('');

  // Resizing state
  const [resizingId, setResizingId] = useState<string | null>(null);
  const [resizeStart, setResizeStart] = useState<{ x: number; y: number; colSpan: number; rowSpan: number } | null>(null);

  // Available catalog of blocks
  const [catalogBlocks, setCatalogBlocks] = useState<BlockConfig[]>([
    {
      id: 'block-sjc-luong',
      title: 'Vàng SJC (lượng)',
      category: 'Vàng SJC',
      currency: 'VND',
      trend: '+12.4%',
      trendDirection: 'up',
      label: 'Giá trực tiếp:',
      value: '85,500,000 VND',
      sparklinePoints: [80, 75, 85, 60, 65, 40, 45, 20, 10],
      colSpan: 8,
      rowSpan: 2,
    },
    {
      id: 'block-sjc-chi',
      title: 'Vàng SJC (chỉ)',
      category: 'Vàng SJC',
      currency: 'VND',
      trend: '+12.1%',
      trendDirection: 'up',
      label: 'Giá trực tiếp:',
      value: '8,550,000 VND',
      sparklinePoints: [78, 70, 80, 65, 50, 42, 30, 20],
      colSpan: 4,
      rowSpan: 1,
    },
    {
      id: 'block-pnj-luong',
      title: 'Vàng PNJ (lượng)',
      category: 'Vàng PNJ',
      currency: 'VND',
      trend: '+8.4%',
      trendDirection: 'up',
      label: 'Giá trực tiếp:',
      value: '78,200,000 VND',
      sparklinePoints: [82, 80, 75, 60, 55, 45, 38, 30],
      colSpan: 4,
      rowSpan: 1,
    },
    {
      id: 'block-pnj-nhan',
      title: 'Vàng PNJ Nhẫn',
      category: 'Vàng PNJ',
      currency: 'VND',
      trend: '+9.2%',
      trendDirection: 'up',
      label: 'Giá trực tiếp:',
      value: '7,820,000 VND',
      sparklinePoints: [80, 78, 72, 60, 50, 40, 32, 28],
      colSpan: 4,
      rowSpan: 1,
    },
    {
      id: 'block-cash-vnd',
      title: 'Tiền mặt VND',
      category: 'Tiền mặt',
      currency: 'VND',
      trend: '+5.2%',
      trendDirection: 'up',
      label: 'Tổng cộng:',
      value: '250,000,000 VND',
      sparklinePoints: [80, 75, 85, 60, 65, 40, 45, 20, 10],
      colSpan: 4,
      rowSpan: 1,
    },
    {
      id: 'block-cash-usd',
      title: 'Tiền mặt USD',
      category: 'Tiền mặt',
      currency: 'USD',
      trend: '+3.1%',
      trendDirection: 'up',
      label: 'Tổng cộng:',
      value: '10,000 USD',
      sparklinePoints: [60, 62, 58, 65, 70, 75, 78, 80],
      colSpan: 4,
      rowSpan: 1,
    },
    {
      id: 'block-usd-holding',
      title: 'Nắm giữ USD',
      category: 'Ngoại tệ',
      currency: 'USD',
      trend: '+2.1%',
      trendDirection: 'up',
      label: 'Tỷ giá mua:',
      value: '25,400 VND',
      sparklinePoints: [90, 85, 88, 80, 75, 70, 65, 60],
      colSpan: 4,
      rowSpan: 2,
    },
    {
      id: 'block-eur-holding',
      title: 'Nắm giữ EUR',
      category: 'Ngoại tệ',
      currency: 'EUR',
      trend: '+1.5%',
      trendDirection: 'up',
      label: 'Tỷ giá mua:',
      value: '27,600 VND',
      sparklinePoints: [85, 80, 78, 70, 68, 62, 58, 55],
      colSpan: 4,
      rowSpan: 1,
    },
    {
      id: 'block-pl-trend',
      title: 'Xu hướng P/L',
      category: 'Tiền mặt',
      currency: 'VND',
      trend: '-1.5%',
      trendDirection: 'down',
      label: 'Loại tài sản:',
      value: 'Tiền mặt VND',
      sparklinePoints: [20, 40, 30, 60, 80],
      colSpan: 4,
      rowSpan: 1,
      isPLTrend: true,
    }
  ]);

  // Selected board item in the catalog list
  const [selectedCatalogBlock, setSelectedCatalogBlock] = useState<BlockConfig>(catalogBlocks[0]);

  // Dashboard blocks currently active (added to canvas)
  const [activeBlocks, setActiveBlocks] = useState<BlockConfig[]>([
    catalogBlocks[0], // SJC Lượng
    catalogBlocks[4], // Cash VND
    catalogBlocks[6], // USD Holding
    catalogBlocks[8], // P/L Trend
  ]);

  const [lastUpdated, setLastUpdated] = useState<string>('13:11:39 04/08/2026');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Syncing with backend API where possible
  useEffect(() => {
    async function loadBackendData() {
      try {
        const val = await walletApi.getValuation();
        if (val) {
          const now = new Date();
          const pad = (n: number) => n.toString().padStart(2, '0');
          setLastUpdated(`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} ${pad(now.getDate())}/${pad(now.getMonth()+1)}/${now.getFullYear()}`);
        }
      } catch (e) {
        console.log("Backend offline or connection failed. Operating in standalone demo mode.");
      }
    }
    loadBackendData();
    const interval = setInterval(loadBackendData, 30000);
    return () => clearInterval(interval);
  }, []);

  // Filter catalog items shown below tabs based on active catalog tab
  const filteredCatalog = catalogBlocks.filter(b => {
    if (catalogTab === 'Tất cả') return true;
    return b.category === catalogTab;
  });

  // Filter active blocks rendered in the grid canvas based on search input
  const filteredActiveBlocks = activeBlocks.filter(b => 
    b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.value.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Checks if a catalog block is currently active (added to dashboard)
  const isBlockActive = (id: string) => {
    return activeBlocks.some(b => b.id === id);
  };

  // Action: Add selected block to the dashboard
  const handleAddSelectedBlock = () => {
    if (!selectedCatalogBlock) return;
    if (isBlockActive(selectedCatalogBlock.id)) {
      alert('Khối này đã được thêm vào bảng điều khiển rồi.');
      return;
    }

    // Determine default spans based on preset size selection
    const defaultCol = sizePreset === 'large' ? 8 : 4;
    const defaultRow = sizePreset === 'large' ? 2 : 1;

    const blockToAdd: BlockConfig = {
      ...selectedCatalogBlock,
      colSpan: defaultCol,
      rowSpan: defaultRow
    };

    setActiveBlocks([...activeBlocks, blockToAdd]);
  };

  // Action: Remove selected block from the dashboard (uncheck it)
  const handleRemoveSelectedBlock = () => {
    if (!selectedCatalogBlock) return;
    if (!isBlockActive(selectedCatalogBlock.id)) {
      alert('Khối này hiện chưa được thêm vào bảng điều khiển.');
      return;
    }
    setActiveBlocks(activeBlocks.filter(b => b.id !== selectedCatalogBlock.id));
  };

  // Action: Add a completely new custom block to the catalog and select it
  const handleCreateCustomBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlockTitle.trim()) return;

    const customId = `block-custom-${Date.now()}`;
    const newBlock: BlockConfig = {
      id: customId,
      title: newBlockTitle,
      category: newBlockCategory,
      currency: newBlockCurrency,
      trend: '+0.0%',
      trendDirection: 'up',
      label: 'Giá trị:',
      value: `0 ${newBlockCurrency}`,
      sparklinePoints: [50, 50, 50, 50, 50, 50, 50],
      colSpan: sizePreset === 'large' ? 8 : 4,
      rowSpan: sizePreset === 'large' ? 2 : 1,
      scrapeTargetUrl: newBlockUrl || null,
      customSelector: newBlockSelector || null
    };

    // Add to catalog
    setCatalogBlocks([...catalogBlocks, newBlock]);
    // Automatically set as active selected item
    setSelectedCatalogBlock(newBlock);
    setIsAddModalOpen(false);
    
    // Reset inputs
    setNewBlockTitle('');
    setNewBlockUrl('');
    setNewBlockSelector('');
  };

  // Action: Simulate pricing reload
  const handleReload = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      const now = new Date();
      const pad = (n: number) => n.toString().padStart(2, '0');
      setLastUpdated(`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} ${pad(now.getDate())}/${pad(now.getMonth()+1)}/${now.getFullYear()}`);
    }, 1200);
  };

  // Resizing mouse handlers
  const handleResizeStart = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();

    const targetBlock = activeBlocks.find(b => b.id === id);
    if (!targetBlock) return;

    setResizingId(id);
    setResizeStart({
      x: e.clientX,
      y: e.clientY,
      colSpan: targetBlock.colSpan || 4,
      rowSpan: targetBlock.rowSpan || 1
    });
  };

  useEffect(() => {
    if (!resizingId || !resizeStart) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - resizeStart.x;
      const dy = e.clientY - resizeStart.y;

      // Snapping step parameters in pixels
      const colStep = 70;
      const rowStep = 90;

      const newColSpan = Math.max(2, Math.min(12, resizeStart.colSpan + Math.round(dx / colStep)));
      const newRowSpan = Math.max(1, Math.min(4, resizeStart.rowSpan + Math.round(dy / rowStep)));

      setActiveBlocks(prevBlocks =>
        prevBlocks.map(b => (b.id === resizingId ? { ...b, colSpan: newColSpan, rowSpan: newRowSpan } : b))
      );
    };

    const handleMouseUp = () => {
      setResizingId(null);
      setResizeStart(null);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizingId, resizeStart]);

  return (
    <div className="w-full h-full flex flex-col md:flex-row bg-bg-canvas text-on-surface">
      {/* Skip link for a11y */}
      <a 
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-btn-red-cta text-white p-2 z-[100] rounded" 
        href="#main-content"
      >
        Bỏ qua tới nội dung chính
      </a>

      {/* Left Sidebar */}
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

      {/* Main Content Area */}
      <main 
        id="main-content" 
        className="md:ml-sidebar-width flex-1 flex flex-col h-[calc(100vh-60px)] md:h-full bg-bg-frame relative w-full overflow-hidden"
      >
        {/* Top App Bar */}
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

        {/* Dashboard View */}
        {activeTab === 'dashboard' && (
          <div className="flex-1 overflow-y-auto p-4 md:p-canvas-padding custom-scrollbar relative flex flex-col">
            {/* WebGL Background Gradient Hint */}
            <div 
              aria-hidden="true" 
              className="absolute inset-0 opacity-10 pointer-events-none mix-blend-screen" 
              style={{ background: 'radial-gradient(circle at top right, rgba(212, 175, 55, 0.1), transparent 50%)' }} 
            />

            {/* Controls Toolbar (Search and Sửa/Khóa/Làm Mới) */}
            <section 
              aria-label="Công cụ điều khiển" 
              className="mb-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 glass-panel p-2 md:p-3 rounded-lg shadow-lg md:px-4 z-10"
            >
              {/* Search Bar - Kept on left */}
              <div className="relative flex-1 group max-w-lg">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px] group-focus-within:text-metallic-gold transition-colors">search</span>
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm tài sản..." 
                  className="w-full bg-white/5 backdrop-blur-md border border-white/10 rounded-lg pl-10 pr-4 py-1.5 text-white font-metric-primary text-[13px] placeholder:text-on-surface-variant/50 outline-none transition-all focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold/50 shadow-[inset_0_1px_2px_rgba(255,255,255,0.05)]" 
                  aria-label="Tìm kiếm tài sản" 
                />
              </div>

              {/* Action and Layout Controls Row */}
              <div className="flex flex-wrap items-center gap-2 justify-end">
                {/* Large/Small presets for addition sizing */}
                <div aria-label="Kích thước lưới" className="flex bg-black/40 rounded-lg p-1 border border-white/5 bg-surface-container-low" role="radiogroup">
                  <button 
                    aria-checked={sizePreset === 'small'} 
                    onClick={() => setSizePreset('small')}
                    className={`px-3 py-1 rounded-md text-[10px] md:text-[11px] font-bold transition-all ${
                      sizePreset === 'small' ? 'bg-gold-gradient text-bg-canvas shadow-sm' : 'text-on-surface-variant hover:text-white'
                    }`} 
                    role="radio"
                  >
                    Nhỏ
                  </button>
                  <button 
                    aria-checked={sizePreset === 'large'} 
                    onClick={() => setSizePreset('large')}
                    className={`px-3 py-1 rounded-md text-[10px] md:text-[11px] font-bold transition-all ${
                      sizePreset === 'large' ? 'bg-gold-gradient text-bg-canvas shadow-sm' : 'text-on-surface-variant hover:text-white'
                    }`} 
                    role="radio"
                  >
                    Lớn
                  </button>
                </div>

                {/* Add Catalog Block Button */}
                <button 
                  onClick={handleAddSelectedBlock}
                  className="bg-[#1E2023] border border-white/10 hover:bg-white/5 text-white px-3 py-1.5 rounded font-bold text-[11px] md:text-[12px] transition-all flex items-center gap-1.5 shadow-md"
                >
                  <span className="material-symbols-outlined text-sm">visibility</span>
                  Hiện thẻ
                </button>

                {/* Delete Catalog Block Button */}
                <button 
                  onClick={handleRemoveSelectedBlock}
                  className="bg-[#1E2023] border border-white/10 hover:bg-white/5 text-white px-3 py-1.5 rounded font-bold text-[11px] md:text-[12px] transition-all flex items-center gap-1.5 shadow-md"
                >
                  <span className="material-symbols-outlined text-sm">visibility_off</span>
                  Ẩn thẻ
                </button>

                {/* Reload Button */}
                <button 
                  onClick={handleReload}
                  className={`bg-[#1E2023] border border-white/10 text-white px-3 py-1.5 rounded hover:bg-white/5 transition-all flex items-center justify-center ${
                    isRefreshing ? 'animate-spin' : ''
                  }`}
                  title="Làm mới giá trực tiếp"
                >
                  <span className="material-symbols-outlined text-[16px] md:text-[18px]">refresh</span>
                </button>

                {/* Edit Layout Mode toggle */}
                <button 
                  onClick={() => setEditMode(!editMode)}
                  className={`flex items-center gap-1.5 border px-3 py-1.5 rounded font-bold text-[11px] md:text-[12px] transition-colors ${
                    editMode 
                      ? 'bg-gold-gradient text-bg-canvas border-metallic-gold shadow-md' 
                      : 'bg-[#1E2023] border-white/10 text-white hover:bg-white/5'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">settings</span>
                  <span>{editMode ? 'Đang chỉnh sửa' : 'Chỉnh sửa'}</span>
                </button>

                {/* Create Completely New block modal button */}
                <button 
                  onClick={() => setIsAddModalOpen(true)}
                  className="bg-gradient-to-br from-[#8B0000] via-[#4F0000] to-[#200000] border border-[#8B0000]/40 hover:from-[#A00000] hover:to-[#300000] px-3 py-1.5 rounded font-bold text-[11px] md:text-[12px] transition-all shadow-[inset_0_1px_1px_rgba(255,255,255,0.1),_0_4px_6px_rgba(0,0,0,0.4)] flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-sm text-transparent bg-clip-text bg-gold-gradient">create_new_folder</span>
                  <span className="text-transparent bg-clip-text bg-gold-gradient">Tạo mới</span>
                </button>
              </div>
            </section>

            {/* Sub-selector Board Tabs Row */}
            <div className="mb-4 z-10">
              <div className="flex border-b border-white/10 overflow-x-auto custom-scrollbar gap-1">
                {(['Tất cả', 'Vàng SJC', 'Vàng PNJ', 'Tiền mặt', 'Ngoại tệ'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setCatalogTab(tab)}
                    className={`px-4 py-2 border-b-2 font-block-header text-[12px] md:text-[13px] whitespace-nowrap transition-all ${
                      catalogTab === tab 
                        ? 'border-metallic-gold font-bold' 
                        : 'border-transparent text-on-surface-variant opacity-75 hover:opacity-100 hover:border-white/10'
                    }`}
                  >
                    {catalogTab === tab ? (
                      <span className="text-transparent bg-clip-text bg-gold-gradient">
                        {tab}
                      </span>
                    ) : (
                      tab
                    )}
                  </button>
                ))}
              </div>

              {/* Sub-list of specific board configurations in that category */}
              <div className="flex flex-wrap gap-2 py-3 px-1 bg-white/5 rounded-b-lg border-x border-b border-white/5">
                {filteredCatalog.map(item => {
                  const active = isBlockActive(item.id);
                  const selected = selectedCatalogBlock?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedCatalogBlock(item)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all relative ${
                        selected 
                          ? 'bg-gold-gradient text-bg-canvas border-metallic-gold shadow-lg scale-105 z-10' 
                          : 'bg-black/60 border-white/10 text-on-surface-variant hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${active ? 'bg-emerald-400' : 'bg-white/20'}`} />
                      <span>{item.title}</span>
                      {active && <span className="text-[10px] opacity-75">(Bảng)</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Widget Grid Canvas */}
            <div 
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 md:gap-4 auto-rows-[minmax(140px,auto)] relative z-10"
              style={{ contentVisibility: 'auto' }}
            >
              {filteredActiveBlocks.map((block) => (
                <article 
                  key={block.id}
                  className="rounded-xl metal-panel p-block-padding flex flex-col relative overflow-hidden group select-none"
                  style={{
                    gridColumn: `span ${block.colSpan || 4}`,
                    gridRow: `span ${block.rowSpan || 1}`,
                    // Snap resizing layout style
                    transition: resizingId === block.id ? 'none' : 'all 0.15s ease-out',
                    background: block.isPLTrend ? 'linear-gradient(135deg, rgba(43, 45, 49, 0.7) 0%, rgba(72, 75, 82, 0.5) 50%, rgba(30, 32, 35, 0.7) 100%)' : undefined,
                    backdropFilter: block.isPLTrend ? 'blur(12px)' : undefined,
                    border: block.isPLTrend ? '1px solid rgba(255, 255, 255, 0.15)' : undefined,
                    boxShadow: block.isPLTrend ? 'rgba(255, 255, 255, 0.3) 0px 1px 2px inset, rgba(0, 0, 0, 0.8) 0px 8px 16px' : undefined
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                  
                  <div className="flex justify-between items-start mb-2 relative z-10">
                    <h3 className="font-block-header text-white drop-shadow-md m-0">{block.title}</h3>
                    <div className="flex items-center gap-2">
                      <span 
                        aria-label={`Xu hướng ${block.trend}`} 
                        className={`font-metric-badge px-2 py-0.5 rounded-sm shadow-sm backdrop-blur-sm border ${
                          block.trendDirection === 'up' 
                            ? 'text-trend-up bg-black/40 border-trend-up/20' 
                            : 'text-trend-down bg-black/40 border-trend-down/20'
                        }`}
                      >
                        {block.trend}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-2 mb-4 relative z-10 flex-wrap">
                    <span className="font-label-ui text-[#94A3B8] drop-shadow-sm">{block.label}</span>
                    <span className={`font-metric-primary drop-shadow-md shadow-black/50 ${
                      block.trendDirection === 'up' ? 'text-trend-up text-lg md:text-xl' : 'text-white text-base md:text-lg'
                    }`}>
                      {block.value}
                    </span>
                  </div>

                  {/* Sparkline */}
                  <div aria-hidden="true" className="flex-1 relative w-full h-full min-h-[50px] z-10">
                    <svg className="w-full h-full" preserveAspectRatio="none" style={{
                      filter: block.trendDirection === 'up' 
                        ? 'drop-shadow(0 0 6px rgba(226, 232, 240, 0.6))' 
                        : 'drop-shadow(0 0 6px rgba(239, 68, 68, 0.4))'
                    }} viewBox="0 0 400 100">
                      <defs>
                        <linearGradient id={`gradient-${block.id}`} x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor={block.trendDirection === 'up' ? 'rgba(226, 232, 240, 0.3)' : 'rgba(239, 68, 68, 0.3)'} />
                          <stop offset="100%" stopColor={block.trendDirection === 'up' ? 'rgba(226, 232, 240, 0)' : 'rgba(239, 68, 68, 0)'} />
                        </linearGradient>
                      </defs>
                      <line stroke="rgba(255,255,255,0.05)" strokeDasharray="4" x1="0" x2="400" y1="25" y2="25" />
                      <line stroke="rgba(255,255,255,0.05)" strokeDasharray="4" x1="0" x2="400" y1="50" y2="50" />
                      <line stroke="rgba(255,255,255,0.05)" strokeDasharray="4" x1="0" x2="400" y1="75" y2="75" />
                      
                      <path 
                        d={
                          block.sparklinePoints.length === 5 
                            ? "M0,20 L100,40 L200,30 L300,60 L400,80" 
                            : "M0,80 L50,75 L100,85 L150,60 L200,65 L250,40 L300,45 L350,20 L400,10"
                        } 
                        fill={`url(#gradient-${block.id})`}
                        stroke={block.trendDirection === 'up' ? '#E2E8F0' : '#EF4444'} 
                        strokeWidth="2.5" 
                      />
                    </svg>
                  </div>
                  
                  {/* Resizing Handle - Thick White corner shape (Grip) active only in Edit Layout Mode */}
                  {editMode ? (
                    <div 
                      className="absolute bottom-[3px] right-[3px] w-[18px] h-[18px] border-r-[4px] border-b-[4px] border-white cursor-se-resize rounded-br-md opacity-90 transition-all hover:scale-110 active:scale-95" 
                      style={{ 
                        borderRightColor: '#e0e3e4', 
                        borderBottomColor: '#e0e3e4',
                        boxShadow: '0 0 4px rgba(0,0,0,0.5)'
                      }}
                      onMouseDown={(e) => handleResizeStart(e, block.id)}
                      title="Kéo để chỉnh kích thước"
                    />
                  ) : null}
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Empty States for Other Sidebar Navigation Categories */}
        {activeTab !== 'dashboard' && (
          <div className="flex-1 p-4 md:p-canvas-padding flex items-center justify-center">
            <div className="metal-panel p-8 rounded-xl max-w-lg text-center">
              <h2 className="font-brand-display text-transparent bg-clip-text bg-gradient-to-b from-[#D4AF37] to-[#AA7C11] mb-4">
                {activeTab === 'gold' && 'Quản lý Tài sản Vàng'}
                {activeTab === 'cash' && 'Danh mục Tiền mặt'}
                {activeTab === 'settings' && 'Thiết lập Hệ thống'}
              </h2>
              <p className="text-on-surface-variant text-[13px] font-block-header mb-6">
                Mục này đang phát triển. Bạn có thể sử dụng các chức năng quản lý, biểu đồ, và kết nối Web Scraper trực tiếp thông qua Bảng điều khiển chính.
              </p>
              <button 
                onClick={() => setActiveTab('dashboard')}
                className="bg-gold-gradient text-bg-canvas font-bold text-xs px-6 py-2 rounded shadow-md hover:brightness-110 transition-all"
              >
                Quay lại Bảng điều khiển
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Add New Custom Block Dialog */}
      {isAddModalOpen && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div className="metal-panel w-full max-w-md p-6 rounded-xl relative shadow-2xl">
            <h2 id="modal-title" className="font-headline-dashboard text-white mb-4">Tạo khối mới trong danh mục</h2>
            <form onSubmit={handleCreateCustomBlock} className="space-y-4">
              <div className="space-y-1">
                <label className="font-label-ui text-[#94A3B8] block" htmlFor="new-title">Tên khối</label>
                <input 
                  id="new-title"
                  type="text" 
                  required
                  value={newBlockTitle}
                  onChange={(e) => setNewBlockTitle(e.target.value)}
                  placeholder="Ví dụ: Vàng DOJI" 
                  className="w-full bg-black/60 border border-white/10 rounded-md px-3 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-label-ui text-[#94A3B8] block" htmlFor="new-category">Danh mục</label>
                <select 
                  id="new-category"
                  value={newBlockCategory}
                  onChange={(e) => setNewBlockCategory(e.target.value as any)}
                  className="w-full bg-black/60 border border-white/10 rounded-md px-3 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
                >
                  <option value="Vàng SJC">Vàng SJC</option>
                  <option value="Vàng PNJ">Vàng PNJ</option>
                  <option value="Tiền mặt">Tiền mặt</option>
                  <option value="Ngoại tệ">Ngoại tệ</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-label-ui text-[#94A3B8] block" htmlFor="new-currency">Tiền tệ</label>
                <select 
                  id="new-currency"
                  value={newBlockCurrency}
                  onChange={(e) => setNewBlockCurrency(e.target.value as CurrencyType)}
                  className="w-full bg-black/60 border border-white/10 rounded-md px-3 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
                >
                  <option value="VND">VND</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GOLD_TAEL">Lượng Vàng</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-label-ui text-[#94A3B8] block" htmlFor="new-url">URL nguồn (Tùy chọn)</label>
                <input 
                  id="new-url"
                  type="url" 
                  value={newBlockUrl}
                  onChange={(e) => setNewBlockUrl(e.target.value)}
                  placeholder="https://example.com/rates" 
                  className="w-full bg-black/60 border border-white/10 rounded-md px-3 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-label-ui text-[#94A3B8] block" htmlFor="new-selector">CSS Selector (Tùy chọn)</label>
                <input 
                  id="new-selector"
                  type="text" 
                  value={newBlockSelector}
                  onChange={(e) => setNewBlockSelector(e.target.value)}
                  placeholder="#price-box" 
                  className="w-full bg-black/60 border border-white/10 rounded-md px-3 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                <button 
                  type="button" 
                  onClick={() => setIsAddModalOpen(false)}
                  className="bg-white/10 border border-white/15 text-white font-semibold text-xs px-4 py-2 rounded hover:bg-white/20 transition-colors"
                >
                  Hủy
                </button>
                <button 
                  type="submit" 
                  className="bg-gold-gradient text-bg-canvas font-bold text-xs px-5 py-2 rounded shadow-md hover:brightness-110 transition-all"
                >
                  Tạo khối
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
