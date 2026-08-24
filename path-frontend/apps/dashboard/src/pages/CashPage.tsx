import { useState, useEffect } from 'react';
import { CurrencyType } from 'shared-types';
import { walletApi, scraperApi } from 'shared-api';

interface TransactionDetail {
  transactionId: string;
  quantity: number;
  buyPricePerUnit: number;
  notes?: string;
  purchaseDate?: string;
}

interface CashPotConfig {
  id: string;
  title: string;
  category: 'Tiền mặt' | 'Ngoại tệ';
  currency: CurrencyType;
  inputUnit: 'USD' | 'EUR' | 'VND';
  trend: string;
  trendDirection: 'up' | 'down';
  label: string;
  value: string;
  scrapeTargetUrl?: string;
  customSelector?: string;
  transactions: TransactionDetail[];
  totalQuantity: number;
  totalCost: number;
  marketValue: number;
  profitDifference: number;
  roi: number;
  currentUnitPrice: number;
}

export default function CashPage({ userEmail }: { userEmail: string | null; onBackToDashboard?: () => void }) {
  const [pots, setPots] = useState<CashPotConfig[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');



  // Add Pot Modal State
  const [isAddPotModalOpen, setIsAddPotModalOpen] = useState<boolean>(false);
  const [potTitle, setPotTitle] = useState<string>('');
  const [potCurrency, setPotCurrency] = useState<CurrencyType>('VND');
  const [inputUnit, setInputUnit] = useState<'USD' | 'EUR' | 'VND'>('USD');
  const [scrapeUrl, setScrapeUrl] = useState<string>('');
  const [customSelector, setCustomSelector] = useState<string>('');
  const [potLocation, setPotLocation] = useState<string>('');

  // Edit Pot Modal State
  const [isEditPotModalOpen, setIsEditPotModalOpen] = useState<boolean>(false);
  const [editingPotId, setEditingPotId] = useState<string | null>(null);
  const [editPotTitle, setEditPotTitle] = useState<string>('');
  const [editPotCurrency, setEditPotCurrency] = useState<CurrencyType>('VND');
  const [editScrapeUrl, setEditScrapeUrl] = useState<string>('');
  const [editCustomSelector, setEditCustomSelector] = useState<string>('');
  const [editPotLocation, setEditPotLocation] = useState<string>('');

  // Add Transaction to Pot Modal State
  const [isTxModalOpen, setIsTxModalOpen] = useState<boolean>(false);
  const [selectedPotId, setSelectedPotId] = useState<string | null>(null);
  const [txQuantity, setTxQuantity] = useState<number>(1000.0);
  const [txBuyPrice, setTxBuyPrice] = useState<number>(25400);
  const [txNotes, setTxNotes] = useState<string>('');

  // Edit Transaction Modal State
  const [isEditTxModalOpen, setIsEditTxModalOpen] = useState<boolean>(false);
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [editTxQuantity, setEditTxQuantity] = useState<number>(0);
  const [editTxBuyPrice, setEditTxBuyPrice] = useState<number>(0);
  const [editTxNotes, setEditTxNotes] = useState<string>('');

  const loadCashData = async () => {
    if (!userEmail) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      // 1. Fetch all blocks
      const allBlocks = await walletApi.getBlocks();
      const loadedPots: CashPotConfig[] = [];

      for (const b of allBlocks) {
        const assets = await walletApi.getAssets(b.blockId);
        const isCashOrForex = assets && assets.some((a: any) => a.assetCategory === 'CASH' || a.assetCategory === 'FOREX');
        if (!isCashOrForex) continue;

        let transactionsList: TransactionDetail[] = [];
        let totalQuantity = 0;
        let totalCost = 0;

        if (assets && assets.length > 0) {
          const mainAsset = assets[0];
          if (mainAsset.transactions) {
            transactionsList = mainAsset.transactions.map((t: any) => ({
              transactionId: t.transactionId,
              quantity: t.quantity,
              buyPricePerUnit: t.buyPricePerUnit,
              notes: t.notes,
              purchaseDate: t.purchaseDate
            }));

            transactionsList.forEach(t => {
              totalQuantity += Number(t.quantity);
              totalCost += Number(t.quantity) * Number(t.buyPricePerUnit);
            });
          }
        }

        const derivedInputUnit = (assets && assets.length > 0)
          ? (assets[0].assetCategory === 'CASH' ? 'VND' : (b.currency === 'EUR' ? 'EUR' : 'USD'))
          : 'VND';

        // Determine current exchange rate
        let rate = 1.0;

        // If custom selector or URL was set and scraped, use its latest scraped price
        if (b.scrapeTargetUrl && b.customSelector) {
          try {
            const res = await scraperApi.scrapeCustom(b.scrapeTargetUrl, b.customSelector);
            if (res && res.extracted_text) {
              const cleanedText = res.extracted_text.replace(/[^\d.,]/g, '').replace(/,/g, '');
              const price = parseFloat(cleanedText);
              if (!isNaN(price) && price > 0) {
                rate = price;
                if (assets && assets.length > 0) {
                  await walletApi.logPrice(assets[0].assetId, price);
                }
              }
            }
          } catch (err) {
            console.warn(`Failed to scrape live custom cash pot ${b.title}:`, err);
          }
        } else if (assets && assets.length > 0 && assets[0].latestScrapedPrice) {
          rate = assets[0].latestScrapedPrice;
        }

        // In this case, currentValue is calculated in VND (default base output valuation)
        const marketValue = totalQuantity * rate;
        const profitDifference = marketValue - totalCost;
        const roi = totalCost > 0 ? (profitDifference / totalCost) * 100 : 0;

        loadedPots.push({
          id: b.blockId,
          title: b.title,
          category: derivedInputUnit === 'VND' ? 'Tiền mặt' : 'Ngoại tệ',
          currency: b.currency as CurrencyType,
          inputUnit: derivedInputUnit,
          trend: `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`,
          trendDirection: roi >= 0 ? 'up' : 'down',
          label: 'Giá trị quy đổi VND:',
          value: `${marketValue.toLocaleString()} VND`,
          scrapeTargetUrl: b.scrapeTargetUrl,
          customSelector: b.customSelector,
          transactions: transactionsList,
          totalQuantity,
          totalCost,
          marketValue,
          profitDifference,
          roi,
          currentUnitPrice: rate
        });
      }

      setPots(loadedPots);
    } catch (err) {
      console.error('Failed to load Cash Page data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCashData();
  }, [userEmail]);

  // Handle creating a new Cash/Forex Pot
  const handleCreateCashPot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!potTitle.trim()) return;

    const formattedSelector = potLocation.trim() 
      ? `${customSelector.trim()}::${potLocation.trim()}` 
      : customSelector.trim();

    try {
      const createdBlock = await walletApi.createBlock({
        title: potTitle,
        currency: potCurrency,
        scrapeTargetUrl: scrapeUrl || undefined,
        customSelector: formattedSelector || undefined,
        gridX: 0,
        gridY: 0,
        gridW: 6,
        gridH: 2
      });

      await walletApi.createAsset(createdBlock.blockId, {
        assetName: potTitle,
        assetCategory: inputUnit === 'VND' ? 'CASH' : 'FOREX',
        latestScrapedPrice: 1.0
      });

      setIsAddPotModalOpen(false);
      setPotTitle('');
      setInputUnit('USD');
      setPotCurrency('VND');
      setScrapeUrl('');
      setCustomSelector('');
      setPotLocation('');
      await loadCashData();
    } catch (err) {
      console.error('Failed to create cash pot', err);
    }
  };

  const openEditModal = (pot: CashPotConfig) => {
    setEditingPotId(pot.id);
    setEditPotTitle(pot.title);
    setEditPotCurrency(pot.currency);
    setEditScrapeUrl(pot.scrapeTargetUrl || '');
    if (pot.customSelector) {
      const parts = pot.customSelector.split('::');
      setEditCustomSelector(parts[0]);
      setEditPotLocation(parts[1] || '');
    } else {
      setEditCustomSelector('');
      setEditPotLocation('');
    }
    setIsEditPotModalOpen(true);
  };

  const handleEditCashPot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPotId || !editPotTitle.trim()) return;

    const formattedSelector = editPotLocation.trim()
      ? `${editCustomSelector.trim()}::${editPotLocation.trim()}`
      : editCustomSelector.trim();

    try {
      await walletApi.updateBlock(editingPotId, {
        title: editPotTitle,
        currency: editPotCurrency,
        scrapeTargetUrl: editScrapeUrl || undefined,
        customSelector: formattedSelector || undefined
      });
      setIsEditPotModalOpen(false);
      await loadCashData();
    } catch (err) {
      console.error('Failed to update cash pot', err);
    }
  };

  const handleDeletePot = async (potId: string, title: string) => {
    const confirmed = window.confirm(`Bạn có chắc chắn muốn xóa hũ "${title}"? Tất cả lịch sử giao dịch và dữ liệu giá liên quan đến hũ này sẽ bị xóa vĩnh viễn.`);
    if (confirmed) {
      try {
        await walletApi.deleteBlock(potId);
        await loadCashData();
      } catch (err) {
        console.error('Failed to delete pot', err);
      }
    }
  };

  // Handle adding a transaction into an existing Cash Pot
  const handleAddTransactionToPot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPotId) return;

    try {
      const assets = await walletApi.getAssets(selectedPotId);
      if (assets && assets.length > 0) {
        await walletApi.createTransaction({
          assetId: assets[0].assetId,
          quantity: txQuantity,
          buyPricePerUnit: txBuyPrice,
          notes: txNotes || 'Nạp tiền/Giao dịch'
        });
      }
      setIsTxModalOpen(false);
      setTxNotes('');
      await loadCashData();
    } catch (err) {
      console.error('Failed to log cash transaction', err);
    }
  };

  // Handle deleting a cash transaction
  const handleDeleteTx = async (txId: string) => {
    if (!txId) return;
    if (window.confirm('Bạn có chắc chắn muốn xóa giao dịch này? Số dư hũ sẽ được cập nhật lại.')) {
      try {
        await walletApi.deleteTransaction(txId);
        await loadCashData();
      } catch (err) {
        console.error('Failed to delete transaction', err);
      }
    }
  };

  // Handle opening edit transaction modal
  const openEditTxModal = (tx: TransactionDetail) => {
    setEditingTxId(tx.transactionId);
    setEditTxQuantity(tx.quantity);
    setEditTxBuyPrice(tx.buyPricePerUnit);
    setEditTxNotes(tx.notes || '');
    setIsEditTxModalOpen(true);
  };

  // Handle saving transaction updates
  const handleEditTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTxId) return;
    try {
      await walletApi.updateTransaction(editingTxId, {
        quantity: editTxQuantity,
        buyPricePerUnit: editTxBuyPrice,
        notes: editTxNotes
      });
      setIsEditTxModalOpen(false);
      await loadCashData();
    } catch (err) {
      console.error('Failed to update transaction', err);
    }
  };

  // Summary Metrics
  const grandTotalMarketValue = pots.reduce((sum, p) => sum + p.marketValue, 0);
  const grandTotalCost = pots.reduce((sum, p) => sum + p.totalCost, 0);
  const grandTotalProfit = grandTotalMarketValue - grandTotalCost;
  const grandTotalRoi = grandTotalCost > 0 ? (grandTotalProfit / grandTotalCost) * 100 : 0;

  return (
    <div className="flex-1 overflow-y-auto p-4 pb-28 md:p-canvas-padding custom-scrollbar relative flex flex-col gap-4">
      {/* WebGL Background Gradient Hint */}
      <div 
        aria-hidden="true" 
        className="absolute inset-0 opacity-10 pointer-events-none mix-blend-screen" 
        style={{ background: 'radial-gradient(circle at top right, rgba(212, 175, 55, 0.05), transparent 50%)' }} 
      />

      {/* 1. Header Overview Stats & Live Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Total Cash Portfolio Hero Card */}
        <div className="lg:col-span-8 metal-panel p-5 rounded-xl border border-white/10 shadow-2xl relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="font-block-header text-on-surface-variant text-xs uppercase tracking-wider">Tổng số dư Tiền mặt & Ngoại tệ</span>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Live Rates Active
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-3 my-1">
            <h1 className="font-metric-primary text-3xl md:text-4xl font-bold text-white tracking-tight">
              {grandTotalMarketValue.toLocaleString()} <span className="text-lg text-metallic-gold font-normal">VND</span>
            </h1>
            <span className={`font-metric-primary text-sm font-bold ${grandTotalProfit >= 0 ? 'text-emerald-400' : 'text-rose-500'}`}>
              {grandTotalProfit >= 0 ? '+' : ''}{grandTotalRoi.toFixed(1)}% ({grandTotalProfit >= 0 ? '+' : ''}{grandTotalProfit.toLocaleString()} VND)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 mt-2 border-t border-white/10 text-xs">
            <div>
              <span className="text-on-surface-variant/70 block">Giá trị vốn (VND):</span>
              <span className="font-metric-primary text-white font-semibold">{grandTotalCost.toLocaleString()} VND</span>
            </div>
            <div>
              <span className="text-on-surface-variant/70 block">Số lượng hũ:</span>
              <span className="font-metric-primary text-metallic-gold font-semibold">{pots.length} Hũ</span>
            </div>
            <div>
              <span className="text-on-surface-variant/70 block">Lợi nhuận (VND):</span>
              <span className={`font-metric-primary font-semibold ${grandTotalProfit >= 0 ? 'text-emerald-400' : 'text-rose-500'}`}>
                {grandTotalProfit.toLocaleString()} VND
              </span>
            </div>
          </div>
        </div>

        {/* Live Forex Rates Widget */}
        <div className="lg:col-span-4 glass-panel p-5 rounded-xl border border-white/10 shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="font-block-header text-metallic-gold text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Tỷ giá ngoại tệ thời gian thực
            </span>
            <button onClick={loadCashData} className="text-on-surface-variant hover:text-white transition-colors">
              <span className="material-symbols-outlined text-sm">refresh</span>
            </button>
          </div>

          <div className="space-y-3 my-2 max-h-48 overflow-y-auto custom-scrollbar">
            {pots.length === 0 ? (
              <div className="text-center py-6 text-on-surface-variant/60 text-xs italic">
                Chưa có hũ nào. Hãy tạo hũ tiền tệ mới để xem tỷ giá.
              </div>
            ) : (
              pots.map(pot => (
                <div key={pot.id} className="flex justify-between items-center bg-black/40 p-2.5 rounded-lg border border-white/5 gap-2">
                  <span className="text-xs text-white font-semibold truncate max-w-[180px]">{pot.title} ({pot.inputUnit})</span>
                  <span className="font-metric-primary text-sm text-metallic-gold font-bold shrink-0">
                    {pot.currentUnitPrice.toLocaleString()} {pot.currency}
                  </span>
                </div>
              ))
            )}
          </div>

          <span className="text-[10px] text-on-surface-variant/50 text-right">Nguồn: open.er-api.com</span>
        </div>
      </div>

      {/* 2. Control Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 glass-panel p-3 rounded-lg border border-white/10">
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Tìm hũ tiền mặt / ngoại tệ..."
          className="w-full sm:w-72 bg-black/50 border border-white/10 rounded-md px-3 py-1.5 text-xs text-white outline-none focus:border-metallic-gold"
        />

        <button
          onClick={() => setIsAddPotModalOpen(true)}
          className="w-full sm:w-auto bg-gold-gradient text-bg-canvas font-bold text-xs px-4 py-2 rounded-md shadow-lg hover:brightness-110 transition-all flex items-center justify-center gap-1.5"
        >
          <span className="material-symbols-outlined text-sm">add_circle</span>
          Tạo hũ tiền mới
        </button>
      </div>

      {/* 3. Cash Pots Display Cards */}
      {isLoading ? (
        <div className="py-20 text-center text-on-surface-variant text-xs">Đang tải danh sách hũ tiền...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pots
            .filter(p => p.title.toLowerCase().includes(searchQuery.toLowerCase()))
            .map(pot => (
              <div key={pot.id} className="metal-panel p-5 rounded-xl border border-white/10 shadow-xl flex flex-col justify-between gap-4">
                {/* Pot Header */}
                <div className="flex items-start justify-between border-b border-white/10 pb-3">
                  <div>
                    <h3 className="font-headline-dashboard text-white text-base font-bold">{pot.title}</h3>
                    <span className="text-[11px] text-on-surface-variant">Tổng tích trữ: {pot.totalQuantity.toLocaleString()} {pot.inputUnit}</span>
                  </div>
                  <div className="text-right">
                    <span className={`font-metric-primary text-sm font-bold block ${pot.profitDifference >= 0 ? 'text-emerald-400' : 'text-rose-500'}`}>
                      {pot.profitDifference >= 0 ? '+' : ''}{pot.profitDifference.toLocaleString()} VND
                    </span>
                    <span className="text-[10px] text-on-surface-variant">({pot.roi >= 0 ? '+' : ''}{pot.roi.toFixed(1)}%)</span>
                  </div>
                </div>

                {/* Purchase Transactions History Sub-List */}
                <div className="space-y-2 bg-black/40 p-3 rounded-lg border border-white/5">
                  <span className="text-[11px] text-metallic-gold font-bold uppercase tracking-wider block mb-1">Lịch sử giao dịch nạp:</span>
                  {pot.transactions.length === 0 ? (
                    <span className="text-[11px] text-on-surface-variant/50 italic">Chưa có giao dịch nạp nào.</span>
                  ) : (
                    pot.transactions.map((tx, idx) => (
                      <div key={tx.transactionId || idx} className="flex justify-between items-center text-xs text-white border-b border-white/5 pb-1 group">
                        <div>
                          <div>
                            <span>{tx.quantity.toLocaleString()} {pot.inputUnit}</span>
                            <span className="font-metric-primary text-on-surface-variant ml-2">@ {Number(tx.buyPricePerUnit).toLocaleString()} {pot.currency}</span>
                          </div>
                          {tx.notes && <span className="text-[10px] text-white/40 block">Ghi chú: {tx.notes}</span>}
                        </div>
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openEditTxModal(tx)}
                            className="text-white/60 hover:text-metallic-gold transition-colors"
                            title="Sửa giao dịch"
                          >
                            <span className="material-symbols-outlined text-xs">edit</span>
                          </button>
                          <button
                            onClick={() => handleDeleteTx(tx.transactionId)}
                            className="text-white/60 hover:text-rose-400 transition-colors"
                            title="Xóa giao dịch"
                          >
                            <span className="material-symbols-outlined text-xs">delete</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Pot Action Footer */}
                <div className="flex gap-2 w-full mt-2">
                  <button
                    onClick={() => openEditModal(pot)}
                    className="flex-1 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-semibold text-xs py-2 rounded-md transition-all flex items-center justify-center gap-1"
                    title="Chỉnh sửa thông tin hũ"
                  >
                    <span className="material-symbols-outlined text-sm">edit</span>
                    Sửa
                  </button>
                  <button
                    onClick={() => handleDeletePot(pot.id, pot.title)}
                    className="flex-1 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-400 font-semibold text-xs py-2 rounded-md transition-all flex items-center justify-center gap-1"
                    title="Xóa hũ này"
                  >
                    <span className="material-symbols-outlined text-sm">delete</span>
                    Xóa
                  </button>
                  <button
                    onClick={() => {
                      setSelectedPotId(pot.id);
                      setTxQuantity(pot.inputUnit === 'VND' ? 1000000 : 1000);
                      setTxBuyPrice(pot.currentUnitPrice || 1.0);
                      setIsTxModalOpen(true);
                    }}
                    className="flex-[2] bg-gold-gradient text-bg-canvas font-bold text-xs py-2 rounded-md transition-all flex items-center justify-center gap-1 shadow-md"
                  >
                    <span className="material-symbols-outlined text-sm">add</span>
                    Nhập thêm
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Create Pot Dialog */}
      {isAddPotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="metal-panel w-full max-w-md p-6 rounded-xl border border-white/10 shadow-2xl">
            <h2 className="text-white font-bold mb-4 font-headline-dashboard">Tạo Hũ Tiền Mới</h2>
            <form onSubmit={handleCreateCashPot} className="space-y-4 text-xs">
              {/* SECTION 1: THÔNG TIN HŨ TÀI SẢN */}
              <div className="space-y-3 bg-white/5 p-3 rounded-lg border border-white/10">
                <h3 className="text-metallic-gold font-bold text-[10px] uppercase tracking-wider border-b border-white/5 pb-1">
                  SECTION 1: THÔNG TIN HŨ TÀI SẢN (GENERAL POT IDENTIFICATION)
                </h3>
                <div>
                  <label className="text-[#94A3B8] font-label-ui block mb-1">1. Tên Hũ Tiền (Pot Name)</label>
                  <input
                    type="text"
                    required
                    value={potTitle}
                    onChange={e => setPotTitle(e.target.value)}
                    placeholder="VD: Hũ ngoại tệ USD dự phòng"
                    className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                  />
                </div>
                <div>
                  <label className="text-[#94A3B8] font-label-ui block mb-1">2. Tiền Tệ Quy Đổi Đầu Ra (Output Currency)</label>
                  <select
                    value={potCurrency}
                    onChange={e => setPotCurrency(e.target.value as CurrencyType)}
                    className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                  >
                    <option value="VND">VND (Việt Nam Đồng)</option>
                    <option value="USD">USD (Đô la Mỹ)</option>
                  </select>
                </div>
              </div>

              {/* SECTION 2: ĐẶC TÍNH SẢN PHẨM & ĐƠN VỊ */}
              <div className="space-y-3 bg-white/5 p-3 rounded-lg border border-white/10">
                <h3 className="text-metallic-gold font-bold text-[10px] uppercase tracking-wider border-b border-white/5 pb-1">
                  SECTION 2: ĐẶC TÍNH SẢN PHẨM & ĐƠN VỊ (ASSET & UNIT SPEC)
                </h3>
                <div>
                  <label className="text-[#94A3B8] font-label-ui block mb-1">3. Loại Tiền Mặt / Ngoại Tệ (Input Category / Input Unit)</label>
                  <select
                    value={inputUnit}
                    onChange={e => {
                      const val = e.target.value as any;
                      setInputUnit(val);
                      if (val === 'USD') {
                        setScrapeUrl('https://open.er-api.com/v6/latest/USD');
                      } else if (val === 'EUR') {
                        setScrapeUrl('https://open.er-api.com/v6/latest/USD'); // shared api
                      } else {
                        setScrapeUrl('');
                      }
                    }}
                    className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                  >
                    <option value="USD">USD (Đô la Mỹ)</option>
                    <option value="EUR">EUR (Euro)</option>
                    <option value="VND">VND (Việt Nam Đồng)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[#94A3B8] font-label-ui block mb-1">4. Từ Khóa Tìm Kiếm (Product Keyword)</label>
                  <input
                    type="text"
                    value={customSelector}
                    onChange={e => setCustomSelector(e.target.value)}
                    placeholder="VD: USD"
                    className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                  />
                </div>
                <div>
                  <label className="text-[#94A3B8] font-label-ui block mb-1">5. Chi Nhánh / Khu Vực (Branch / Location Filter)</label>
                  <input
                    type="text"
                    value={potLocation}
                    onChange={e => setPotLocation(e.target.value)}
                    placeholder="VD: Hồ Chí Minh"
                    className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                  />
                </div>
              </div>

              {/* SECTION 3: NGUỒN CÀO TỶ GIÁ TỰ ĐỘNG */}
              <div className="space-y-3 bg-white/5 p-3 rounded-lg border border-white/10">
                <h3 className="text-metallic-gold font-bold text-[10px] uppercase tracking-wider border-b border-white/5 pb-1">
                  SECTION 3: NGUỒN CÀO TỶ GIÁ TỰ ĐỘNG (SCRAPER INTEGRATION)
                </h3>
                <div>
                  <label className="text-[#94A3B8] font-label-ui block mb-1">6. URL Nguồn Lấy Tỷ Giá Trực Tiếp (Live Price Scraping URL)</label>
                  <input
                    type="url"
                    value={scrapeUrl}
                    onChange={e => setScrapeUrl(e.target.value)}
                    placeholder="https://open.er-api.com/v6/latest/USD"
                    className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                  />
                  <span className="text-[10px] text-on-surface-variant/75 mt-1 block">
                    * Mẹo: Bạn có thể nhấn F12 (Network tab) trên trang web nguồn để tìm chính xác link API/XML lấy dữ liệu giá thực tế.
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button type="button" onClick={() => setIsAddPotModalOpen(false)} className="px-3 py-1.5 text-white bg-white/10 rounded">Hủy</button>
                <button type="submit" className="px-4 py-1.5 bg-gold-gradient text-bg-canvas font-bold rounded">Tạo Hũ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Transaction Dialog */}
      {isTxModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="metal-panel w-full max-w-md p-6 rounded-xl border border-white/10 shadow-2xl">
            <h2 className="text-white font-bold mb-4 font-headline-dashboard">Nhập Giao Dịch Mới Vào Hũ</h2>
            <form onSubmit={handleAddTransactionToPot} className="space-y-3 text-xs">
              <div>
                <label className="text-on-surface-variant block mb-1">Số lượng ({pots.find(p => p.id === selectedPotId)?.inputUnit || 'USD'})</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={txQuantity}
                  onChange={e => setTxQuantity(Number(e.target.value))}
                  className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                />
              </div>
              <div>
                <label className="text-on-surface-variant block mb-1">
                  Tỷ Giá Mua / 1 Đơn Vị ({pots.find(p => p.id === selectedPotId)?.currency || 'VND'})
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={txBuyPrice}
                  onChange={e => setTxBuyPrice(Number(e.target.value))}
                  className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                />
              </div>
              <div>
                <label className="text-on-surface-variant block mb-1">Ghi chú (Tùy chọn)</label>
                <input
                  type="text"
                  value={txNotes}
                  onChange={e => setTxNotes(e.target.value)}
                  placeholder="VD: Gửi thêm tiền lãi"
                  className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setIsTxModalOpen(false)} className="px-3 py-1.5 text-white bg-white/10 rounded">Hủy</button>
                <button type="submit" className="px-4 py-1.5 bg-gold-gradient text-bg-canvas font-bold rounded">Ghi Nhận Giao Dịch</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Edit Pot Dialog */}
      {isEditPotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="metal-panel w-full max-w-md p-6 rounded-xl border border-white/10 shadow-2xl">
            <h2 className="text-white font-bold mb-4 font-headline-dashboard">Chỉnh Sửa Thông Tin Hũ Tiền Tệ</h2>
            <form onSubmit={handleEditCashPot} className="space-y-4 text-xs">
              {/* SECTION 1: THÔNG TIN HŨ TÀI SẢN */}
              <div className="space-y-3 bg-white/5 p-3 rounded-lg border border-white/10">
                <h3 className="text-metallic-gold font-bold text-[10px] uppercase tracking-wider border-b border-white/5 pb-1">
                  SECTION 1: THÔNG TIN HŨ TÀI SẢN (GENERAL POT IDENTIFICATION)
                </h3>
                <div>
                  <label className="text-[#94A3B8] font-label-ui block mb-1">1. Tên Hũ Tiền (Pot Name)</label>
                  <input
                    type="text"
                    required
                    value={editPotTitle}
                    onChange={e => setEditPotTitle(e.target.value)}
                    placeholder="VD: Hũ ngoại tệ USD dự phòng"
                    className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                  />
                </div>
                <div>
                  <label className="text-[#94A3B8] font-label-ui block mb-1">2. Tiền Tệ Quy Đổi Đầu Ra (Output Currency)</label>
                  <select
                    value={editPotCurrency}
                    onChange={e => setEditPotCurrency(e.target.value as CurrencyType)}
                    className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                  >
                    <option value="VND">VND (Việt Nam Đồng)</option>
                    <option value="USD">USD (Đô la Mỹ)</option>
                  </select>
                </div>
              </div>

              {/* SECTION 2: ĐẶC TÍNH SẢN PHẨM & ĐƠN VỊ */}
              <div className="space-y-3 bg-white/5 p-3 rounded-lg border border-white/10">
                <h3 className="text-metallic-gold font-bold text-[10px] uppercase tracking-wider border-b border-white/5 pb-1">
                  SECTION 2: ĐẶC TÍNH SẢN PHẨM & ĐƠN VỊ (ASSET & UNIT SPEC)
                </h3>
                <div>
                  <label className="text-[#94A3B8] font-label-ui block mb-1">3. Loại Tiền Mặt / Ngoại Tệ (Input Category / Input Unit)</label>
                  <select
                    disabled
                    value={pots.find(p => p.id === editingPotId)?.inputUnit || 'USD'}
                    className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold opacity-60"
                  >
                    <option value="USD">USD (Đô la Mỹ)</option>
                    <option value="EUR">EUR (Euro)</option>
                    <option value="VND">VND (Việt Nam Đồng)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[#94A3B8] font-label-ui block mb-1">4. Từ Khóa Tìm Kiếm (Product Keyword)</label>
                  <input
                    type="text"
                    value={editCustomSelector}
                    onChange={e => setEditCustomSelector(e.target.value)}
                    placeholder="VD: USD"
                    className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                  />
                </div>
                <div>
                  <label className="text-[#94A3B8] font-label-ui block mb-1">5. Chi Nhánh / Khu Vực (Branch / Location Filter)</label>
                  <input
                    type="text"
                    value={editPotLocation}
                    onChange={e => setEditPotLocation(e.target.value)}
                    placeholder="VD: Hồ Chí Minh"
                    className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                  />
                </div>
              </div>

              {/* SECTION 3: NGUỒN CÀO TỶ GIÁ TỰ ĐỘNG */}
              <div className="space-y-3 bg-white/5 p-3 rounded-lg border border-white/10">
                <h3 className="text-metallic-gold font-bold text-[10px] uppercase tracking-wider border-b border-white/5 pb-1">
                  SECTION 3: NGUỒN CÀO TỶ GIÁ TỰ ĐỘNG (SCRAPER INTEGRATION)
                </h3>
                <div>
                  <label className="text-[#94A3B8] font-label-ui block mb-1">6. URL Nguồn Lấy Tỷ Giá Trực Tiếp (Live Price Scraping URL)</label>
                  <input
                    type="url"
                    value={editScrapeUrl}
                    onChange={e => setEditScrapeUrl(e.target.value)}
                    placeholder="https://open.er-api.com/v6/latest/USD"
                    className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button type="button" onClick={() => setIsEditPotModalOpen(false)} className="px-3 py-1.5 text-white bg-white/10 rounded">Hủy</button>
                <button type="submit" className="px-4 py-1.5 bg-gold-gradient text-bg-canvas font-bold rounded">Lưu Thay Đổi</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Edit Transaction Dialog */}
      {isEditTxModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="metal-panel w-full max-w-md p-6 rounded-xl border border-white/10 shadow-2xl">
            <h2 className="text-white font-bold mb-4 font-headline-dashboard">Chỉnh Sửa Giao Dịch Tiền Tệ</h2>
            <form onSubmit={handleEditTransaction} className="space-y-4 text-xs">
              <div>
                <label className="text-[#94A3B8] font-label-ui block mb-1">Số lượng</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editTxQuantity}
                  onChange={e => setEditTxQuantity(parseFloat(e.target.value) || 0)}
                  className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                />
              </div>
              <div>
                <label className="text-[#94A3B8] font-label-ui block mb-1">Giá Mua Mới (Tỷ giá quy đổi đầu ra)</label>
                <input
                  type="number"
                  required
                  value={editTxBuyPrice}
                  onChange={e => setEditTxBuyPrice(parseFloat(e.target.value) || 0)}
                  className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                />
              </div>
              <div>
                <label className="text-[#94A3B8] font-label-ui block mb-1">Ghi chú (Tùy chọn)</label>
                <input
                  type="text"
                  value={editTxNotes}
                  onChange={e => setEditTxNotes(e.target.value)}
                  className="w-full bg-black/60 border border-white/10 rounded p-2 text-white outline-none focus:border-metallic-gold"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button type="button" onClick={() => setIsEditTxModalOpen(false)} className="px-3 py-1.5 text-white bg-white/10 rounded">Hủy</button>
                <button type="submit" className="px-4 py-1.5 bg-gold-gradient text-bg-canvas font-bold rounded">Lưu Thay Đổi</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}