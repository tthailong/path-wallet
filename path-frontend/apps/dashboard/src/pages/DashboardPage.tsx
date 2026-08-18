import { useState, useEffect } from 'react';
import { CurrencyType } from 'shared-types';
import WidgetCard, { BlockConfig } from '../components/WidgetCard';

interface DashboardPageProps {
  isRefreshing: boolean;
  handleReload: () => void;
}

export default function DashboardPage({ isRefreshing, handleReload }: DashboardPageProps) {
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

  // Drag and drop state
  const [draggedId, setDraggedId] = useState<string | null>(null);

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

  // Resizing mouse handlers
  const handleResizeStart = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();

    const targetBlock = activeBlocks.find(b => b.id === id);
    if (!targetBlock) return;

    const isMobile = window.innerWidth < 640;
    const initialRowSpan = isMobile 
      ? (targetBlock.mobileRowSpan || targetBlock.rowSpan || 1) 
      : (targetBlock.rowSpan || 1);

    setResizingId(id);
    setResizeStart({
      x: e.clientX,
      y: e.clientY,
      colSpan: targetBlock.colSpan || 4,
      rowSpan: initialRowSpan
    });
  };

  useEffect(() => {
    if (!resizingId || !resizeStart) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dy = e.clientY - resizeStart.y;
      const isMobile = window.innerWidth < 640;
      const rowStep = 90;

      if (isMobile) {
        // Mobile only allows vertical resize to rowSpan 1 or 2
        const newMobileRowSpan = Math.max(1, Math.min(2, resizeStart.rowSpan + Math.round(dy / rowStep)));
        setActiveBlocks(prevBlocks =>
          prevBlocks.map(b => (b.id === resizingId ? { ...b, mobileRowSpan: newMobileRowSpan } : b))
        );
      } else {
        // Desktop updates both colSpan and rowSpan
        const dx = e.clientX - resizeStart.x;
        const colStep = 70;
        const newColSpan = Math.max(2, Math.min(12, resizeStart.colSpan + Math.round(dx / colStep)));
        const newRowSpan = Math.max(1, Math.min(4, resizeStart.rowSpan + Math.round(dy / rowStep)));

        setActiveBlocks(prevBlocks =>
          prevBlocks.map(b => (b.id === resizingId ? { ...b, colSpan: newColSpan, rowSpan: newRowSpan } : b))
        );
      }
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

  // Drag and drop swap logic
  const attemptSwap = (targetId: string, rect: DOMRect, clientX: number, clientY: number) => {
    if (!draggedId || draggedId === targetId) return;

    const draggedElement = document.getElementById(draggedId);
    if (!draggedElement) return;
    const draggedRect = draggedElement.getBoundingClientRect();

    const draggedIndex = activeBlocks.findIndex(b => b.id === draggedId);
    const targetIndex = activeBlocks.findIndex(b => b.id === targetId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    // Calculate center points to determine primary direction of movement
    const draggedCenter = {
      x: draggedRect.left + draggedRect.width / 2,
      y: draggedRect.top + draggedRect.height / 2
    };
    const targetCenter = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    };

    const dx = Math.abs(draggedCenter.x - targetCenter.x);
    const dy = Math.abs(draggedCenter.y - targetCenter.y);

    const isHorizontal = dx > dy;

    // Only swap when cursor crosses the midpoint of the target card in the direction of drag
    if (isHorizontal) {
      if (draggedIndex < targetIndex && clientX < rect.left + rect.width / 2) {
        return;
      }
      if (draggedIndex > targetIndex && clientX > rect.left + rect.width / 2) {
        return;
      }
    } else {
      if (draggedIndex < targetIndex && clientY < rect.top + rect.height / 2) {
        return;
      }
      if (draggedIndex > targetIndex && clientY > rect.top + rect.height / 2) {
        return;
      }
    }

    const newBlocks = [...activeBlocks];
    const [draggedBlock] = newBlocks.splice(draggedIndex, 1);
    newBlocks.splice(targetIndex, 0, draggedBlock);
    setActiveBlocks(newBlocks);
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    if (!editMode) {
      e.preventDefault();
      return;
    }
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const targetElement = e.currentTarget as HTMLElement;
    const rect = targetElement.getBoundingClientRect();
    attemptSwap(targetId, rect, e.clientX, e.clientY);
  };

  const handleGridDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!draggedId || !editMode) return;

    // Find all card elements in the DOM
    const cards = activeBlocks
      .map(b => document.getElementById(b.id))
      .filter(Boolean) as HTMLElement[];
    if (cards.length === 0) return;

    let closestId = '';
    let closestRect: DOMRect | null = null;
    let minDistance = Infinity;

    const clientX = e.clientX;
    const clientY = e.clientY;

    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dist = Math.pow(clientX - centerX, 2) + Math.pow(clientY - centerY, 2);

      if (dist < minDistance) {
        minDistance = dist;
        closestId = card.id;
        closestRect = rect;
      }
    }

    if (closestId && closestRect && closestId !== draggedId) {
      attemptSwap(closestId, closestRect, clientX, clientY);
    }
  };

  const handleDragEnd = () => {
    setDraggedId(null);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 pb-28 md:p-canvas-padding custom-scrollbar relative flex flex-col">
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
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 md:gap-4 auto-rows-[140px] relative z-10"
        style={{ contentVisibility: 'auto' }}
        onDragOver={handleGridDragOver}
      >
        {filteredActiveBlocks.map((block) => (
          <WidgetCard
            key={block.id}
            block={block}
            editMode={editMode}
            draggedId={draggedId}
            resizingId={resizingId}
            handleDragStart={handleDragStart}
            handleDragOver={handleDragOver}
            handleDragEnd={handleDragEnd}
            handleResizeStart={handleResizeStart}
          />
        ))}
      </div>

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
