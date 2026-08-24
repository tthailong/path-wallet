import { useState, useEffect } from 'react';
import { authApi } from 'shared-api';

interface SettingsPageProps {
  userProfile: { fullName: string; email: string } | null;
  onProfileUpdate: () => Promise<void>;
  onBackToDashboard: () => void;
  onLogout?: () => void;
}

export default function SettingsPage({
  userProfile,
  onProfileUpdate,
  onBackToDashboard,
  onLogout,
}: SettingsPageProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');

  // Password change states
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isPasswordSectionOpen, setIsPasswordSectionOpen] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [codeCountdown, setCodeCountdown] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Initialize fields
  useEffect(() => {
    if (userProfile) {
      setFullName(userProfile.fullName || '');
      setEmail(userProfile.email || '');
    }
  }, [userProfile]);

  // Countdown timer for resending code
  useEffect(() => {
    if (codeCountdown <= 0) return;
    const timer = setTimeout(() => {
      setCodeCountdown(codeCountdown - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [codeCountdown]);

  const handleSendCode = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSendingCode(true);
    try {
      await authApi.sendPasswordUpdateCode();
      setCodeSent(true);
      setCodeCountdown(60); // 60 seconds throttle
      setSuccessMsg('Mã xác thực đổi mật khẩu đã được gửi tới email của bạn. Vui lòng kiểm tra hộp thư!');
    } catch (e: any) {
      console.error(e);
      const detail = e.response?.data?.message || 'Không thể gửi mã xác thực. Vui lòng thử lại sau.';
      setErrorMsg(detail);
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    // Validate password if changing
    const isChangingPassword = newPassword.length > 0;
    if (isChangingPassword) {
      const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).{12,}$/;
      if (!passwordRegex.test(newPassword)) {
        setErrorMsg('Mật khẩu mới phải có tối thiểu 12 ký tự, bao gồm ít nhất: 1 chữ hoa, 1 chữ thường, 1 chữ số và 1 ký tự đặc biệt.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setErrorMsg('Mật khẩu mới và xác nhận mật khẩu không khớp.');
        return;
      }
      if (!verificationCode) {
        setErrorMsg('Vui lòng nhập mã xác thực email để đổi mật khẩu.');
        return;
      }
    }

    setIsLoading(true);
    try {
      const data: { fullName?: string; password?: string; code?: string } = {};
      if (fullName !== userProfile?.fullName) {
        data.fullName = fullName;
      }
      if (isChangingPassword) {
        data.password = newPassword;
        data.code = verificationCode;
      }

      if (Object.keys(data).length === 0) {
        setErrorMsg('Không có thay đổi nào cần lưu.');
        setIsLoading(false);
        return;
      }

      await authApi.updateProfile(data);
      await onProfileUpdate();

      setSuccessMsg('Cập nhật thông tin tài khoản thành công!');

      // Clear password inputs on success
      setNewPassword('');
      setConfirmPassword('');
      setVerificationCode('');
      setCodeSent(false);
      setIsPasswordSectionOpen(false);
    } catch (e: any) {
      console.error(e);
      const detail = e.response?.data?.message || 'Cập nhật thông tin thất bại. Vui lòng kiểm tra lại.';
      setErrorMsg(detail);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-canvas-padding flex items-start justify-center pb-24">
      <div className="w-full max-w-lg">
        {/* Header toolbar */}
        <div className="flex items-center gap-3 mb-6">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="bg-white/5 border border-white/10 hover:bg-white/10 text-white w-9 h-9 rounded-lg flex items-center justify-center transition-all"
            title="Quay lại Bảng điều khiển"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </button>
          <div>
            <h2 className="font-brand-display text-transparent bg-clip-text bg-gold-gradient text-2xl font-black drop-shadow-md">
              Thiết lập Tài khoản
            </h2>
            <p className="text-on-surface-variant text-[11px] font-bold uppercase tracking-widest">
              Thông tin cá nhân & Bảo mật
            </p>
          </div>
        </div>

        {/* Settings Card */}
        <div className="metal-panel rounded-xl shadow-2xl p-6 border border-white/10 relative">
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none rounded-xl" />

          {/* Feedback Messages */}
          {errorMsg && (
            <div className="mb-4 p-3 bg-red-950/40 border border-red-500/20 text-red-400 text-xs rounded-lg flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px] shrink-0">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 text-xs rounded-lg flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px] shrink-0">check_circle</span>
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSaveChanges} className="space-y-5 relative z-10">
            {/* Read-Only Email Field */}
            <div className="space-y-1.5">
              <label className="font-label-ui text-[#94A3B8] text-xs block">
                Địa chỉ Email (Không thể thay đổi)
              </label>
              <div className="w-full bg-white/5 border border-white/5 text-white/50 rounded-md px-3 py-2 text-xs font-input-text cursor-not-allowed select-none">
                {email || 'Chưa tải dữ liệu...'}
              </div>
            </div>

            {/* Display Name Field */}
            <div className="space-y-1.5">
              <label className="font-label-ui text-[#94A3B8] text-xs block" htmlFor="settings-name">
                Họ và Tên
              </label>
              <input
                id="settings-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="w-full bg-black/60 border border-white/10 rounded-md px-3 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
              />
            </div>

            {/* Toggle Password Update Section */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsPasswordSectionOpen(!isPasswordSectionOpen)}
                className="text-xs text-metallic-gold hover:text-metallic-gold/80 font-bold transition-all flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {isPasswordSectionOpen ? 'keyboard_arrow_up' : 'keyboard_arrow_down'}
                </span>
                {isPasswordSectionOpen ? 'Ẩn đổi mật khẩu' : 'Đổi mật khẩu tài khoản'}
              </button>
            </div>

            {/* Password Fields Area */}
            {isPasswordSectionOpen && (
              <div className="space-y-4 border-t border-white/5 pt-4">
                <div className="space-y-1.5">
                  <label className="font-label-ui text-[#94A3B8] text-xs block" htmlFor="settings-new-password">
                    Mật khẩu mới
                  </label>
                  <input
                    id="settings-new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-black/60 border border-white/10 rounded-md px-3 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
                  />
                  <p className="text-[10px] text-[#94A3B8] mt-1 leading-normal">
                    * Yêu cầu: tối thiểu 12 ký tự, ít nhất 1 chữ hoa, 1 chữ thường, 1 chữ số, 1 ký tự đặc biệt.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="font-label-ui text-[#94A3B8] text-xs block" htmlFor="settings-confirm-password">
                    Xác nhận mật khẩu mới
                  </label>
                  <input
                    id="settings-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-black/60 border border-white/10 rounded-md px-3 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
                  />
                </div>

                {/* Email Verification Section */}
                <div className="space-y-2 border-t border-white/5 pt-3">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <label className="font-label-ui text-[#94A3B8] text-xs block" htmlFor="settings-code">
                        Mã xác nhận gửi qua Email
                      </label>
                      <input
                        id="settings-code"
                        type="text"
                        maxLength={6}
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value)}
                        placeholder="Nhập 6 chữ số"
                        disabled={!codeSent}
                        className="w-full bg-black/60 border border-white/10 rounded-md px-3 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleSendCode}
                      disabled={isSendingCode || codeCountdown > 0}
                      className="bg-white/5 border border-white/10 text-white hover:bg-white/10 font-bold text-xs h-[38px] px-4 rounded-md transition-all whitespace-nowrap flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSendingCode && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                      <span>
                        {codeCountdown > 0
                          ? `Gửi lại sau (${codeCountdown}s)`
                          : codeSent
                          ? 'Gửi lại mã'
                          : 'Gửi mã xác nhận'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Action Footer Row */}
            <div className="flex gap-3 pt-4 border-t border-white/10">
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-gold-gradient text-bg-canvas font-bold text-xs py-2.5 rounded-md shadow-md hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading && <span className="w-4 h-4 border-2 border-bg-canvas border-t-transparent rounded-full animate-spin" />}
                Lưu thay đổi
              </button>

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="bg-red-950/30 border border-red-500/20 hover:bg-red-900/20 text-red-400 font-bold text-xs py-2.5 px-4 rounded-md transition-all"
                >
                  Đăng xuất
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
