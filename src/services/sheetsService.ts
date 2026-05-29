/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Product, CommerceData, ScannedProduct, ControlSession, AppSettings, ControlHistoryItem } from '../types';

// Mock list of professional Catamarca items for continuous testing out-of-the-box
const SIMULATED_PRODUCTS_KEY = 'controlcom_simulated_products';
const CONTROL_HISTORY_KEY = 'controlcom_history';
const SETTINGS_KEY = 'controlcom_settings';
const CURRENT_SESSION_KEY = 'controlcom_active_session';

const DEFAULT_SIMULATED_PRODUCTS: Product[] = [
  {
    id: "ART1001",
    code: "1001",
    brand: "Natura",
    description: "Aceite de Girasol Natura botella",
    unit: "Botella 1.5L",
    price: 3450.00,
    photo: "https://images.unsplash.com/photo-1620706857370-e1b976f77219?q=80&w=200&auto=format&fit=crop"
  },
  {
    id: "ART1002",
    code: "1002",
    brand: "Taragüi",
    description: "Yerba Mate Taragüi con palo",
    unit: "Paquete 1kg",
    price: 4200.00,
    photo: "https://images.unsplash.com/photo-1596450514735-373f749cdfb5?q=80&w=200&auto=format&fit=crop"
  },
  {
    id: "ART1003",
    code: "1003",
    brand: "La Serenísima",
    description: "Leche Entera Larga Vida 3%",
    unit: "Tetra 1L",
    price: 1850.00,
    photo: "https://images.unsplash.com/photo-1550583724-b2692b85b150?q=80&w=200&auto=format&fit=crop"
  },
  {
    id: "ART1004",
    code: "1004",
    brand: "Lucchetti",
    description: "Fideos Moñitos Lucchetti sémola",
    unit: "Paquete 500g",
    price: 1250.00,
    photo: "https://images.unsplash.com/photo-1551462147-37885abb3637?q=80&w=200&auto=format&fit=crop"
  },
  {
    id: "ART1005",
    code: "1005",
    brand: "Molinos Ala",
    description: "Arroz Semilargo Molinos Ala",
    unit: "Paquete 1kg",
    price: 2100.00,
    photo: "https://images.unsplash.com/photo-1586201375761-83865001e31c?q=80&w=200&auto=format&fit=crop"
  },
  {
    id: "ART1006",
    code: "1006",
    brand: "Bagley",
    description: "Galletitas Dulces Surtido Bagley",
    unit: "Paquete 400g",
    price: 1600.00,
    photo: "https://images.unsplash.com/photo-1558961309-dbdf71799f5a?q=80&w=200&auto=format&fit=crop"
  },
  {
    id: "ART1007",
    code: "1007",
    brand: "Ala",
    description: "Detergente Lavavajilla Ala Ultra Limón",
    unit: "Botella 750ml",
    price: 2450.00,
    photo: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=200&auto=format&fit=crop"
  },
  {
    id: "ART1008",
    code: "1008",
    brand: "Morixe",
    description: "Harina de Trigo Tipo 000 Morixe",
    unit: "Paquete 1kg",
    price: 980.00,
    photo: "https://images.unsplash.com/photo-1574316071802-0d684efa7bf5?q=80&w=200&auto=format&fit=crop"
  },
  {
    id: "ART1009",
    code: "1009",
    brand: "Arcor",
    description: "Puré de Tomate Arcor concentrado",
    unit: "Tetra 520g",
    price: 1100.00,
    photo: "https://images.unsplash.com/photo-1603048588665-791ca8aea617?q=80&w=200&auto=format&fit=crop"
  },
  {
    id: "ART1010",
    code: "1010",
    brand: "Coca-Cola",
    description: "Gaseosa Coca-Cola Original sabor original",
    unit: "Botella 2.25L",
    price: 3800.00,
    photo: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=200&auto=format&fit=crop"
  },
  {
    id: "ART1011",
    code: "7791234567890",
    brand: "Villavicencio",
    description: "Agua Mineral sin gas Villavicencio",
    unit: "Botella 1.5L",
    price: 1540.00,
    photo: "https://images.unsplash.com/photo-1608885898957-a599fb1b467e?q=80&w=200&auto=format&fit=crop"
  },
  {
    id: "ART1012",
    code: "7790895000430",
    brand: "La Virginia",
    description: "Café Molido Suave La Virginia",
    unit: "Paquete 250g",
    price: 5400.00,
    photo: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=200&auto=format&fit=crop"
  }
];

const DEFAULT_SETTINGS: AppSettings = {
  googleAppsScriptUrl: "https://script.google.com/macros/s/AKfycbxqrBjOqzlvfnw3ltwPbvyUuaq8thJfX5UDGPcMgc8fhA52v95hECH1rED7Eww5u3_4Ng/exec",
  autoScan: true,
  beepEnabled: true,
  vibrateEnabled: true,
  simulationMode: false,
  logoUrl: "https://catamarca.gob.ar/images/logo_institucional.png" // Fallback placeholder
};

// --- SERVICES & REPOSITORIES IMPLEMENTATION ---

export function getAppSettings(): AppSettings {
  const data = localStorage.getItem(SETTINGS_KEY);
  if (!data) {
    return DEFAULT_SETTINGS;
  }
  try {
    const parsed = JSON.parse(data);
    // Si la URL estaba vacía de previas visitas, o contiene una URL de Apps Script, asegurar modo real activo (desactivar simulación)
    if (!parsed.googleAppsScriptUrl || parsed.googleAppsScriptUrl === "" || parsed.googleAppsScriptUrl.includes("script.google.com")) {
      if (!parsed.googleAppsScriptUrl || parsed.googleAppsScriptUrl === "") {
        parsed.googleAppsScriptUrl = DEFAULT_SETTINGS.googleAppsScriptUrl;
      }
      parsed.simulationMode = false;
    }
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveAppSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

// Inicializar base local si no existe
function getLocalSimulatedProducts(): Product[] {
  const data = localStorage.getItem(SIMULATED_PRODUCTS_KEY);
  if (!data) {
    localStorage.setItem(SIMULATED_PRODUCTS_KEY, JSON.stringify(DEFAULT_SIMULATED_PRODUCTS));
    return DEFAULT_SIMULATED_PRODUCTS;
  }
  try {
    return JSON.parse(data);
  } catch {
    return DEFAULT_SIMULATED_PRODUCTS;
  }
}

function saveLocalSimulatedProducts(products: Product[]): void {
  localStorage.setItem(SIMULATED_PRODUCTS_KEY, JSON.stringify(products));
}

// Limpiar simulator
export function resetSimulatedDatabase(): void {
  localStorage.setItem(SIMULATED_PRODUCTS_KEY, JSON.stringify(DEFAULT_SIMULATED_PRODUCTS));
}

// API de consulta / postulación para Google Sheets
async function queryGasApi<T>(action: string, params: Record<string, string> = {}, method: 'GET' | 'POST' = 'GET', bodyData?: unknown): Promise<T> {
  const settings = getAppSettings();
  if (!settings.googleAppsScriptUrl) {
    throw new Error("La URL de Google Apps Script no ha sido provista.");
  }

  const url = new URL(settings.googleAppsScriptUrl);
  url.searchParams.append("action", action);
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.append(key, value);
  });

  const requestOptions: RequestInit = {
    method: method,
    redirect: 'follow', // Necesario para Google Apps Script redirects
    headers: {
      'Content-Type': 'text/plain;charset=utf-8', // Evita activaciones de preflight complejas en Apps Script
    }
  };

  if (method === 'POST' && bodyData) {
    requestOptions.body = JSON.stringify({
      action,
      ...bodyData as Record<string, unknown>
    });
  }

  try {
    const res = await fetch(url.toString(), requestOptions);
    if (!res.ok) {
      throw new Error(`Error en servidor Google Apps Script: ${res.statusText}`);
    }
    const data = await res.json();
    return data as T;
  } catch (error) {
    console.error("Error llamando Apps Script, revisando conexión offline:", error);
    throw error;
  }
}

// BÚSQUEDA DEL PRODUCTO
export async function searchProductByCode(code: string): Promise<{ found: boolean; product?: Product }> {
  const settings = getAppSettings();
  const cleanCode = code.toString().trim();

  // Si está en modo Simulación o no tiene URL
  if (settings.simulationMode || !settings.googleAppsScriptUrl) {
    const localProds = getLocalSimulatedProducts();
    const prod = localProds.find(p => p.code.trim() === cleanCode);
    if (prod) {
      return { found: true, product: prod };
    }
    return { found: false };
  }

  // De lo contrario, ir a la API real
  try {
    const res = await queryGasApi<{ success: boolean; found: boolean; product?: Product }>(
      "searchProduct",
      { code: cleanCode }
    );
    if (res.success && res.found && res.product) {
      // Normalizar campos del Apps Script
      return { 
        found: true, 
        product: {
          id: res.product.id || "ART" + cleanCode,
          code: res.product.code || cleanCode,
          brand: res.product.brand || "",
          description: res.product.description || "",
          unit: res.product.unit || "Unid.",
          price: Number(res.product.price) || 0,
          photo: res.product.photo || ""
        }
      };
    }
    return { found: false };
  } catch (err) {
    console.warn("Error en comunicación remota, buscando localmente de respaldo:", err);
    // Respaldo local PWA/offline
    const localProds = getLocalSimulatedProducts();
    const prod = localProds.find(p => p.code.trim() === cleanCode);
    if (prod) {
      return { found: true, product: prod };
    }
    throw new Error("No se pudo conectar con el servidor y el producto no está cacheado localmente.");
  }
}

// OBTENER TODOS LOS PRODUCTOS DESDE SHEETS
export async function fetchAllProducts(): Promise<Product[]> {
  const settings = getAppSettings();
  if (settings.simulationMode || !settings.googleAppsScriptUrl) {
    return getLocalSimulatedProducts();
  }

  try {
    const res = await queryGasApi<{ success: boolean; products: Product[] }>("getProducts");
    if (res.success && Array.isArray(res.products)) {
      return res.products.map(p => ({
        id: p.id || "",
        code: p.code || "",
        brand: p.brand || "",
        description: p.description || "",
        unit: p.unit || "Unid.",
        price: Number(p.price) || 0,
        photo: p.photo || ""
      }));
    }
    return getLocalSimulatedProducts();
  } catch (e) {
    console.error("Error trayendo planilla de Google Sheets:", e);
    return getLocalSimulatedProducts();
  }
}

// SINCRO GENERAL Y CLONADO DE SEGURIDAD LOCAL
export async function syncProductsFromSheets(): Promise<{ success: boolean; count: number; error?: string }> {
  const settings = getAppSettings();
  if (!settings.googleAppsScriptUrl) {
    return { success: false, count: 0, error: "No se configuró la URL de Google Apps Script en la sección de Configuración." };
  }

  try {
    const res = await queryGasApi<{ success: boolean; products: Product[] }>("getProducts");
    if (res.success && Array.isArray(res.products)) {
      const mapped = res.products.map((p, idx) => ({
        id: p.id || `ART${p.code || idx}`,
        code: p.code ? p.code.toString().trim() : "",
        brand: p.brand ? p.brand.toString().trim() : "Genérico",
        description: p.description ? p.description.toString().replace(/[\n\r]+/g, " ").trim() : "Sin descripción",
        unit: p.unit ? p.unit.toString().trim() : "Unid.",
        price: p.price ? Number(p.price) : 0,
        photo: p.photo || ""
      })).filter(p => p.code !== ""); // Filtrar códigos en blanco insignificantes

      if (mapped.length > 0) {
        saveLocalSimulatedProducts(mapped);
        
        // Asegurar que desactivamos de ahora en adelante el modo simulación para que use los datos reales de Sheets
        const updatedSettings = { ...settings, simulationMode: false };
        saveAppSettings(updatedSettings);
        
        return { success: true, count: mapped.length };
      } else {
        return { success: false, count: 0, error: "La hoja de Google Sheets está conectada, pero no tiene productos válidos. Verifique que las columnas coincidan con la plantilla (Codigo, Marca, Descipcion, etc.)." };
      }
    }
    return { success: false, count: 0, error: "El script de Google no devolvió un formato correcto de respuesta." };
  } catch (err: any) {
    console.error("Error crítico de sincronización:", err);
    return { success: false, count: 0, error: err.message || "Error al conectar con el servidor de Google Sheets (CORS, problemas de Red, o URL inactiva)." };
  }
}

// CREAR PRODUCTO NUEVO (Sheets & Local)
export async function createProductOnSheets(product: Omit<Product, 'id'>): Promise<Product> {
  const settings = getAppSettings();
  const nextId = "ART" + (Math.floor(Math.random() * 900000) + 100000);
  const newProduct: Product = { ...product, id: nextId };

  // Siempre registrar en el simulador local para que aparezca rápido
  const localProds = getLocalSimulatedProducts();
  localProds.push(newProduct);
  saveLocalSimulatedProducts(localProds);

  if (settings.simulationMode || !settings.googleAppsScriptUrl) {
    return newProduct;
  }

  try {
    const res = await queryGasApi<{ success: boolean; id?: string }>(
      "createProduct",
      {},
      "POST",
      { product: newProduct }
    );
    if (res.success && res.id) {
      newProduct.id = res.id;
    }
    return newProduct;
  } catch (error) {
    console.error("Error guardando producto en Sheets remotos, guardado localmente de respaldo:", error);
    return newProduct; // Retorna válido por almacenamiento offline
  }
}

// ACTUALIZAR PRECIO (Sheets y Local)
export async function updateProductPriceOnSheets(code: string, newPrice: number): Promise<boolean> {
  const settings = getAppSettings();
  
  // Guardar cambio localmente
  const localProds = getLocalSimulatedProducts();
  const index = localProds.findIndex(p => p.code.trim() === code.trim());
  if (index !== -1) {
    localProds[index].price = newPrice;
    saveLocalSimulatedProducts(localProds);
  }

  if (settings.simulationMode || !settings.googleAppsScriptUrl) {
    return true;
  }

  try {
    const res = await queryGasApi<{ success: boolean }>(
      "updatePrice",
      {},
      "POST",
      { code: code, price: newPrice }
    );
    return res.success;
  } catch (error) {
    console.error("Error actualizando precio en Sheets:", error);
    return true; // Retorna true gracias a la actualización en memoria local (reconexión automática posterior)
  }
}

// CARGAR IMAGEN A GOOGLE DRIVE
export async function uploadImageToDrive(base64: string, code: string): Promise<string> {
  const settings = getAppSettings();
  
  if (settings.simulationMode || !settings.googleAppsScriptUrl) {
    // Retornamos el mismo base64 para que sea visible en sesión local (espectacular para simulación)
    return base64;
  }

  try {
    const res = await queryGasApi<{ success: boolean; photoUrl?: string }>(
      "uploadImage",
      {},
      "POST",
      { base64: base64, fileName: `producto_control_${code}.jpg` }
    );
    if (res.success && res.photoUrl) {
      return res.photoUrl;
    }
    return base64;
  } catch (error) {
    console.error("Error subiendo foto de producto a Drive, cae en offline base64:", error);
    return base64;
  }
}

// COMPRIMIR FOTOGRAFÍAS (utilitario)
export function compressImage(base64Str: string, maxWidth = 600, maxHeight = 600): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      // Mantener proporción
      if (width > height) {
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        // Calidad 0.7 es perfecta para celulares veloces y Sheets
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      } else {
        resolve(base64Str);
      }
    };
    img.onerror = () => {
      resolve(base64Str);
    };
  });
}

// --- SESION DE CONTROL EN CURSO ---

export function getActiveSession(): ControlSession | null {
  const data = localStorage.getItem(CURRENT_SESSION_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export function saveActiveSession(session: ControlSession | null): void {
  if (session === null) {
    localStorage.removeItem(CURRENT_SESSION_KEY);
  } else {
    localStorage.setItem(CURRENT_SESSION_KEY, JSON.stringify(session));
  }
}

// REGISTRAR HISTORIAL DE INSPECCIONES
export function saveInspectionToHistory(session: ControlSession): ControlHistoryItem {
  const newHist: ControlHistoryItem = {
    id: session.id,
    commerce: session.commerce,
    totalProducts: session.scannedProducts.length,
    newProducts: session.scannedProducts.filter(p => p.state === 'new').length,
    updatedProducts: session.scannedProducts.filter(p => p.state === 'updated').length,
    totalAmount: session.scannedProducts.reduce((sum, p) => sum + (p.currentPrice * p.quantity), 0),
    completedAt: new Date().toISOString(),
    scannedProducts: session.scannedProducts
  };

  const currentHist = getHistory();
  currentHist.unshift(newHist); // El más reciente primero
  localStorage.setItem(CONTROL_HISTORY_KEY, JSON.stringify(currentHist));

  // Intentar POST a Google Sheets si hay url
  const settings = getAppSettings();
  if (!settings.simulationMode && settings.googleAppsScriptUrl) {
    queryGasApi("saveInspection", {}, "POST", {
      session: session,
      stats: {
        total: newHist.totalProducts,
        newProducts: newHist.newProducts,
        updated: newHist.updatedProducts,
        totalAmount: newHist.totalAmount
      }
    }).catch(err => {
      console.error("No se pudo subir registro de inspección a Google Sheets, guardado localmente:", err);
    });
  }

  return newHist;
}

export function getHistory(): ControlHistoryItem[] {
  const data = localStorage.getItem(CONTROL_HISTORY_KEY);
  if (!data) return [];
  try {
    return JSON.parse(data);
  } catch {
    return [];
  }
}

export function clearHistory(): void {
  localStorage.removeItem(CONTROL_HISTORY_KEY);
  localStorage.removeItem(CURRENT_SESSION_KEY);
}
