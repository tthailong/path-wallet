import axios from 'axios';

// Get API Gateway URL from environment variable or default to local API gateway
const env = (import.meta as any).env || {};
const API_URL = env.VITE_API_GATEWAY_URL || env.PUBLIC_API_GATEWAY_URL || env.API_GATEWAY_URL || 'http://localhost:8080';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically inject JWT token from localStorage if available
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('path_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// ── 429 Rate-Limit & Cold-Start Retry Interceptor ────────────────────────────
// Adds exponential backoff with randomized jitter to prevent rate-limit request storms.
const MAX_RETRIES = 3;
const BASE_BACKOFF_MS = 2500; // 2.5s base delay

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;

    // Only retry on 429 Too Many Requests, and ensure config exists
    if (error.response?.status !== 429 || !config) {
      return Promise.reject(error);
    }

    // Track retry count on the request config itself
    config.__retryCount = (config.__retryCount ?? 0) + 1;
    if (config.__retryCount > MAX_RETRIES) {
      return Promise.reject(error);
    }

    // Respect Retry-After header if present; otherwise use exponential backoff + jitter
    const retryAfterHeader = error.response.headers?.['retry-after'];
    let retryAfterMs: number;

    if (retryAfterHeader) {
      retryAfterMs = parseInt(retryAfterHeader, 10) * 1000;
    } else {
      // Exponential backoff: 2.5s -> 5s -> 10s + random jitter between 100ms and 800ms
      const exponential = BASE_BACKOFF_MS * Math.pow(2, config.__retryCount - 1);
      const jitter = Math.floor(Math.random() * 700) + 100;
      retryAfterMs = exponential + jitter;
    }

    console.warn(
      `[API] Rate limited (429) — retrying (${config.__retryCount}/${MAX_RETRIES}) in ${Math.round(retryAfterMs / 1000)}s for ${config.url}`
    );

    await new Promise((resolve) => setTimeout(resolve, retryAfterMs));
    return apiClient(config);
  }
);

// Auth API client
export const authApi = {
  ping: async () => {
    const response = await apiClient.get('/actuator/health', { timeout: 90000 });
    return response.data;
  },

  // Safe warmup: Run sequential requests with 1.5s delay to avoid triggering burst rate limits
  warmupAll: async () => {
    // Respect VITE_SKIP_SERVER_WARMUP or PUBLIC_SKIP_SERVER_WARMUP when true
    if (env.VITE_SKIP_SERVER_WARMUP === 'true' || env.PUBLIC_SKIP_SERVER_WARMUP === 'true') {
      return;
    }

    // First ping Gateway health
    try {
      await apiClient.get('/actuator/health', { timeout: 90000 });
    } catch {
      // Ignore errors if gateway is still starting up
    }

    // Warm up backend microservices sequentially with 1.5s gaps
    const warmTargets = [
      '/api/v1/wallet/blocks',
    ];

    for (const url of warmTargets) {
      await new Promise((resolve) => setTimeout(resolve, 1500)); // 1.5s delay between pings
      try {
        await apiClient.get(url, { timeout: 90000 });
      } catch {
        // Swallow cold start / auth errors to prevent blocking the UI
      }
    }
  },

  login: async (email: string, password_hash: string) => {
    const response = await apiClient.post('/api/v1/auth/login', { email, password: password_hash });
    return response.data; // Expected response: { token: string, ... }
  },
  register: async (email: string, password_hash: string, fullName: string, captchaToken: string) => {
    const response = await apiClient.post('/api/v1/auth/register', { email, password: password_hash, fullName, captchaToken });
    return response.data;
  },
  verify: async (email: string, code: string) => {
    const response = await apiClient.post('/api/v1/auth/verify', { email, code });
    return response.data;
  },
  forgotPassword: async (email: string) => {
    const response = await apiClient.post('/api/v1/auth/forgot-password', { email });
    return response.data;
  },
  resetPassword: async (token: string, newPassword_hash: string) => {
    const response = await apiClient.post('/api/v1/auth/reset-password', { token, newPassword: newPassword_hash });
    return response.data;
  },
  getProfile: async () => {
    const response = await apiClient.get('/api/v1/users/profile');
    return response.data;
  },
  updateProfile: async (data: { fullName?: string; password?: string; code?: string }) => {
    const response = await apiClient.put('/api/v1/users/profile', data);
    return response.data;
  },
  sendPasswordUpdateCode: async () => {
    const response = await apiClient.post('/api/v1/users/profile/password-code');
    return response.data;
  }
};

// Wallet API client
export const walletApi = {
  getBlocks: async () => {
    const response = await apiClient.get('/api/v1/wallet/blocks');
    return response.data;
  },
  createBlock: async (data: { title: string; currency: string; scrapeTargetUrl?: string; customSelector?: string; gridX?: number; gridY?: number; gridW?: number; gridH?: number }) => {
    const response = await apiClient.post('/api/v1/wallet/blocks', data);
    return response.data;
  },
  updateBlock: async (blockId: string, data: { title: string; currency: string; scrapeTargetUrl?: string; customSelector?: string; gridX?: number; gridY?: number; gridW?: number; gridH?: number }) => {
    const response = await apiClient.put(`/api/v1/wallet/blocks/${blockId}`, data);
    return response.data;
  },
  deleteBlock: async (blockId: string) => {
    const response = await apiClient.delete(`/api/v1/wallet/blocks/${blockId}`);
    return response.data;
  },
  createAsset: async (blockId: string, data: { assetName: string; assetCategory: string; latestScrapedPrice?: number }) => {
    const response = await apiClient.post(`/api/v1/wallet/blocks/${blockId}/assets`, data);
    return response.data;
  },
  getAssets: async (blockId: string) => {
    const response = await apiClient.get(`/api/v1/wallet/blocks/${blockId}/assets`);
    return response.data;
  },
  getSparkline: async (assetId: string) => {
    const response = await apiClient.get(`/api/v1/wallet/assets/${assetId}/sparkline`);
    return response.data;
  },
  logPrice: async (assetId: string, price: number) => {
    const response = await apiClient.post(`/api/v1/wallet/assets/${assetId}/prices`, null, {
      params: { price }
    });
    return response.data;
  },
  getBlockValuation: async (blockId: string) => {
    const response = await apiClient.get(`/api/v1/wallet/blocks/${blockId}/valuation`);
    return response.data;
  },
  createTransaction: async (data: { assetId: string; quantity: number; buyPricePerUnit: number; notes?: string }) => {
    const { assetId, ...rest } = data;
    const response = await apiClient.post(`/api/v1/wallet/assets/${assetId}/transactions`, rest);
    return response.data;
  },
  getValuation: async () => {
    const response = await apiClient.get('/api/v1/wallet/valuation');
    return response.data;
  },
  updateTransaction: async (transactionId: string, data: { quantity: number; buyPricePerUnit: number; notes?: string }) => {
    const response = await apiClient.put(`/api/v1/wallet/transactions/${transactionId}`, data);
    return response.data;
  },
  deleteTransaction: async (transactionId: string) => {
    await apiClient.delete(`/api/v1/wallet/transactions/${transactionId}`);
  }
};

// Scraper API client
export const scraperApi = {
  scrapeGold: async (
    sjcUrl: string,
    pnjUrl: string,
    sjcKeyword: string,
    sjcLocation: string,
    pnjKeyword: string,
    pnjLocation: string
  ) => {
    const response = await apiClient.get('/api/v1/scrape/gold', {
      params: {
        sjc_url: sjcUrl,
        pnj_url: pnjUrl,
        sjc_keyword: sjcKeyword,
        sjc_location: sjcLocation,
        pnj_keyword: pnjKeyword,
        pnj_location: pnjLocation
      }
    });
    return response.data;
  },
  scrapeForex: async (forexUrl: string) => {
    const response = await apiClient.get('/api/v1/scrape/forex', { params: { forex_url: forexUrl } });
    return response.data;
  },
  scrapeCustom: async (url: string, selector: string) => {
    const response = await apiClient.post('/api/v1/scrape/custom', { url, selector });
    return response.data;
  }
};
