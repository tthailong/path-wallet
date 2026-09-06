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

// ── Cold-Start Gateway Wakeup Retry Interceptor ──────────────────────────────
// Automatically retries on 502 (Bad Gateway), 503 (Service Unavailable), or 504 (Gateway Timeout).
// NEVER retries on 429 Rate Limits to prevent triggering rate-limit storms.
const MAX_RETRIES = 3;
const BASE_BACKOFF_MS = 3000;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const status = error.response?.status;

    // Retry only on 502, 503, or 504 gateway wake-up errors. DO NOT retry on 429.
    if (!config || (status !== 502 && status !== 503 && status !== 504)) {
      return Promise.reject(error);
    }

    config.__retryCount = (config.__retryCount ?? 0) + 1;
    if (config.__retryCount > MAX_RETRIES) {
      return Promise.reject(error);
    }

    const exponential = BASE_BACKOFF_MS * Math.pow(2, config.__retryCount - 1);
    const jitter = Math.floor(Math.random() * 700) + 100;
    const retryAfterMs = exponential + jitter;

    console.warn(
      `[API] Gateway wakeup error (${status}) — retrying (${config.__retryCount}/${MAX_RETRIES}) in ${Math.round(retryAfterMs / 1000)}s for ${config.url}`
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

  // Fire-and-forget parallel warmup across all 4 Render microservices
  warmupAll: async () => {
    if (env.VITE_SKIP_SERVER_WARMUP === 'true' || env.PUBLIC_SKIP_SERVER_WARMUP === 'true') {
      return;
    }

    const serviceUrls = [
      'https://path-api-gateway.onrender.com/actuator/health',
      'https://path-auth-service.onrender.com/actuator/health',
      'https://path-wallet-service.onrender.com/actuator/health',
      'https://path-scraper-service.onrender.com/actuator/health',
    ];

    // Fire-and-forget fetch with mode: 'no-cors' to wake all instances in parallel
    serviceUrls.forEach((url) => {
      fetch(url, { method: 'GET', mode: 'no-cors' }).catch(() => {});
    });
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
