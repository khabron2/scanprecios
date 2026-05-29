/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Product {
  id: string;          // IDArticulos
  code: string;        // Codigo
  brand: string;       // Marca
  description: string; // Descipcion
  unit: string;        // Unid.
  price: number;       // Precio
  photo: string;       // Foto
}

export interface CommerceData {
  name: string;
  supermarket: string;
  address: string;
  locality: string;
  owner: string;
  cuit: string;
  phone: string;
  observations: string;
  inspector: string;
  date: string;
  time: string;
}

export type ScanState = 'found' | 'new' | 'updated';

export interface ScannedProduct {
  id: string; // unique scan ID or product ID
  code: string;
  brand: string;
  description: string;
  unit: string;
  originalPrice: number;
  currentPrice: number;
  quantity: number;
  state: ScanState;
  observations: string;
  photo: string;
  scannedAt: string; // HH:MM:SS
}

export interface ControlSession {
  id: string;
  commerce: CommerceData;
  scannedProducts: ScannedProduct[];
  completed: boolean;
  completedAt?: string;
}

export interface AppSettings {
  googleAppsScriptUrl: string;
  autoScan: boolean;
  beepEnabled: boolean;
  vibrateEnabled: boolean;
  simulationMode: boolean;
  logoUrl: string;
}

export interface ControlHistoryItem {
  id: string;
  commerce: CommerceData;
  totalProducts: number;
  newProducts: number;
  updatedProducts: number;
  totalAmount: number;
  completedAt: string;
  scannedProducts: ScannedProduct[];
}
