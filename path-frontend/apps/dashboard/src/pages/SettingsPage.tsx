

interface SettingsPageProps {
  onBackToDashboard: () => void;
}

export default function SettingsPage({ onBackToDashboard }: SettingsPageProps) {
  return (
    <div className="flex-1 p-4 md:p-canvas-padding flex items-center justify-center">
      <div className="metal-panel p-8 rounded-xl max-w-lg text-center">
        <h2 className="font-brand-display text-transparent bg-clip-text bg-gradient-to-b from-[#D4AF37] to-[#AA7C11] mb-4">
          Thiết lập Hệ thống
        </h2>
        <p className="text-on-surface-variant text-[13px] font-block-header mb-6">
          Mục này đang phát triển. Bạn có thể sử dụng các chức năng quản lý, biểu đồ, và kết nối Web Scraper trực tiếp thông qua Bảng điều khiển chính.
        </p>
        <button 
          onClick={onBackToDashboard}
          className="bg-gold-gradient text-bg-canvas font-bold text-xs px-6 py-2 rounded shadow-md hover:brightness-110 transition-all"
        >
          Quay lại Bảng điều khiển
        </button>
      </div>
    </div>
  );
}
