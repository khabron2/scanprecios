/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { getAppSettings, saveAppSettings } from '../services/sheetsService';
import { AppSettings } from '../types';
import { Settings, Save, ShieldAlert, Sliders, Volume2, ShieldCheck, HelpCircle, HardDrive, RefreshCw } from 'lucide-react';

interface ConfiguracionProps {
  onSettingsUpdated: (updatedSettings: AppSettings) => void;
}

export default function Configuracion({ onSettingsUpdated }: ConfiguracionProps) {
  const [settings, setSettings] = useState<AppSettings>({
    googleAppsScriptUrl: '',
    autoScan: true,
    beepEnabled: true,
    vibrateEnabled: true,
    simulationMode: true,
    logoUrl: 'https://catamarca.gob.ar/images/logo_institucional.png'
  });

  const [message, setMessage] = useState('');

  useEffect(() => {
    setSettings(getAppSettings());
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveAppSettings(settings);
    onSettingsUpdated(settings);
    setMessage('Configuraciones guardadas con éxito en el almacenamiento persistente.');
    setTimeout(() => setMessage(''), 4000);
  };

  const handleTestConnection = async () => {
    if (!settings.googleAppsScriptUrl) {
      alert("Por favor ingrese una URL válida antes de realizar la prueba de conexión.");
      return;
    }

    setMessage('Probando ping a Google Sheets...');
    try {
      const pingUrl = `${settings.googleAppsScriptUrl}?action=getProducts`;
      const res = await fetch(pingUrl, { method: 'GET', redirect: 'follow' });
      if (res.ok) {
        alert("¡CONEXIÓN EXITOSA! Su App de control de Catamarca está vinculada correctamente a Google Sheets.");
        setSettings(prev => ({ ...prev, simulationMode: false }));
      } else {
        alert(`Fallo en respuesta del script de Google. Código de error: ${res.status}`);
      }
    } catch (e: any) {
      alert(`⚠️ ERROR DE CONEXIÓN: No se pudo conectar a la URL provista. Asegúrese de que:\n1. Haya publicado la App de Apps Script como aplicación web.\n2. Haya otorgado el acceso a 'Cualquiera'.\n3. Su dispositivo tenga acceso a Internet.\n\nDetalle técnico: ${e.message}`);
    } finally {
      setMessage('');
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-6">
      <div className="bg-white rounded-2xl shadow-md border border-slate-100 overflow-hidden">
        {/* Banner */}
        <div className="bg-[#003870] px-6 py-5 text-white flex items-center gap-3">
          <div className="p-2 bg-white/10 border border-white/20 rounded-lg text-white">
            <Settings className="w-5 h-5 animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-base font-bold font-space text-slate-100">Configuración Técnica</h1>
            <p className="text-[11px] text-slate-400 font-light mt-0.5">Vincule su planilla de cálculo oficial y modifique parámetros del hardware</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {message && (
            <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs font-semibold rounded-lg">
              {message}
            </div>
          )}

          {/* Bloque Modo Simulación */}
          <div className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/50 space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <span className="font-bold text-xs text-indigo-950 font-space block">Modo Simulación Demostrativo</span>
                <span className="text-[10px] text-indigo-550 leading-relaxed font-light mt-0.5 block">Permite evaluar el funcionamiento del escáner con productos falsos sin conexión real a Sheets.</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  id="toggle_simulation_mode"
                  type="checkbox"
                  checked={settings.simulationMode}
                  onChange={(e) => setSettings({ ...settings, simulationMode: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-350 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-900"></div>
              </label>
            </div>

            {settings.simulationMode && (
              <div className="p-2.5 bg-white border border-indigo-150 rounded-lg text-[10px] text-indigo-700 flex items-start gap-1.5 leading-snug">
                <ShieldCheck className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                <span>La base cargará los 12 productos locales configurados por defecto de manera offline en <strong className="font-mono">localStorage</strong>. ¡Excelente para pruebas rápidas en la PC o móviles!</span>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold text-blue-700 uppercase tracking-wider border-b border-dashed border-slate-250 pb-1">Conexión Google Sheets</h3>

            <div>
              <label className="block text-xs font-semibold text-slate-650 mb-1.5">Google Apps Script Web App URL</label>
              <input
                id="gas_url_input"
                type="url"
                value={settings.googleAppsScriptUrl}
                onChange={(e) => setSettings({ ...settings, googleAppsScriptUrl: e.target.value })}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full px-3 py-2 border border-slate-205 rounded-xl text-xs font-mono focus:outline-none focus:border-slate-800 bg-slate-50 focus:bg-white transition-all"
              />
              <span className="text-[10px] text-slate-400 block mt-1 leading-normal">
                Esta URL se obtiene al realizar la "Nueva implementación" de tipo Web App dentro de Apps Script. Debe dar acceso a "Cualquiera".
              </span>
            </div>

            {settings.googleAppsScriptUrl && (
              <button
                id="test_conn_btn"
                type="button"
                onClick={handleTestConnection}
                className="w-full py-2 bg-slate-50 hover:bg-slate-100 border border-slate-250 text-slate-705 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Probar Conexión con Sheets
              </button>
            )}
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold text-blue-700 uppercase tracking-wider border-b border-dashed border-slate-250 pb-1">Uso de Hardware y Señales</h3>

            <div className="flex justify-between items-center py-1">
              <div>
                <span className="font-semibold text-xs text-slate-700 block">Zumbido de Confirmación (Beep)</span>
                <span className="text-[10px] text-slate-400 block font-light">Emite sonido digital al hallar o escanear productos en góndolas.</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  id="toggle_beep_pref"
                  type="checkbox"
                  checked={settings.beepEnabled}
                  onChange={(e) => setSettings({ ...settings, beepEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-205 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className="flex justify-between items-center py-1 border-t border-slate-100">
              <div>
                <span className="font-semibold text-xs text-slate-700 block">Vibración al Detectar</span>
                <span className="text-[10px] text-slate-400 block font-light">Zumba el móvil al leer códigos válidos (sólo dispositivos móviles).</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  id="toggle_vibrate_pref"
                  type="checkbox"
                  checked={settings.vibrateEnabled}
                  onChange={(e) => setSettings({ ...settings, vibrateEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-205 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold text-blue-700 uppercase tracking-wider border-b border-dashed border-slate-250 pb-1">Branding Institucional</h3>

            <div>
              <label className="block text-xs font-semibold text-slate-650 mb-1.5">URL del Logo Estatal / Municipal</label>
              <input
                id="logo_url_input"
                type="url"
                value={settings.logoUrl}
                onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 border border-slate-205 rounded-xl text-xs font-mono focus:outline-none focus:border-slate-800 bg-slate-50 focus:bg-white transition-all"
              />
            </div>
          </div>

          <button
            id="save_settings_btn"
            type="submit"
            className="w-full py-3 bg-[#003870] hover:bg-[#002f5e] text-white hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-md mt-4 cursor-pointer"
          >
            <Save className="w-4 h-4 text-sky-305" /> Guardar Todo el Perfil de Configuración
          </button>
        </form>
      </div>
    </div>
  );
}
