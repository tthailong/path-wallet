import { useState, useEffect } from 'react';
import { CurrencyType } from 'shared-types';
import WidgetCard, { BlockConfig } from '../components/WidgetCard';
import { walletApi, scraperApi } from 'shared-api';

interface DashboardPageProps {
  isRefreshing: boolean;
  handleReload: (callback?: () => Promise<void>) => void;
  userEmail: string | null;
}

export default function DashboardPage({ isRefreshing, handleReload, userEmail }: DashboardPageProps) {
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

  // Available catalog of blocks (loaded from DB)
  const [catalogBlocks, setCatalogBlocks] = useState<BlockConfig[]>([]);

  // Dashboard blocks currently active (added to canvas)
  const [activeBlocks, setActiveBlocks] = useState<BlockConfig[]>([]);

  // Selected board item in the catalog list
  const [selectedCatalogBlock, setSelectedCatalogBlock] = useState<BlockConfig | null>(null);

  // Loading state
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const getCategory = (title: string, currency: string): 'Vàng SJC' | 'Vàng PNJ' | 'Tiền mặt' | 'Ngoại tệ' => {
    const t = title.toLowerCase();
    if (t.includes('sjc')) return 'Vàng SJC';
    if (t.includes('pnj')) return 'Vàng PNJ';
    if (t.includes('ngoại tệ') || currency === 'USD' || currency === 'EUR') {
      if (t.includes('tiền mặt')) return 'Tiền mặt';
      return 'Ngoại tệ';
    }
    return 'Tiền mặt';
  };



  const loadDashboardData = async () => {
    if (!userEmail) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      // ── Round trip 1: fetch blocks + global valuation in parallel ──────────
      const [blocksResult, valuationResult] = await Promise.allSettled([
        walletApi.getBlocks(),
        walletApi.getValuation(),
      ]);

      const blocks = blocksResult.status === 'fulfilled' ? blocksResult.value : [];
      const globalValuation = valuationResult.status === 'fulfilled' ? valuationResult.value : null;

      // ── Round trip 2: fetch per-block data with small stagger delay ────────
      // Stagger request start times slightly (80ms per block) to avoid burst traffic
      // on Render Free Tier that triggers 429 Rate Limit responses.
      const perBlockResults = await Promise.allSettled(
        blocks.map(async (b: any, index: number) => {
          if (index > 0) {
            await new Promise((resolve) => setTimeout(resolve, index * 80));
          }

          const isPLTrend = b.title === 'Xu hướng P/L';

          let value = `0 ${b.currency}`;
          let trend = '+0.0%';
          let trendDirection: 'up' | 'down' = 'up';
          let label = 'Giá trị:';
          let sparklinePoints = [50, 50, 50, 50, 50, 50, 50];

          if (isPLTrend) {
            label = 'Loại tài sản:';
            value = 'Tổng tài sản';
            if (globalValuation && globalValuation.length > 0) {
              const roi = globalValuation[0].roiPercentage || 0;
              trend = roi >= 0 ? `+${roi.toFixed(1)}%` : `${roi.toFixed(1)}%`;
              trendDirection = roi >= 0 ? 'up' : 'down';
            }
          } else {
            // Fire valuation + assets simultaneously for this block
            const [valuationRes, assetsRes] = await Promise.allSettled([
              walletApi.getBlockValuation(b.blockId),
              walletApi.getAssets(b.blockId),
            ]);

            if (valuationRes.status === 'fulfilled' && valuationRes.value) {
              const val = valuationRes.value;
              const currentVal = val.currentValue || 0;
              const roi = val.roiPercentage || 0;
              value = b.currency === 'GOLD_TAEL'
                ? `${currentVal.toLocaleString()} lượng`
                : `${currentVal.toLocaleString()} ${b.currency}`;
              trend = val.absoluteProfitLoss >= 0 ? `+${roi.toFixed(1)}%` : `${roi.toFixed(1)}%`;
              trendDirection = val.absoluteProfitLoss >= 0 ? 'up' : 'down';
            }

            if (b.title.toLowerCase().includes('tiền mặt')) {
              label = 'Tổng cộng:';
            } else if (b.title.toLowerCase().includes('nắm giữ') || b.title.toLowerCase().includes('tỷ giá')) {
              label = 'Tỷ giá mua:';
            } else {
              label = 'Giá trị hiện tại:';
            }

            if (assetsRes.status === 'fulfilled' && assetsRes.value?.length > 0) {
              const assets = assetsRes.value;
              try {
                const hist = await walletApi.getSparkline(assets[0].assetId);
                if (hist && hist.length > 0) {
                  sparklinePoints = hist.map((ph: any) => ph.price);
                } else {
                  const price = assets[0].latestScrapedPrice || 0;
                  sparklinePoints = [price * 0.9, price * 0.95, price * 0.93, price, price * 0.98, price * 1.02, price];
                }
              } catch {
                const price = assetsRes.value[0]?.latestScrapedPrice || 0;
                sparklinePoints = [price * 0.9, price * 0.95, price * 0.93, price, price * 0.98, price * 1.02, price];
              }
            }
          }

          return {
            id: b.blockId,
            title: b.title,
            category: getCategory(b.title, b.currency),
            currency: b.currency as CurrencyType,
            trend,
            trendDirection,
            label,
            value,
            sparklinePoints,
            colSpan: b.gridW || 4,
            rowSpan: b.gridH || 1,
            scrapeTargetUrl: b.scrapeTargetUrl,
            customSelector: b.customSelector,
            isPLTrend,
          } as BlockConfig;
        })
      );

      const formattedBlocks: BlockConfig[] = perBlockResults
        .filter((r): r is PromiseFulfilledResult<BlockConfig> => r.status === 'fulfilled')
        .map((r) => r.value);

      setCatalogBlocks(formattedBlocks);

      const visibleIdsStr = localStorage.getItem(`path_visible_block_ids_${userEmail}`);
      if (visibleIdsStr) {
        const visibleIds = JSON.parse(visibleIdsStr) as string[];
        const active = formattedBlocks.filter(fb => visibleIds.includes(fb.id));
        active.sort((x, y) => visibleIds.indexOf(x.id) - visibleIds.indexOf(y.id));
        setActiveBlocks(active);
      } else {
        setActiveBlocks(formattedBlocks);
        localStorage.setItem(`path_visible_block_ids_${userEmail}`, JSON.stringify(formattedBlocks.map(fb => fb.id)));
      }

      if (formattedBlocks.length > 0 && !selectedCatalogBlock) {
        setSelectedCatalogBlock(formattedBlocks[0]);
      }
      return formattedBlocks;
    } catch (err) {
      console.error("Failed to load dashboard data from API", err);
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (userEmail) {
      loadDashboardData().then((blocks) => {
        if (blocks && blocks.length > 0) {
          performScrapeAndLog(blocks);
        }
      });
    }
  }, [userEmail]);

  const performScrapeAndLog = async (blocks: BlockConfig[]) => {
    try {
      const goldData = await scraperApi.scrapeGold(
        'https://sjc.com.vn/GoldPrice/Services/PriceService.ashx',
        'https://giavang.pnj.com.vn/',
        'Vàng SJC 1L',
        'Hồ Chí Minh',
        'Vàng nhẫn SJC',
        'Hồ Chí Minh'
      );
      const forexData = await scraperApi.scrapeForex('https://open.er-api.com/v6/latest/USD');

      for (const b of blocks) {
        const assets = await walletApi.getAssets(b.id);
        for (const asset of assets) {
          let priceToLog = 0;
          const name = asset.assetName.toLowerCase();
          const category = asset.assetCategory;
          const selectorToUse = b.customSelector || 'Vàng SJC 1L, 10L, 1KG::Hồ Chí Minh';

          if (b.scrapeTargetUrl) {
            try {
              const res = await scraperApi.scrapeCustom(b.scrapeTargetUrl, selectorToUse);
              if (res && res.extracted_text) {
                const cleanedText = res.extracted_text.replace(/[^\d.,]/g, '').replace(/,/g, '');
                const price = parseFloat(cleanedText);
                if (!isNaN(price) && price > 0) {
                  priceToLog = price;
                }
              }
            } catch (err) {
              console.warn(`Failed custom scrape for block ${b.title}:`, err);
            }
          }
          
          if (priceToLog === 0) {
            if (category === 'GOLD' || name.includes('sjc') || name.includes('pnj')) {
              if (name.includes('sjc')) {
                priceToLog = goldData.sjc_sell || goldData.sjc_buy || 0;
              } else if (name.includes('pnj')) {
                priceToLog = goldData.pnj_sell || goldData.pnj_buy || 0;
              }
            } else if (category === 'FOREX' || name.includes('usd') || name.includes('eur')) {
              if (name.includes('usd')) {
                priceToLog = forexData.usd_vnd || 0;
              } else if (name.includes('eur')) {
                priceToLog = forexData.eur_vnd || 0;
              }
            }
          }

          if (priceToLog > 0) {
            await walletApi.logPrice(asset.assetId, priceToLog);
          }
        }
      }

      await loadDashboardData();
    } catch (err) {
      console.error("Scraping and logging rates failed", err);
    }
  };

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
    const defaultCol = sizePreset === 'small' ? 4 : 8;
    const defaultRow = sizePreset === 'small' ? 1 : 2;

    const blockToAdd: BlockConfig = {
      ...selectedCatalogBlock,
      colSpan: defaultCol,
      rowSpan: defaultRow
    };

    const newActive = [...activeBlocks, blockToAdd];
    setActiveBlocks(newActive);
    localStorage.setItem(`path_visible_block_ids_${userEmail}`, JSON.stringify(newActive.map(b => b.id)));
  };

  // Action: Remove selected block from the dashboard (uncheck it)
  const handleRemoveSelectedBlock = () => {
    if (!selectedCatalogBlock) return;
    if (!isBlockActive(selectedCatalogBlock.id)) {
      alert('Khối này hiện chưa được thêm vào bảng điều khiển.');
      return;
    }
    const newActive = activeBlocks.filter(b => b.id !== selectedCatalogBlock.id);
    setActiveBlocks(newActive);
    localStorage.setItem(`path_visible_block_ids_${userEmail}`, JSON.stringify(newActive.map(b => b.id)));
  };

  // Action: Add a completely new custom block to the catalog and select it
  const handleCreateCustomBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlockTitle.trim()) return;

    try {
      const gridW = sizePreset === 'large' ? 8 : 4;
      const gridH = sizePreset === 'large' ? 2 : 1;

      const newBlockDb = await walletApi.createBlock({
        title: newBlockTitle,
        currency: newBlockCurrency,
        scrapeTargetUrl: newBlockUrl || undefined,
        customSelector: newBlockSelector || undefined,
        gridX: 0,
        gridY: 0,
        gridW,
        gridH
      });

      // Create an asset for it
      let category: 'GOLD' | 'FOREX' | 'CASH' | 'CRYPTO' = 'CASH';
      if (newBlockCategory === 'Vàng SJC' || newBlockCategory === 'Vàng PNJ') {
        category = 'GOLD';
      } else if (newBlockCategory === 'Ngoại tệ') {
        category = 'FOREX';
      }

      await walletApi.createAsset(newBlockDb.blockId, {
        assetName: newBlockTitle,
        assetCategory: category,
        latestScrapedPrice: newBlockCurrency === 'USD' ? 25000 : (newBlockCurrency === 'EUR' ? 27000 : 1)
      });

      // Reload dashboard blocks
      await loadDashboardData();

      // Automatically add to visible list
      const currentVisibleStr = localStorage.getItem(`path_visible_block_ids_${userEmail}`);
      const visibleList = currentVisibleStr ? JSON.parse(currentVisibleStr) : [];
      if (!visibleList.includes(newBlockDb.blockId)) {
        visibleList.push(newBlockDb.blockId);
        localStorage.setItem(`path_visible_block_ids_${userEmail}`, JSON.stringify(visibleList));
      }

      setIsAddModalOpen(false);
      // Reset inputs
      setNewBlockTitle('');
      setNewBlockUrl('');
      setNewBlockSelector('');
    } catch (err) {
      console.error("Failed to create custom block", err);
      alert("Lỗi khi tạo khối mới.");
    }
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

    const handleMouseUp = async () => {
      if (resizingId) {
        const targetBlock = activeBlocks.find(b => b.id === resizingId);
        if (targetBlock) {
          try {
            await walletApi.updateBlock(resizingId, {
              title: targetBlock.title,
              currency: targetBlock.currency,
              scrapeTargetUrl: targetBlock.scrapeTargetUrl || undefined,
              customSelector: targetBlock.customSelector || undefined,
              gridW: targetBlock.colSpan,
              gridH: targetBlock.rowSpan
            });
          } catch (err) {
            console.error("Failed to persist resized block dimensions to backend", err);
          }
        }
      }
      setResizingId(null);
      setResizeStart(null);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizingId, resizeStart, activeBlocks]);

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
              className={`px-3 py-1 rounded-md text-[10px] md:text-[11px] font-bold transition-all ${sizePreset === 'small' ? 'bg-gold-gradient text-bg-canvas shadow-sm' : 'text-on-surface-variant hover:text-white'
                }`}
              role="radio"
            >
              Nhỏ
            </button>
            <button
              aria-checked={sizePreset === 'large'}
              onClick={() => setSizePreset('large')}
              className={`px-3 py-1 rounded-md text-[10px] md:text-[11px] font-bold transition-all ${sizePreset === 'large' ? 'bg-gold-gradient text-bg-canvas shadow-sm' : 'text-on-surface-variant hover:text-white'
                }`}
              role="radio"
            >
              Lớn
            </button>
          </div>

          {/* Add Catalog Block Button */}
          <button
            onClick={handleAddSelectedBlock}
            className="bg-[#1E2023] border border-white/10 hover:bg-white/5 text-white px-3 h-[30px] md:h-[32px] rounded font-bold text-[11px] md:text-[12px] transition-all flex items-center gap-1.5 shadow-md"
          >
            <span className="material-symbols-outlined text-sm">visibility</span>
            Hiện thẻ
          </button>

          {/* Delete Catalog Block Button */}
          <button
            onClick={handleRemoveSelectedBlock}
            className="bg-[#1E2023] border border-white/10 hover:bg-white/5 text-white px-3 h-[30px] md:h-[32px] rounded font-bold text-[11px] md:text-[12px] transition-all flex items-center gap-1.5 shadow-md"
          >
            <span className="material-symbols-outlined text-sm">visibility_off</span>
            Ẩn thẻ
          </button>

          {/* Reload Button */}
          <button
            onClick={() => handleReload(() => performScrapeAndLog(catalogBlocks))}
            className={`bg-[#1E2023] border border-white/10 text-white w-[30px] md:w-[32px] h-[30px] md:h-[32px] rounded hover:bg-white/5 transition-all flex items-center justify-center shadow-md ${isRefreshing ? 'opacity-50 pointer-events-none' : ''
              }`}
            title="Cập nhật giá hiện tại"
          >
            <span className="material-symbols-outlined text-[16px] md:text-[18px]">refresh</span>
          </button>

          {/* Edit Layout Mode toggle */}
          <button
            onClick={() => setEditMode(!editMode)}
            className={`flex items-center gap-1.5 border px-3 h-[30px] md:h-[32px] rounded font-bold text-[11px] md:text-[12px] transition-colors shadow-md ${editMode
                ? 'bg-gold-gradient text-bg-canvas border-metallic-gold shadow-md'
                : 'bg-[#1E2023] border-white/10 text-white hover:bg-white/5'
              }`}
          >
            <span className="material-symbols-outlined text-sm">settings</span>
            <span>{editMode ? 'Đang chỉnh sửa' : 'Chỉnh sửa'}</span>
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
              className={`px-4 py-2 border-b-2 font-block-header text-[12px] md:text-[13px] whitespace-nowrap transition-all ${catalogTab === tab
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
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all relative ${selected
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
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center py-20 text-on-surface-variant font-block-header relative z-10">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-metallic-gold/30 border-t-metallic-gold rounded-full animate-spin"></div>
            <span>Đang tải dữ liệu...</span>
          </div>
        </div>
      ) : filteredActiveBlocks.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-20 text-on-surface-variant font-block-header relative z-10 border border-white/5 bg-white/5 backdrop-blur-md rounded-xl">
          Chưa có khối hiển thị nào. Chọn từ danh mục phía trên để hiện khối.
        </div>
      ) : (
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
      )}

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
