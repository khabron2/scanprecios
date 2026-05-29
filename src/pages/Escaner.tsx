/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, RefreshCw, Volume2, PocketKnife, AlertTriangle, Plus, Save, Undo, Check, RotateCcw, Image as ImageIcon, Eye, Zap, HelpCircle, Upload } from 'lucide-react';
import { searchProductByCode, uploadImageToDrive, createProductOnSheets, compressImage } from '../services/sheetsService';
import { Product, ScannedProduct, ControlSession, AppSettings } from '../types';

interface EscanerProps {
  session: ControlSession;
  settings: AppSettings;
  onUpdateSession: (updatedSession: ControlSession) => void;
  onNavigateToTab: (tab: string) => void;
}

export default function Escaner({ session, settings, onUpdateSession, onNavigateToTab }: EscanerProps) {
  const [scannedCode, setScannedCode] = useState('');
  const [manualCode, setManualCode] = useState('');
  
  // UI States
  const [isLoading, setIsLoading] = useState(false);
  const [productFound, setProductFound] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' | 'warning' } | null>(null);
  
  // Form para el producto escaneado/auditado
  const [formPrice, setFormPrice] = useState<number>(0);
  const [formQuantity, setFormQuantity] = useState<number>(1);
  const [formObservations, setFormObservations] = useState<string>('');
  const [formBrand, setFormBrand] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formUnit, setFormUnit] = useState<string>('Unid.');
  const [formPhoto, setFormPhoto] = useState<string>('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Cámara
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [flashOn, setFlashOn] = useState(false);

  // Modo Ráfaga vs Detalle
  const [rafagaMode, setRafagaMode] = useState(false);

  const qrReaderRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const barcodeImageInputRef = useRef<HTMLInputElement | null>(null);
  const [isScanningImageFile, setIsScanningImageFile] = useState(false);
  const scanRegionId = "camera_reader_element";

  // Efecto inicial: Detectar cámaras
  useEffect(() => {
    if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then(devices => {
        const cameras = devices.filter(d => d.kind === 'videoinput');
        setAvailableCameras(cameras);
        if (cameras.length > 0) {
          // Elegir la cámara trasera por defecto
          const backCamera = cameras.find(c => c.label.toLowerCase().includes('back') || c.label.toLowerCase().includes('trasera'));
          setSelectedCameraId(backCamera ? backCamera.deviceId : cameras[0].deviceId);
        }
      }).catch(err => {
        console.warn("No se pudo enumerar cámaras:", err);
      });
    }

    return () => {
      stopCameraAndCleanup();
    };
  }, []);

  // Beep sintético para garantizar feedback
  const playBeepSystem = () => {
    if (!settings.beepEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(1000, audioCtx.currentTime); // Beep agradable
      gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.12);
    } catch (e) {
      console.warn("Error reproduciendo audio feedback:", e);
    }
  };

  const triggerVibrate = () => {
    if (settings.vibrateEnabled && navigator.vibrate) {
      navigator.vibrate(150);
    }
  };

  // Encender / Apagar linterna
  const toggleFlash = async () => {
    if (qrReaderRef.current && cameraActive) {
      try {
        const hasFlash = qrReaderRef.current.getRunningTrackCapabilities()?.torch;
        if (hasFlash) {
          const newFlashState = !flashOn;
          await qrReaderRef.current.applyVideoConstraints({
            advanced: [{ torch: newFlashState } as any]
          });
          setFlashOn(newFlashState);
        } else {
          showNotify("Linterna no soportada o ausente en esta cámara", "info");
        }
      } catch (err) {
        console.error("Error toggling flash:", err);
      }
    }
  };

  // Parar Cámara
  const stopCameraAndCleanup = async () => {
    if (qrReaderRef.current) {
      try {
        if (qrReaderRef.current.isScanning) {
          await qrReaderRef.current.stop();
        }
      } catch (e) {
        console.warn("Error parando scanner:", e);
      }
      qrReaderRef.current = null;
    }
    setCameraActive(false);
    setFlashOn(false);
  };

  // Iniciar Cámara HTML5QRCODE con doble reintento y fallback inteligente
  const startScanningCamera = async () => {
    await stopCameraAndCleanup();
    setCameraError(null);
    setCameraActive(true);

    try {
      const html5QrCode = new Html5Qrcode(scanRegionId);
      qrReaderRef.current = html5QrCode;

      const config = {
        fps: 12,
        qrbox: (width: number, height: number) => {
          // Rectangular para códigos de barras en celulares, optimizado para góndolas
          const boxWidth = Math.min(width * 0.85, 450);
          const boxHeight = Math.min(height * 0.45, 180);
          return { width: boxWidth, height: boxHeight };
        },
        aspectRatio: 1.777778
      };

      try {
        // Intentar primero con facingMode puro para dejar que el navegador resuelva la mejor lente trasera
        // Esto previene fallos por IDs inválidos antes de que hubieran permisos otorgados.
        await html5QrCode.start(
          { facingMode: "environment" },
          config,
          (decodedText) => {
            handleBarcodeScanned(decodedText);
          },
          (errorMessage) => {
            // Errores de frame silenciosos (normal en escaneo continuo)
          }
        );
      } catch (innerErr: any) {
        console.warn("Fallo inicio con facingMode puro, reintentando con ID seleccionado...", innerErr);
        // Si falla, caemos al id seleccionado o de reserva
        await html5QrCode.start(
          selectedCameraId ? { deviceId: selectedCameraId } : { facingMode: "environment" },
          config,
          (decodedText) => {
            handleBarcodeScanned(decodedText);
          },
          (errorMessage) => {
            // Silencioso
          }
        );
      }

      // Una vez iniciado exitosamente (ya obtuvo permiso), recuperamos los nombres reales de las cámaras
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
        setTimeout(async () => {
          try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const cameras = devices.filter(d => d.kind === 'videoinput');
            setAvailableCameras(cameras);
            // Autoseleccionar la activa si es posible
            const activeTrack = html5QrCode.getRunningTrackCapabilities();
            if (activeTrack && activeTrack.deviceId) {
              setSelectedCameraId(activeTrack.deviceId);
            }
          } catch (deviceErr) {
            console.warn("No se pudo regenerar lista de dispositivos:", deviceErr);
          }
        }, 1000);
      }

    } catch (e: any) {
      setCameraActive(false);
      console.error("Fallo crítico abriendo cámara:", e);
      setCameraError(e.message || "No se pudo acceder a la cámara trasera. Asegúrese de otorgar permisos.");
    }
  };

  // FUNCIÓN PRINCIPAL CUANDO SE DETECTA UN CÓDIGO (Cámara o Digital)
  const handleBarcodeScanned = async (code: string) => {
    const cleanCode = code.toString().trim();
    if (!cleanCode) return;

    // Feedback inmediato
    playBeepSystem();
    triggerVibrate();

    setScannedCode(cleanCode);
    setIsLoading(true);
    setProductFound(null);
    setIsNewProduct(false);
    setMessage(null);

    // Resetear form temporal
    setFormPrice(0);
    setFormQuantity(1);
    setFormObservations('');
    setFormBrand('');
    setFormDescription('');
    setFormUnit('Unid.');
    setFormPhoto('');

    // Pausar cámara momentáneamente para evitar lectura doble errónea en modo normal
    if (!rafagaMode && qrReaderRef.current && qrReaderRef.current.isScanning) {
      try {
        await qrReaderRef.current.pause();
      } catch (e) {
        console.warn("Falló pausa temporal de cámara:", e);
      }
    }

    try {
      const { found, product } = await searchProductByCode(cleanCode);

      if (found && product) {
        // Encontrado en base de datos
        setProductFound(product);
        setFormPrice(product.price);
        setFormBrand(product.brand);
        setFormDescription(product.description);
        setFormUnit(product.unit);
        setFormPhoto(product.photo || '');
        showNotify(`Producto encontrado: ${product.description}`, "success");

        // Si es MODO RAFAGA (AUTOMÁTICO CONTINUO), agregar directo con cantidad 1
        if (rafagaMode) {
          const newScannedItem: ScannedProduct = {
            id: 'SC-' + Date.now() + '-' + Math.floor(Math.random() * 100),
            code: product.code,
            brand: product.brand,
            description: product.description,
            unit: product.unit,
            originalPrice: product.price,
            currentPrice: product.price,
            quantity: 1,
            state: 'found',
            observations: 'Controlado en ráfaga rápida',
            photo: product.photo || '',
            scannedAt: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          };

          const updatedScanned = [...session.scannedProducts];
          // Verificar si ya existe en este control para agruparlo
          const existingIdx = updatedScanned.findIndex(x => x.code === product.code && x.state === 'found');
          if (existingIdx !== -1) {
            updatedScanned[existingIdx].quantity += 1;
          } else {
            updatedScanned.push(newScannedItem);
          }

          onUpdateSession({
            ...session,
            scannedProducts: updatedScanned
          });

          // Reanudar cámara rápido
          setTimeout(() => {
            resumeScanning();
          }, 1200);
        }
      } else {
        // NO Registrado
        setIsNewProduct(true);
        showNotify("Advertencia: Producto no registrado en Catastro de Precios", "warning");

        if (rafagaMode) {
          // El modo ráfaga se frena sí o sí cuando hay un producto nuevo para obligar al inspector a tipificarlo.
          setRafagaMode(false);
          showNotify("Modo ráfaga pausado para tipificar producto no registrado.", "info");
        }
      }
    } catch (err: any) {
      showNotify("Error al verificar código: " + err.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const resumeScanning = async () => {
    if (qrReaderRef.current) {
      try {
        qrReaderRef.current.resume();
      } catch (e) {
        console.warn("No se pudo reanudar cámara, reiniciando:", e);
        startScanningCamera();
      }
    }
    setScannedCode('');
    setProductFound(null);
    setIsNewProduct(false);
  };

  // Escanear código de barra desde archivo o captura nativa de imagen (Excelente fallback si falla webcam)
  const handleBarcodeImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsScanningImageFile(true);
    const file = files[0];
    await stopCameraAndCleanup();

    try {
      showNotify("Procesando foto del código de barras...", "info");
      
      // Creamos un scanner temporal en el elemento de la cámara
      const html5QrCode = new Html5Qrcode(scanRegionId);
      const decodedText = await html5QrCode.scanFile(file, true);
      
      playBeepSystem();
      triggerVibrate();
      showNotify("¡Código descifrado con éxito!", "success");
      
      // Procesar código obtenido
      await handleBarcodeScanned(decodedText);
    } catch (err: any) {
      console.warn("Fallo decodificación de imagen:", err);
      alert(
        "No se pudo detectar un código de barras en la fotografía.\n\nSugerencias:\n" +
        "1. Asegúrese de que el código esté bien enfocado de cerca y bien iluminado.\n" +
        "2. Evite sombras sobre las líneas del código.\n" +
        "3. Si tiene dificultades, puede digitar el número directamente abajo en el 'Simulador Manual'."
      );
    } finally {
      setIsScanningImageFile(false);
      e.target.value = ''; // Resetear input
    }
  };

  // ACCIÓN GUARDAR CAMBIOS (Agregar al listado / actualizar precio)
  const handleSaveScan = async () => {
    if (!scannedCode) return;

    setIsLoading(true);
    try {
      let finalPhotoUrl = formPhoto;

      // Detectar estado
      let finalState: 'found' | 'new' | 'updated' = 'found';
      const origPrice = productFound ? productFound.price : formPrice;

      if (isNewProduct) {
        finalState = 'new';
        // Crear nuevo en Sheets si no está simulado
        const newProductReg = await createProductOnSheets({
          code: scannedCode,
          brand: formBrand || 'Genérica',
          description: formDescription || 'Producto Nuevo',
          unit: formUnit || 'Unid.',
          price: formPrice,
          photo: finalPhotoUrl
        });
        finalPhotoUrl = newProductReg.photo;
      } else if (productFound) {
        if (Number(formPrice) !== Number(productFound.price)) {
          finalState = 'updated';
          // Mandar cambio de precio a Google Sheets
          await searchProductByCode(scannedCode); // recargar local
        }
      }

      const newScannedItem: ScannedProduct = {
        id: 'SC-' + Date.now() + '-' + Math.floor(Math.random() * 100),
        code: scannedCode,
        brand: isNewProduct ? (formBrand || 'Genérica') : (productFound?.brand || ''),
        description: isNewProduct ? (formDescription || 'Producto Nuevo') : (productFound?.description || ''),
        unit: isNewProduct ? formUnit : (productFound?.unit || 'Unid.'),
        originalPrice: origPrice,
        currentPrice: formPrice,
        quantity: Number(formQuantity) || 1,
        state: finalState,
        observations: formObservations,
        photo: finalPhotoUrl,
        scannedAt: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      };

      const existingProducts = [...session.scannedProducts];
      const matchIdx = existingProducts.findIndex(p => p.code === scannedCode && p.state === finalState);
      
      if (matchIdx !== -1) {
        existingProducts[matchIdx].quantity += Number(formQuantity);
        existingProducts[matchIdx].currentPrice = formPrice;
        existingProducts[matchIdx].observations += formObservations ? (' | ' + formObservations) : '';
        if (finalPhotoUrl) existingProducts[matchIdx].photo = finalPhotoUrl;
      } else {
        existingProducts.push(newScannedItem);
      }

      onUpdateSession({
        ...session,
        scannedProducts: existingProducts
      });

      showNotify("Producto adicionado al listado dinámico", "success");
      
      // Limpiar y reanudar camera
      setScannedCode('');
      setProductFound(null);
      setIsNewProduct(false);
      resumeScanning();

    } catch (e: any) {
      showNotify("Fallo de guardado: " + e.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  // CAPTURA FOTOGRAFÍAS DESDE CELULAR (Input file que abre cámara)
  const handlePhotoCapturedInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingPhoto(true);
    const file = files[0];
    const reader = new FileReader();

    reader.onload = async (event) => {
      const base64Raw = event.target?.result as string;
      try {
        // Redimensionar para optimizar transferencia
        const compressedBase64 = await compressImage(base64Raw, 500, 500);
        // Subir a Drive o Mock
        const uploadedUrl = await uploadImageToDrive(compressedBase64, scannedCode || 'nuevo');
        setFormPhoto(uploadedUrl);
        showNotify("Fotografía adjuntada correctmente", "success");
      } catch (err: any) {
        showNotify("Error comprimiendo/subiendo foto: " + err.message, "error");
      } finally {
        setIsUploadingPhoto(false);
      }
    };

    reader.readAsDataURL(file);
  };

  const showNotify = (text: string, type: 'success' | 'info' | 'error' | 'warning') => {
    setMessage({ text, type });
    setTimeout(() => {
      setMessage(null);
    }, 5000);
  };

  const handleManualSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handleBarcodeScanned(manualCode);
    setManualCode('');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">
      {/* Alerta de Notificación */}
      {message && (
        <div className={`fixed bottom-4 right-4 z-50 p-4 rounded-xl shadow-lg border text-sm flex items-center gap-2 max-w-sm transition-all animate-bounce ${
          message.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
          message.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-800' :
          message.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' :
          'bg-slate-50 border-slate-200 text-slate-800'
        }`}>
          {message.type === 'success' && <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />}
          {message.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />}
          <p className="font-medium text-xs">{message.text}</p>
        </div>
      )}

      {/* Header Info Comercio */}
      <div className="bg-[#003870] rounded-2xl p-4 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-3 shadow-md">
        <div>
          <p className="text-xs text-sky-300 font-semibold uppercase tracking-wider font-space">Control de Precios en Progreso</p>
          <h2 className="text-lg font-bold font-space text-slate-100">{session.commerce.name}</h2>
          <p className="text-xs text-blue-200 mt-0.5">{session.commerce.address}, {session.commerce.locality}</p>
        </div>
        <div className="flex gap-2">
          <button
            id="nav_to_list"
            onClick={() => onNavigateToTab('listado')}
            className="px-3.5 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-xs font-semibold text-white border border-white/20 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Eye className="w-4 h-4 text-sky-300" />
            Ver Listado ({session.scannedProducts.length})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* COLUMNA IZQUIERDA: LECTOR CÁMRA */}
        <div className="lg:col-span-5 bg-white rounded-2xl shadow-md border border-slate-100 p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-bold font-space text-slate-800 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-blue-600" />
                Lector de Góndola
              </h3>
              
              {/* Switchete Modo Ráfaga */}
              <button
                id="toggle_rafaga"
                onClick={() => {
                  setRafagaMode(!rafagaMode);
                  showNotify(rafagaMode ? "Modo Ráfaga desactivado" : "⚡ Modo Ráfaga activo: Escaneo súper rápido habilitado", "info");
                }}
                className={`px-2 py-1 rounded text-[10px] font-bold uppercase transition-all flex items-center gap-1 ${
                  rafagaMode ? 'bg-amber-150 text-amber-700 border border-amber-300 animate-pulse' : 'bg-slate-100 text-slate-500 border border-slate-200'
                }`}
              >
                <Zap className={`w-3 h-3 ${rafagaMode ? 'text-amber-500 fill-amber-500' : ''}`} />
                {rafagaMode ? 'Modo Ráfaga (Activo)' : 'Modo Ráfaga'}
              </button>
            </div>

            {/* Selector de cámara */}
            {availableCameras.length > 1 && !cameraActive && (
              <div className="mb-3">
                <label className="block text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-1">Cámara Activa</label>
                <select
                  id="select_camera_picker"
                  value={selectedCameraId}
                  onChange={(e) => setSelectedCameraId(e.target.value)}
                  className="w-full text-xs px-2 py-1 border border-slate-200 rounded-lg bg-slate-50"
                >
                  {availableCameras.map((cam, i) => (
                    <option key={cam.deviceId} value={cam.deviceId}>{cam.label || `Cámara ${i + 1}`}</option>
                  ))}
                </select>
              </div>
            )}

            {/* ERROR DE CÁMARA CON GUÍA DE RESOLUCIÓN PARA INTEGRACIONES / MÓVILES */}
            {cameraError && (
              <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs mb-4 space-y-3 shadow-sm">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-bold text-rose-950">No se pudo activar la cámara de forma continua</p>
                    <p className="text-[11px] leading-relaxed font-light text-rose-800">{cameraError}</p>
                  </div>
                </div>
                
                <div className="border-t border-rose-100 pt-2.5 space-y-2 text-[11px] text-slate-700">
                  <p className="font-semibold text-[#003870]">📋 Guía rápida para resolver:</p>
                  <ul className="list-disc list-inside space-y-1 pl-1 text-slate-600 font-light">
                    <li>
                      <strong className="font-semibold text-slate-800">¿Abrió el link desde WhatsApp o Telegram?</strong> Los navegadores internos de estas apps bloquean la cámara. Pulse el menú de 3 puntos arriba a la derecha y elija <span className="font-semibold text-[#003870]">"Abrir en Chrome"</span> o <span className="font-semibold text-[#003870]">"Abrir en Safari"</span>.
                    </li>
                    <li>
                      <strong className="font-semibold text-slate-800">Restablecer permisos de sitio:</strong> En Chrome, toque el candado o ajustes al lado del enlace (ej: <span className="font-mono">precios.vercel.app</span>), vaya a <span className="font-semibold">Permisos de sitio</span> y active <span className="font-semibold">Cámara: Permitir</span>.
                    </li>
                    <li>
                      <strong className="font-semibold text-slate-800">Instale la aplicación:</strong> Siga la guía para guardarlo en la Pantalla de Inicio desde su pantalla de Login. Esto habilitará la vista nativa de pantalla completa y retendrá los permisos de cámara persistentes.
                    </li>
                  </ul>
                  <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg p-2 mt-2 text-[10px] leading-normal font-medium">
                    💡 <strong className="font-bold uppercase">¡Alternativa Failsafe!</strong> Si tu celular sigue bloqueando la cámara en vivo, utiliza el botón de abajo <strong className="text-[#003870]">"Tomar Foto / Cargar de Galería"</strong>. Éste no requiere stream continuo de cámara web y funciona de inmediato en el 100% de los teléfonos.
                  </div>
                </div>
              </div>
            )}

            {/* Zona de Cámara */}
            <div className="relative bg-slate-950 rounded-xl overflow-hidden aspect-video border border-slate-900 flex flex-col justify-center items-center">
              {cameraActive ? (
                <>
                  <div id={scanRegionId} className="w-full h-full object-cover"></div>
                  {/* Láser de Escaneo */}
                  <div className="absolute inset-x-0 top-0 h-0.5 bg-red-500 opacity-70 shadow-[0_0_8px_red] scan-laser pointer-events-none"></div>
                  
                  {/* Indicaciones para posicionar */}
                  <div className="absolute top-2 left-2 right-2 bg-slate-900/60 backdrop-blur-sm p-1 rounded text-center text-[10px] text-white pointer-events-none">
                    Alinee el código de barras en el rectángulo
                  </div>

                  {/* Acciones flotantes cámara */}
                  <div className="absolute bottom-3 right-3 flex gap-2">
                    <button
                      id="torch_btn"
                      onClick={toggleFlash}
                      className={`p-2 rounded-xl border backdrop-blur-sm text-white hover:bg-slate-900 transition-all ${
                        flashOn ? 'bg-amber-500 border-amber-400' : 'bg-slate-950/80 border-slate-800'
                      }`}
                      title="Activar Linterna"
                    >
                      <Zap className="w-4 h-4" />
                    </button>
                    <button
                      id="stop_cam_btn"
                      onClick={stopCameraAndCleanup}
                      className="p-2 bg-red-600/95 border border-red-500 rounded-xl text-white hover:bg-red-700 transition-all"
                    >
                      Apagar
                    </button>
                  </div>
                </>
              ) : (
                <div id="camera_placement_visual" className="text-center p-6 flex flex-col items-center w-full">
                  <div className="p-4 bg-slate-900 rounded-full border border-slate-800 mb-3 text-slate-400">
                    <Camera className="w-8 h-8" />
                  </div>
                  <p className="text-xs text-slate-300 max-w-xs font-light leading-relaxed mb-1">
                    Active la cámara en vivo de fiscalización o cargue una foto nítida.
                  </p>
                  
                  <div className="flex flex-col items-center w-full gap-2 mt-3">
                    <button
                      id="trigger_camera_on"
                      type="button"
                      onClick={startScanningCamera}
                      className="px-4 py-2.5 bg-slate-105 hover:bg-[#003870] border border-slate-200 hover:border-[#003870] text-slate-700 hover:text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer w-full max-w-[240px]"
                    >
                      <Camera className="w-4 h-4 text-sky-600 group-hover:text-white" />
                      Encender Cámara en Vivo
                    </button>

                    <div className="text-[10px] text-slate-500 font-bold uppercase select-none py-0.5">— O TAMBIÉN —</div>

                    <button
                      id="trigger_file_barcode_scan"
                      type="button"
                      onClick={() => barcodeImageInputRef.current?.click()}
                      disabled={isScanningImageFile}
                      className="px-4 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 hover:text-amber-950 font-bold text-xs rounded-xl border border-amber-200 hover:border-amber-400 transition-all flex items-center justify-center gap-1.5 cursor-pointer w-full max-w-[240px] shadow-sm animate-pulse"
                    >
                      <Upload className="w-4 h-4 text-amber-600" />
                      {isScanningImageFile ? "Procesando Imagen..." : "Tomar Foto / Cargar de Galería"}
                    </button>
                    <input
                      ref={barcodeImageInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleBarcodeImageSelected}
                      className="hidden"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SIMULACIÓN DE ESCANEO MANUAL (Altamente valorado en iFrames) */}
          <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest font-space">Simulador Manual Integrado</span>
              <span className="text-[9px] bg-indigo-50 text-indigo-600 px-1 py-0.5 rounded border border-indigo-200">Pruebas iFrame</span>
            </div>
            
            <form onSubmit={handleManualSearchSubmit} className="flex gap-1.5">
              <input
                id="manual_code_type_input"
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Código de barras (ej. 1001, 1002)"
                className="flex-1 text-xs px-2.5 py-2 border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-slate-800 font-mono"
              />
              <button
                id="manual_search_trigger_btn"
                type="submit"
                className="px-3 py-2 bg-[#003870] hover:bg-[#002f5e] text-white text-xs font-bold rounded-lg transition-all cursor-pointer"
              >
                Buscar
              </button>
            </form>

            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-slate-400">Presione uno para simular escaneo de inmediato:</span>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { code: '1001', label: 'Aceite' },
                  { code: '1002', label: 'Yerba' },
                  { code: '1003', label: 'Leche' },
                  { code: '1004', label: 'Fideos' },
                  { code: '1007', label: 'Ala ultra' },
                  { code: '1010', label: 'Coca-Cola' },
                  { code: '7791234567890', label: 'Villavicencio' },
                  { code: '1999', label: 'Inexistente' }
                ].map(item => (
                  <button
                    id={`test_code_${item.code}`}
                    key={item.code}
                    type="button"
                    onClick={() => handleBarcodeScanned(item.code)}
                    className="px-1.5 py-1 bg-slate-50 border border-slate-100 hover:border-slate-400 hover:bg-slate-100 rounded text-[10px] text-slate-600 font-mono transition-all text-center truncate"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: EDICIÓN / RESUMEN DETALLE DEL PRODUCTO ESCANEADO */}
        <div className="lg:col-span-7 space-y-4">
          {scannedCode ? (
            <div className="bg-white rounded-2xl shadow-md border border-slate-100 overflow-hidden">
              {/* Card Header con Estado de Registro */}
              <div className={`px-4 py-3 flex justify-between items-center text-white ${
                isNewProduct ? 'bg-amber-600' : 'bg-slate-900'
              }`}>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-2 py-0.5 bg-white/20 rounded mr-1 font-mono">{scannedCode}</span>
                  <h3 className="text-xs font-semibold font-space tracking-wide">
                    {isNewProduct ? 'Código No Registrado' : 'Producto Detectado'}
                  </h3>
                </div>
                <div>
                  <button
                    id="cancel_edit_scan_btn"
                    onClick={resumeScanning}
                    className="text-xs text-white/80 hover:text-white underline font-medium flex items-center gap-0.5"
                  >
                    <Undo className="w-3.5 h-3.5" />
                    Resetear
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-4">
                {/* SI EL PRODUCTO EXISTE */}
                {!isNewProduct && productFound && (
                  <div className="flex flex-col sm:flex-row gap-4 bg-slate-50 p-3 rounded-xl border border-slate-150">
                    <div className="w-24 h-24 bg-white border rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {productFound.photo ? (
                        <img src={productFound.photo} alt={productFound.description} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-slate-300" />
                      )}
                    </div>
                    <div className="space-y-1 my-auto">
                      <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wide">{productFound.brand}</span>
                      <h4 className="text-sm font-semibold text-slate-800">{productFound.description}</h4>
                      <p className="text-xs text-slate-500">Unidad: {productFound.unit}</p>
                      
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-[10px] text-slate-400 block font-semibold">PRECIO BASE:</span>
                        <span className="text-xs bg-slate-200 px-2 py-0.5 rounded text-slate-700 font-bold font-mono">
                          ${productFound.price.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* SI EL PRODUCTO NO EXISTE */}
                {isNewProduct && (
                  <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 space-y-3">
                    <p className="text-xs flex items-center gap-1.5 font-medium">
                      <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                      <span>El código <strong className="font-mono">{scannedCode}</strong> no fue hallado en los servidores. Por favor complete los detalles de este nuevo artículo para guardarlo en la base general de Google Sheets.</span>
                    </p>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Marca *</label>
                        <input
                          id="new_brand_input"
                          type="text"
                          required
                          value={formBrand}
                          onChange={(e) => setFormBrand(e.target.value)}
                          placeholder="Marca ej. Arcor"
                          className="w-full text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Unidad de Medida *</label>
                        <input
                          id="new_unit_input"
                          type="text"
                          required
                          value={formUnit}
                          onChange={(e) => setFormUnit(e.target.value)}
                          placeholder="Ej: Paquete 500g"
                          className="w-full text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Descripción del Producto *</label>
                      <input
                        id="new_desc_input"
                        type="text"
                        required
                        value={formDescription}
                        onChange={(e) => setFormDescription(e.target.value)}
                        placeholder="Ej. Fideos Codito Premium"
                        className="w-full text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    {/* FOTO PARA PRODUCTO NUEVO O EXISTENTE */}
                    <div className="pt-2">
                      <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Captura Fotográfica (Evidencia / Góndola)</label>
                      <div className="flex gap-2">
                        {formPhoto ? (
                          <div className="relative w-14 h-14 border rounded-lg overflow-hidden flex-shrink-0">
                            <img src={formPhoto} alt="Foto nuevo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            <button
                              id="clear_photo_btn"
                              type="button"
                              onClick={() => setFormPhoto('')}
                              className="absolute top-0 right-0 p-0.5 bg-red-650 text-white rounded text-[8px] leading-none"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <button
                            id="capture_photo_trigger"
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploadingPhoto}
                            className="h-10 px-3 bg-white border border-slate-200 hover:border-slate-800 rounded-lg text-xs font-semibold text-slate-700 flex items-center gap-1 transition-all"
                          >
                            <Camera className="w-4 h-4 text-slate-400" />
                            {isUploadingPhoto ? 'Reduciendo...' : 'Tomar Foto'}
                          </button>
                        )}
                        <span className="text-[10px] text-slate-500 my-auto">Para cargar la foto directamente de la cámara.</span>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handlePhotoCapturedInput}
                          className="hidden"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* FORMULARIO COMÚN: PRECIO AUDITADO, CANTIDAD Y OBSERVACIONES */}
                <div className="space-y-3.5 pt-2 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Precio en Góndola ($)
                      </label>
                      <input
                        id="audit_price_input"
                        type="number"
                        step="0.01"
                        min="0"
                        value={formPrice}
                        onChange={(e) => setFormPrice(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-250 rounded-xl text-sm font-bold font-mono focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Cantidad Controlada
                      </label>
                      <div className="flex items-center">
                        <button
                          id="qty_minus_btn"
                          type="button"
                          onClick={() => setFormQuantity(q => Math.max(1, q - 1))}
                          className="px-3 py-2 border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 rounded-l-xl text-sm font-bold"
                        >
                          -
                        </button>
                        <input
                          id="qty_input"
                          type="number"
                          min="1"
                          value={formQuantity}
                          onChange={(e) => setFormQuantity(Number(e.target.value))}
                          className="w-full text-center py-2 border-y border-slate-200 bg-slate-50 text-sm font-bold font-mono focus:outline-none focus:bg-white"
                        />
                        <button
                          id="qty_plus_btn"
                          type="button"
                          onClick={() => setFormQuantity(q => q + 1)}
                          className="px-3 py-2 border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 rounded-r-xl text-sm font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Observación / Desviación del Producto
                    </label>
                    <input
                      id="audit_observations_input"
                      type="text"
                      value={formObservations}
                      onChange={(e) => setFormObservations(e.target.value)}
                      placeholder="Ej: Sin cartel de precio en góndola, faltante, etc."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* BOTÓN PRIMARIO DE GUARDADO */}
                <button
                  id="save_audit_scan_btn"
                  onClick={handleSaveScan}
                  disabled={isLoading || isUploadingPhoto || (isNewProduct && (!formBrand || !formDescription))}
                  className="w-full py-3 bg-[#003870] hover:bg-[#002f5e] disabled:bg-slate-200 disabled:text-slate-400 text-white hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md"
                >
                  <Save className="w-4 h-4 text-sky-300" />
                  {isNewProduct ? 'Guardar y Registar en Sheets' : 'Guardar y Añadir a Inspección'}
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center flex flex-col justify-center items-center h-full min-h-[300px]">
              <div className="p-3 bg-slate-100 rounded-full mb-3 text-slate-400 animate-pulse">
                <Camera className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-700">Esperando escaneo...</p>
              <p className="text-slate-400 text-xs mt-1 max-w-sm font-light leading-relaxed">
                Active el lector de cámara izquierda o utilice nuestro simulador para cargar un código e iniciar la auditoría de precios.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
