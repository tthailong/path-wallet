import { useState, useEffect } from 'react';
import { CurrencyType } from 'shared-types';

export interface BlockConfig {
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
  mobileRowSpan?: number;
  colStart?: number;
  rowStart?: number;
  scrapeTargetUrl?: string | null;
  customSelector?: string | null;
}

interface WidgetCardProps {
  block: BlockConfig;
  editMode: boolean;
  draggedId: string | null;
  resizingId: string | null;
  handleDragStart: (e: React.DragEvent, id: string) => void;
  handleDragOver: (e: React.DragEvent, id: string) => void;
  handleDragEnd: () => void;
  handleResizeStart: (e: React.MouseEvent, id: string) => void;
}

export default function WidgetCard({
  block,
  editMode,
  draggedId,
  resizingId,
  handleDragStart,
  handleDragOver,
  handleDragEnd,
  handleResizeStart,
}: WidgetCardProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 640);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const activeRowSpan = isMobile ? (block.mobileRowSpan || block.rowSpan || 1) : (block.rowSpan || 1);

  const { line: linePath, area: areaPath } = (() => {
    const points = block.sparklinePoints;
    if (!points || points.length < 2) {
      return {
        line: "M0,50 L400,50",
        area: "M0,50 L400,50 L400,100 L0,100 Z"
      };
    }
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min;
    const width = 400;
    const height = 100;
    const padding = 15;
    const drawHeight = height - padding * 2;

    const coords = points.map((val, idx) => {
      const x = (idx / (points.length - 1)) * width;
      const ratio = range === 0 ? 0.5 : (val - min) / range;
      const y = height - padding - ratio * drawHeight;
      return { x, y };
    });

    const line = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const area = `${line} L400,100 L0,100 Z`;

    return { line, area };
  })();

  return (
    <article 
      id={block.id}
      className="rounded-xl metal-panel p-block-padding flex flex-col relative overflow-hidden group select-none dashboard-widget"
      draggable={editMode}
      onDragStart={(e) => handleDragStart(e, block.id)}
      onDragOver={(e) => handleDragOver(e, block.id)}
      onDragEnd={handleDragEnd}
      style={{
        '--col-span': block.colSpan || 4,
        '--row-span': block.rowSpan || 1,
        '--mobile-row-span': block.mobileRowSpan || block.rowSpan || 1,
        '--tablet-col-span': (block.colSpan && block.colSpan >= 8) ? 2 : 1,
        '--tablet-row-span': block.rowSpan || 1,
        // Snap resizing layout style
        transition: resizingId === block.id ? 'none' : 'all 0.15s ease-out',
        cursor: editMode ? (draggedId === block.id ? 'grabbing' : 'grab') : undefined,
        opacity: draggedId === block.id ? 0.6 : undefined,
      } as React.CSSProperties}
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
          block.trendDirection === 'down' ? 'text-trend-down' : 'text-white'
        } text-lg md:text-xl`}>
          {block.value}
        </span>
      </div>

      {/* Sparkline - only shown when block height (activeRowSpan) is greater than 1 */}
      {activeRowSpan > 1 ? (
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
              d={areaPath} 
              fill={`url(#gradient-${block.id})`}
              stroke="none" 
            />
            <path 
              d={linePath} 
              fill="none"
              stroke={block.trendDirection === 'up' ? '#E2E8F0' : '#EF4444'} 
              strokeWidth="2.5" 
            />
          </svg>
        </div>
      ) : null}
      
      {/* Resizing Handle - Thick White corner shape (Grip) active only in Edit Layout Mode */}
      {editMode ? (
        <div 
          className="absolute bottom-[3px] right-[3px] w-[18px] h-[18px] border-r-[4px] border-b-[4px] border-white cursor-se-resize rounded-br-md opacity-90 transition-all hover:scale-110 active:scale-95" 
          style={{ 
            borderRightColor: '#e0e3e4', 
            borderBottomColor: '#e0e3e4',
            boxShadow: '0 0 4px rgba(0,0,0,0.5)'
          }}
          draggable={false}
          onDragStart={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseDown={(e) => handleResizeStart(e, block.id)}
          title="Kéo để chỉnh kích thước"
        />
      ) : null}
    </article>
  );
}
