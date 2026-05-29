/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import Login from './pages/Login';
import InicioControl from './pages/InicioControl';
import Escaner from './pages/Escaner';
import Listado from './pages/Listado';
import PanelAdmin from './pages/PanelAdmin';
import Configuracion from './pages/Configuracion';
import Historial from './pages/Historial';

import { 
  getAppSettings, 
  getActiveSession, 
  saveActiveSession, 
  saveInspectionToHistory 
} from './services/sheetsService';
import { AppSettings, ControlSession } from './types';
import { 
  ShieldCheck, 
  Store, 
  Scan, 
  ClipboardList, 
  SlidersHorizontal, 
  History, 
  Database, 
  Wifi, 
  WifiOff, 
  LogOut, 
  Home, 
  AlertCircle, 
  Check, 
  Menu, 
  X 
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('login');
  const [inspector, setInspector] = useState<string>('');
  const [settings, setSettings] = useState<AppSettings>({
    googleAppsScriptUrl: '',
    autoScan: true,
    beepEnabled: true,
    vibrateEnabled: true,
    simulationMode: true,
    logoUrl: 'https://catamarca.gob.ar/images/logo_institucional.png'
  });
  
  const [activeSession, setActiveSession] = useState<ControlSession | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Cargar estado inicial
  useEffect(() => {
    // 1. Cargar Configuración
    setSettings(getAppSettings());

    // 2. Verificar si hay un inspector guardado localmente
    const savedInspector = localStorage.getItem('controlcom_saved_inspector');
    if (savedInspector) {
      setInspector(savedInspector);
    }

    // 3. Cargar sesión activa si existe
    const ses = getActiveSession();
    if (ses) {
      setActiveSession(ses);
      setActiveTab('escaner'); // Recuperar directo en escáner
    } else {
      if (savedInspector) {
        setActiveTab('inicio');
      } else {
        setActiveTab('login');
      }
    }

    // 4. Listeners offline/online
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Login exitoso
  const handleLoginSuccess = (name: string) => {
    setInspector(name);
    localStorage.setItem('controlcom_saved_inspector', name);

    // Si ya tenía sesión, reanudarla
    if (activeSession) {
      setActiveTab('escaner');
    } else {
      setActiveTab('inicio');
    }
  };

  // Cerrar sesión general
  const handleLogout = () => {
    if (activeSession && activeSession.scannedProducts.length > 0) {
      if (!window.confirm("⚠️ ¿ADVERTENCIA: Hay un control de precios en curso con productos escaneados. Si cierra sesión, la sesión actual se perderá. ¿Desea continuar?")) {
        return;
      }
    }
    setInspector('');
    setActiveSession(null);
    saveActiveSession(null);
    localStorage.removeItem('controlcom_saved_inspector');
    setActiveTab('login');
    setMobileMenuOpen(false);
  };

  // Guardar cambios en configuración de forma reactiva
  const handleSettingsUpdated = (updated: AppSettings) => {
    setSettings(updated);
  };

  // Empezar una nueva inspección
  const handleStartControlSession = (session: ControlSession) => {
    setActiveSession(session);
    saveActiveSession(session);
    setActiveTab('escaner');
  };

  // Sincronizar cambios en productos escaneados por sesión
  const handleUpdateSession = (updatedSession: ControlSession) => {
    setActiveSession(updatedSession);
    saveActiveSession(updatedSession);
  };

  // Finalizar Inspección (Compilar estadísticas, guardar en historial local/Sheets e imprimir)
  const handleFinalizeSession = () => {
    if (!activeSession || activeSession.scannedProducts.length === 0) {
      alert("No hay productos escaneados todavía para cerrar el control.");
      return;
    }

    if (window.confirm(`¿Confirmar finalización de control comercial en "${activeSession.commerce.name}"?\nSe guardará el acta y se listará en el Historial General de Inspecciones.`)) {
      // Registrar en el log de auditoría
      saveInspectionToHistory(activeSession);
      
      alert("¡Control registrado con éxito en los servidores! Puede descargar o imprimir el acta final ahora.");
      
      // Limpiar sesión activa
      setActiveSession(null);
      saveActiveSession(null);
      setActiveTab('historial');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      
      {/* HEADER PRINCIPAL */}
      <header className="sticky top-0 z-50 bg-[#003870] text-white shadow-md border-b-2 border-blue-500">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex justify-between items-center">
          
          {/* Logo y Sello */}
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-white/10 border border-white/20 rounded-lg text-white">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[9px] tracking-widest text-blue-200 uppercase font-bold font-space leading-none">Dirección Lealtad Comercial</p>
              <h1 className="text-sm font-extrabold font-space text-slate-100 tracking-tight leading-tight mt-0.5 sm:mt-0">
                Catamarca Fiscalizaciones
              </h1>
            </div>
          </div>

          {/* Estado de Red e Indicadores */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 border border-slate-705 text-[10px] font-semibold text-slate-300">
              {isOnline ? (
                <>
                  <Wifi className="w-3 h-3 text-emerald-500 animate-pulse" />
                  <span className="text-[10px] text-slate-205">Conectado</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 text-red-500" />
                  <span className="text-[10px] text-red-420">Modo Local Offline</span>
                </>
              )}
            </div>

            {settings.simulationMode && (
              <span className="hidden sm:inline-block px-2.5 py-1 rounded-full bg-indigo-900 border border-indigo-700 text-[10px] font-bold text-indigo-200 uppercase tracking-wider animate-pulse font-space">
                Simulación Activa
              </span>
            )}

            {inspector && (
              <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-slate-800 border border-slate-750 rounded-xl text-xs text-slate-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span className="font-medium max-w-[150px] truncate">{inspector}</span>
              </div>
            )}

            {/* Selector de Logout */}
            {inspector && (
              <button
                id="header_logout_btn"
                onClick={handleLogout}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-red-500/30 rounded-xl text-xs font-semibold text-slate-300 hover:text-red-400 cursor-pointer transition-all"
                title="Cerrar sesión actual"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Salir</span>
              </button>
            )}

            {/* Menu Hamburguesa Mobile */}
            {inspector && (
              <button
                id="toggle_mobile_nav_btn"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-1 px-2.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 hover:text-white border border-slate-700 lg:hidden"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}
          </div>

        </div>

        {/* NAVEGACIÓN DESKTOP (Solo si tiene Inspector Logueado) */}
        {inspector && (
          <nav className="hidden lg:block bg-[#002f5e] border-t border-blue-900">
            <div className="max-w-7xl mx-auto px-4 flex">
              <button
                id="nav_tab_inicio"
                onClick={() => { setActiveTab('inicio'); }}
                className={`px-5 py-3 text-xs font-bold font-space flex items-center gap-1.5 border-b-2 cursor-pointer transition-all ${
                  activeTab === 'inicio' ? 'border-sky-400 text-sky-200 bg-slate-900/30' : 'border-transparent text-slate-300 hover:text-white'
                }`}
              >
                <Home className="w-4 h-4" />
                Nueva Inspección
              </button>

              <button
                id="nav_tab_escaner"
                onClick={() => { 
                  if (!activeSession) {
                    alert('Debe completar los datos del comercio de inicio antes de abrir el lector.');
                    return;
                  }
                  setActiveTab('escaner'); 
                }}
                className={`px-5 py-3 text-xs font-bold font-space flex items-center gap-1.5 border-b-2 cursor-pointer transition-all ${
                  !activeSession ? 'opacity-40 cursor-not-allowed' : ''
                } ${
                  activeTab === 'escaner' ? 'border-sky-400 text-sky-200 bg-slate-900/30' : 'border-transparent text-slate-300 hover:text-white'
                }`}
              >
                <Scan className="w-4 h-4" />
                Escáner Lector (Góndolas)
              </button>

              <button
                id="nav_tab_listado"
                onClick={() => { 
                  if (!activeSession) {
                    alert('No hay ningún control comercial iniciado.');
                    return;
                  }
                  setActiveTab('listado'); 
                }}
                className={`px-5 py-3 text-xs font-bold font-space flex items-center gap-1.5 border-b-2 cursor-pointer transition-all relative ${
                  !activeSession ? 'opacity-40 cursor-not-allowed' : ''
                } ${
                  activeTab === 'listado' ? 'border-sky-400 text-sky-200 bg-slate-900/30' : 'border-transparent text-slate-300 hover:text-white'
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                Listado Dinámico
                {activeSession && activeSession.scannedProducts.length > 0 && (
                  <span className="absolute right-1 top-2.5 px-1.5 py-0.5 bg-sky-500 text-slate-950 font-mono text-[9px] font-extrabold rounded-full">
                    {activeSession.scannedProducts.length}
                  </span>
                )}
              </button>

              <button
                id="nav_tab_historial"
                onClick={() => { setActiveTab('historial'); }}
                className={`px-5 py-3 text-xs font-bold font-space flex items-center gap-1.5 border-b-2 cursor-pointer transition-all ${
                  activeTab === 'historial' ? 'border-sky-400 text-sky-200 bg-slate-900/30' : 'border-transparent text-slate-300 hover:text-white'
                }`}
              >
                <History className="w-4 h-4" />
                Historial de Actas
              </button>

              <button
                id="nav_tab_admin"
                onClick={() => { setActiveTab('admin'); }}
                className={`px-5 py-3 text-xs font-bold font-space flex items-center gap-1.5 border-b-2 cursor-pointer transition-all ${
                  activeTab === 'admin' ? 'border-sky-400 text-sky-200 bg-slate-900/30' : 'border-transparent text-slate-300 hover:text-white'
                }`}
              >
                <Database className="w-4 h-4" />
                Panel Administrador
              </button>

              <button
                id="nav_tab_config"
                onClick={() => { setActiveTab('config'); }}
                className={`px-5 py-3 text-xs font-bold font-space flex items-center gap-1.5 border-b-2 border-r border-[#002f5e] cursor-pointer transition-all ${
                  activeTab === 'config' ? 'border-sky-400 text-sky-200 bg-slate-900/30' : 'border-transparent text-slate-300 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Configuración
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* RENDER INFORME MOBILE DRAWER */}
      {mobileMenuOpen && inspector && (
        <div className="lg:hidden bg-[#001f3f] border-b border-blue-900 text-slate-300 space-y-1 py-3 px-4 relative z-40 transition-all">
          <button
            id="mob_tab_home"
            onClick={() => { setActiveTab('inicio'); setMobileMenuOpen(false); }}
            className="w-full text-left py-2 px-3 hover:bg-[#002f5e] hover:text-white rounded-lg text-xs font-bold flex items-center gap-2"
          >
            <Home className="w-4 h-4 text-sky-450" /> Nueva Inspección
          </button>
          
          <button
            id="mob_tab_scan"
            onClick={() => { 
              if (!activeSession) { alert('Siga al "Inicio Control" para habilitar la cámara.'); return; }
              setActiveTab('escaner'); setMobileMenuOpen(false); 
            }}
            className="w-full text-left py-2 px-3 hover:bg-[#002f5e] hover:text-white rounded-lg text-xs font-bold flex items-center gap-2"
          >
            <Scan className="w-4 h-4 text-sky-450" /> Escáner Lector (Góndolas)
          </button>

          <button
            id="mob_tab_list"
            onClick={() => {
              if (!activeSession) { alert('No hay ningún control comercial activo.'); return; }
              setActiveTab('listado'); setMobileMenuOpen(false);
            }}
            className="w-full text-left py-2 px-3 hover:bg-[#002f5e] hover:text-white rounded-lg text-xs font-bold flex items-center gap-2 justify-between"
          >
            <span className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-sky-450" /> Listado Dinámico
            </span>
            {activeSession && activeSession.scannedProducts.length > 0 && (
              <span className="bg-sky-500 text-slate-950 text-[10px] px-1.5 font-bold rounded-full font-mono">
                {activeSession.scannedProducts.length}
              </span>
            )}
          </button>

          <button
            id="mob_tab_historial"
            onClick={() => { setActiveTab('historial'); setMobileMenuOpen(false); }}
            className="w-full text-left py-2 px-3 hover:bg-[#002f5e] hover:text-white rounded-lg text-xs font-bold flex items-center gap-2"
          >
            <History className="w-4 h-4 text-sky-450" /> Historial de Actas
          </button>

          <button
            id="mob_tab_admin"
            onClick={() => { setActiveTab('admin'); setMobileMenuOpen(false); }}
            className="w-full text-left py-2 px-3 hover:bg-[#002f5e] hover:text-white rounded-lg text-xs font-bold flex items-center gap-2"
          >
            <Database className="w-4 h-4 text-sky-450" /> Panel Administrador
          </button>

          <button
            id="mob_tab_config"
            onClick={() => { setActiveTab('config'); setMobileMenuOpen(false); }}
            className="w-full text-left py-2 px-3 hover:bg-[#002f5e] hover:text-white rounded-lg text-xs font-bold flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4 text-sky-450" /> Configuración
          </button>

          <button
            id="mob_logout"
            onClick={handleLogout}
            className="w-full text-left py-2 px-3 border-t border-blue-900 hover:bg-red-950 hover:text-red-400 rounded-lg text-xs font-bold flex items-center gap-2 mt-2"
          >
            <LogOut className="w-4 h-4 text-red-500" /> Salir de Aplicación
          </button>
        </div>
      )}

      {/* BARRA DE RECUPERACIÓN SESIÓN ACTIVA SI ESTÁ EN OTRA VISTA */}
      {activeSession && activeTab !== 'escaner' && activeTab !== 'listado' && activeTab !== 'login' && (
        <div className="bg-[#003870] text-white font-semibold text-xs px-4 py-2.5 flex justify-between items-center shadow-md border-b border-blue-600">
          <div className="flex items-center gap-1.5 truncate">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-300"></span>
            </span>
            <span className="truncate">
              Tiene un control abierto en <strong className="text-sky-300">{activeSession.commerce.name}</strong> ({activeSession.scannedProducts.length} items escaneados)
            </span>
          </div>
          <div className="flex gap-2.5 flex-shrink-0">
            <button
              id="sticky_back_to_scanner"
              onClick={() => setActiveTab('escaner')}
              className="bg-sky-400 hover:bg-sky-300 text-slate-950 px-3 py-1 rounded font-bold text-[11px] transition-all cursor-pointer shadow-sm"
            >
              Ir al Escáner
            </button>
            <button
              id="sticky_back_to_list"
              onClick={() => setActiveTab('listado')}
              className="bg-[#002244] hover:bg-[#001122] text-slate-200 border border-blue-800 px-3 py-1 rounded font-bold text-[11px] transition-all cursor-pointer shadow-sm"
            >
              Cerrar control
            </button>
          </div>
        </div>
      )}

      {/* CONTENIDO PRINCIPAL DINÁMICO (Por ruteador de estado) */}
      <main className="flex-1 py-6 bg-[#f8fafc]">
        {activeTab === 'login' && (
          <Login onLoginSuccess={handleLoginSuccess} />
        )}

        {activeTab === 'inicio' && (
          <InicioControl 
            inspectorName={inspector} 
            onStartControl={handleStartControlSession}
            activeSession={activeSession}
          />
        )}

        {activeTab === 'escaner' && activeSession && (
          <Escaner 
            session={activeSession}
            settings={settings}
            onUpdateSession={handleUpdateSession}
            onNavigateToTab={(tab) => {
              if (tab === 'listado') setActiveTab('listado');
              if (tab === 'inicio') setActiveTab('inicio');
            }}
          />
        )}

        {activeTab === 'listado' && activeSession && (
          <Listado 
            session={activeSession}
            onUpdateSession={handleUpdateSession}
            onFinalizeSession={handleFinalizeSession}
            onNavigateToTab={(tab) => {
              if (tab === 'escaner') setActiveTab('escaner');
              if (tab === 'inicio') setActiveTab('inicio');
            }}
          />
        )}

        {activeTab === 'admin' && (
          <PanelAdmin />
        )}

        {activeTab === 'config' && (
          <Configuracion onSettingsUpdated={handleSettingsUpdated} />
        )}

        {activeTab === 'historial' && (
          <Historial />
        )}
      </main>

      {/* FOOTER INSTITUCIONAL */}
      <footer className="bg-slate-900 text-slate-450 text-[11px] py-4 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-300">Departamento Lealtad Comercial Catamarca</span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-500">Dirección de Fiscalización</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-slate-800 text-sky-450 border border-slate-700 font-mono font-bold px-1.5 py-0.5 rounded text-[10px]">PWA ACTIVO</span>
            <span className="text-slate-500">M.I.C.y E. • Catamarca Provincia © 2026</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
