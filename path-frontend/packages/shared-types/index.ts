export interface User {
  userId: string;
  email: string;
  fullName: string | null;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type CurrencyType = 'VND' | 'USD' | 'EUR' | 'GOLD_TAEL';
export type AssetCategory = 'GOLD' | 'FOREX' | 'CASH' | 'CRYPTO';

export interface DashboardBlock {
  blockId: string;
  userId: string;
  title: string;
  currency: CurrencyType;
  scrapeTargetUrl: string | null;
  customSelector: string | null;
  gridX: number;
  gridY: number;
  gridW: number;
  gridH: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Asset {
  assetId: string;
  blockId: string;
  assetName: string;
  assetCategory: AssetCategory;
  latestScrapedPrice: number;
  lastScrapedAt: string | null;
  createdAt?: string;
}

export interface Transaction {
  transactionId: string;
  assetId: string;
  quantity: number;
  buyPricePerUnit: number;
  totalCost: number;
  purchaseDate: string;
  notes: string | null;
  createdAt?: string;
}

export interface PriceHistory {
  historyId: string;
  assetId: string;
  price: number;
  recordedAt: string;
}

export interface DashboardBlockDetails extends DashboardBlock {
  assets: Asset[];
}

export interface ValuationDetails {
  totalValueVND: number;
  totalValueUSD: number;
  netProfitLossVND: number;
  netProfitLossPercentage: number;
}
