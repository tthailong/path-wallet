import { useState, useEffect, useRef } from 'react';
import { authApi } from 'shared-api';

interface AuthPageProps {
  onLoginSuccess: (token: string) => void;
}

export default function AuthPage({ onLoginSuccess }: AuthPageProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Verification sub-view state
  const [showVerify, setShowVerify] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyEmail, setVerifyEmail] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  // If VITE_SKIP_SERVER_WARMUP=true (local dev / Docker), server is assumed
  // to always be ready — skip the warmup ping entirely so login is never blocked.
  const env = import.meta.env;
  const skipWarmup = env.VITE_SKIP_SERVER_WARMUP === 'true' || env.PUBLIC_SKIP_SERVER_WARMUP === 'true' || env.SKIP_SERVER_WARMUP === 'true';
  const [isServerReady, setIsServerReady] = useState(skipWarmup);
  const [isServerWakingUp, setIsServerWakingUp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string>('');
  const warmupExecuted = useRef(false);

  useEffect(() => {
    // Inject Turnstile script
    const scriptId = 'cloudflare-turnstile-script';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }

    // Skip warmup ping in local/dev environments — server always ready instantly
    if (skipWarmup) return;

    if (warmupExecuted.current) return;
    warmupExecuted.current = true;

    let isSubscribed = true;
    let pollTimer: ReturnType<typeof setTimeout> | null = null;

    const slowTimer = setTimeout(() => {
      if (isSubscribed && !isServerReady) {
        setIsServerWakingUp(true);
      }
    }, 2000);

    const poll = async () => {
      try {
        await authApi.warmupAll();
        if (isSubscribed) {
          setIsServerReady(true);
          setIsServerWakingUp(false);
        }
      } catch {
        // Server not ready yet — schedule next attempt in 5 seconds
        if (isSubscribed) {
          pollTimer = setTimeout(poll, 5000);
        }
      }
    };

    poll();

    return () => {
      isSubscribed = false;
      clearTimeout(slowTimer);
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'register' && !showVerify) {
      const siteKey = env.VITE_TURNSTILE_SITE_KEY || env.PUBLIC_TURNSTILE_SITE_KEY || env.TURNSTILE_SITE_KEY;
      if (!siteKey) {
        console.warn("VITE_TURNSTILE_SITE_KEY environment variable is not defined");
        return;
      }

      const interval = setInterval(() => {
        if ((window as any).turnstile) {
          clearInterval(interval);
          try {
            (window as any).turnstile.render('#turnstile-container', {
              sitekey: siteKey,
              theme: 'dark',
              callback: (token: string) => {
                setCaptchaToken(token);
              },
            });
          } catch (e) {
            console.error("Turnstile render failed", e);
          }
        }
      }, 100);
      return () => clearInterval(interval);
    } else {
      setCaptchaToken('');
    }
  }, [activeTab, showVerify]);

  useEffect(() => {
    setShowPassword(false);
  }, [activeTab]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      const response = await authApi.login(email, password);
      if (response && response.token) {
        localStorage.setItem('path_token', response.token);
        onLoginSuccess(response.token);
      } else {
        setErrorMsg('Phản hồi từ máy chủ không hợp lệ.');
      }
    } catch (e: any) {
      console.error(e);
      if (e.response?.status === 429) {
        setErrorMsg('Hệ thống đang tạm thời giới hạn tần suất truy cập (429 Too Many Requests). Vui lòng chờ vài giây rồi thử lại.');
      } else {
        const detail = e.response?.data?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra email và mật khẩu.';
        setErrorMsg(detail);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!captchaToken) {
      setErrorMsg('Vui lòng hoàn thành xác minh CAPTCHA bảo mật.');
      return;
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).{12,}$/;
    if (!passwordRegex.test(password)) {
      setErrorMsg('Mật khẩu phải có tối thiểu 12 ký tự, bao gồm ít nhất: 1 chữ hoa, 1 chữ thường, 1 chữ số và 1 ký tự đặc biệt.');
      return;
    }

    setIsLoading(true);

    try {
      await authApi.register(email, password, fullName, captchaToken);
      setSuccessMsg('Đăng ký tài khoản thành công! Vui lòng nhập mã xác thực gửi qua Email.');
      setVerifyEmail(email);
      setShowVerify(true);
    } catch (e: any) {
      console.error(e);
      if (e.response?.status === 429) {
        setErrorMsg('Hệ thống đang tạm thời giới hạn tần suất truy cập (429 Too Many Requests). Vui lòng chờ vài giây rồi thử lại.');
      } else {
        const detail = e.response?.data?.message || 'Đăng ký thất bại. Email có thể đã được đăng ký.';
        setErrorMsg(detail);
      }
      // Reset captcha widget
      if ((window as any).turnstile) {
        (window as any).turnstile.reset('#turnstile-container');
        setCaptchaToken('');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      await authApi.verify(verifyEmail, verifyCode);
      setSuccessMsg('Xác thực tài khoản thành công! Bạn có thể đăng nhập ngay bây giờ.');
      setShowVerify(false);
      setActiveTab('login');
      setPassword('');
    } catch (e: any) {
      console.error(e);
      if (e.response?.status === 429) {
        setErrorMsg('Hệ thống đang tạm thời giới hạn tần suất truy cập (429 Too Many Requests). Vui lòng chờ vài giây rồi thử lại.');
      } else {
        const detail = e.response?.data?.message || 'Xác thực thất bại. Mã xác thực không chính xác hoặc đã hết hạn.';
        setErrorMsg(detail);
      }
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-bg-canvas relative overflow-hidden px-4">
      {/* Background ambient glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-metallic-gold/10 blur-[140px] rounded-full pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-[300px] h-[300px] bg-emerald-500/5 blur-[100px] rounded-full pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-surface-container-high border border-white/10 shadow-xl mb-4 text-metallic-gold">
            <span className="material-symbols-outlined text-[32px]">account_balance_wallet</span>
          </div>
          <h1 className="font-headline-dashboard text-2xl font-bold tracking-tight text-white">PATH Asset Tracker</h1>
          <p className="font-label-ui text-on-surface-variant text-xs mt-1">Hệ thống quản lý &amp; theo dõi tài sản cá nhân đa tiền tệ</p>
        </div>

        {/* Server waking-up status banner */}
        {isServerWakingUp && !isServerReady && (
          <div className="mb-4 p-3 bg-amber-950/40 border border-amber-500/20 text-amber-400 text-xs rounded-lg flex items-center gap-2">
            <span className="w-3.5 h-3.5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin shrink-0" />
            <span>Máy chủ Render đang khởi động (cold start). Vui lòng chờ trong giây lát...</span>
          </div>
        )}

        {/* Card Body */}
        <div className="bg-surface-container-high/80 backdrop-blur-xl border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl">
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

          {/* Verification Flow */}
          {showVerify ? (
            <div>
              <h2 className="font-headline-dashboard text-white mb-2 text-center text-lg">Xác thực Tài khoản</h2>
              <p className="text-on-surface-variant text-[11px] text-center mb-6">
                Vui lòng nhập mã OTP 6 chữ số gửi đến email <strong className="text-white">{verifyEmail}</strong>.
              </p>

              <form onSubmit={handleVerify} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="font-label-ui text-[#94A3B8] text-xs block" htmlFor="verify-code">
                    Mã xác nhận (6 chữ số)
                  </label>
                  <input
                    id="verify-code"
                    type="text"
                    required
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="123456"
                    className="w-full text-center bg-black/60 border border-white/10 rounded-md px-3 py-2 text-white font-mono text-lg tracking-[0.5em] focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading || verifyCode.length !== 6}
                  className="w-full py-2.5 rounded-lg bg-gold-gradient text-bg-canvas font-bold text-sm shadow-md hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:scale-100 disabled:pointer-events-none mt-6"
                >
                  {isLoading && <span className="w-4 h-4 border-2 border-bg-canvas border-t-transparent rounded-full animate-spin" />}
                  <span>Xác nhận mã OTP</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowVerify(false)}
                  className="w-full text-center text-xs text-on-surface-variant/80 hover:text-white mt-4 transition-colors font-medium"
                >
                  Quay lại Đăng ký
                </button>
              </form>
            </div>
          ) : (
            /* Login & Register Tabs */
            <div>
              <div className="flex bg-black/40 rounded-lg p-1 border border-white/5 mb-6 bg-surface-container-low" role="tablist">
                <button
                  role="tab"
                  aria-selected={activeTab === 'login'}
                  onClick={() => {
                    setActiveTab('login');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all ${
                    activeTab === 'login'
                      ? 'bg-gold-gradient text-bg-canvas shadow-sm'
                      : 'text-on-surface-variant hover:text-white'
                  }`}
                >
                  Đăng nhập
                </button>
                <button
                  role="tab"
                  aria-selected={activeTab === 'register'}
                  onClick={() => {
                    setActiveTab('register');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all ${
                    activeTab === 'register'
                      ? 'bg-gold-gradient text-bg-canvas shadow-sm'
                      : 'text-on-surface-variant hover:text-white'
                  }`}
                >
                  Đăng ký
                </button>
              </div>

              {activeTab === 'login' ? (
                /* Login Form */
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="font-label-ui text-[#94A3B8] text-xs block" htmlFor="login-email">
                      Địa chỉ Email
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nguyenvana@gmail.com"
                      className="w-full bg-black/60 border border-white/10 rounded-md px-3 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-label-ui text-[#94A3B8] text-xs block" htmlFor="login-password">
                      Mật khẩu
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-black/60 border border-white/10 rounded-md pl-3 pr-10 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-white transition-colors"
                      >
                        <span className="material-symbols-outlined text-[20px] select-none block">
                          {showPassword ? 'visibility' : 'visibility_off'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-2.5 rounded-lg bg-gold-gradient text-bg-canvas font-bold text-sm shadow-md hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-6"
                  >
                    {isLoading && <span className="w-4 h-4 border-2 border-bg-canvas border-t-transparent rounded-full animate-spin" />}
                    <span>{isServerWakingUp && !isServerReady ? 'Đang kích hoạt máy chủ Render... (Có thể đăng nhập ngay)' : 'Đăng nhập hệ thống'}</span>
                  </button>
                </form>
              ) : (
                /* Register Form */
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="font-label-ui text-[#94A3B8] text-xs block" htmlFor="reg-name">
                      Họ và Tên
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nguyễn Văn A"
                      className="w-full bg-black/60 border border-white/10 rounded-md px-3 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-label-ui text-[#94A3B8] text-[#94A3B8] text-xs block" htmlFor="reg-email">
                      Địa chỉ Email
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full bg-black/60 border border-white/10 rounded-md px-3 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-label-ui text-[#94A3B8] text-xs block" htmlFor="reg-password">
                      Mật khẩu
                    </label>
                    <div className="relative">
                      <input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={12}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-black/60 border border-white/10 rounded-md pl-3 pr-10 py-2 text-white font-input-text focus:border-metallic-gold focus:ring-1 focus:ring-metallic-gold outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-white transition-colors"
                      >
                        <span className="material-symbols-outlined text-[20px] select-none block">
                          {showPassword ? 'visibility' : 'visibility_off'}
                        </span>
                      </button>
                    </div>
                    <p className="text-[10px] text-[#94A3B8] mt-1 leading-normal">
                      * Yêu cầu: tối thiểu 12 ký tự, ít nhất 1 chữ hoa, 1 chữ thường, 1 chữ số, 1 ký tự đặc biệt.
                    </p>
                  </div>

                  {/* Turnstile Container */}
                  <div className="flex justify-center py-2">
                    <div id="turnstile-container" />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-2.5 rounded-lg bg-gold-gradient text-bg-canvas font-bold text-sm shadow-md hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-6"
                  >
                    {isLoading && <span className="w-4 h-4 border-2 border-bg-canvas border-t-transparent rounded-full animate-spin" />}
                    <span>{isServerWakingUp && !isServerReady ? 'Đang kích hoạt máy chủ Render...' : 'Đăng ký tài khoản mới'}</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
