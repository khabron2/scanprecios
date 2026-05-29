/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShieldCheck, User, Lock, ArrowRight, CornerDownRight, Smartphone, Share2, Chrome, ChevronDown, ChevronUp, AlertCircle, Sparkles, Compass } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (inspectorName: string) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Credenciales institucionales o cualquier acceso rápido para probar la app
    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    if ((cleanUser === 'catamarca' && cleanPass === 'lealtad') || 
        (cleanUser === 'admin' && cleanPass === 'admin') ||
        (cleanUser === 'inspector' && cleanPass === '1234')) {
      const formattedName = cleanUser === 'catamarca' ? 'Inspector Lealtad Catamarca' : 
                            cleanUser === 'inspector' ? 'Agente Inspector Fiscal' : 'Administrador de Sistema';
      onLoginSuccess(formattedName);
    } else {
      setError('Credenciales incorrectas. Pruebe "catamarca" y "lealtad".');
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
        {/* Cabecera Tarjeta */}
        <div className="bg-[#003870] px-6 py-8 text-white relative">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-10 -mt-10"></div>
          
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 border border-white/25 rounded-xl text-white">
              <ShieldCheck className="w-7 h-7 text-sky-300" />
            </div>
            <div>
              <p className="text-xs tracking-widest text-[#9bc1ed] uppercase font-semibold font-space">Gobierno de Catamarca</p>
              <h1 className="text-lg font-bold font-space text-slate-100 tracking-tight leading-none mt-1">
                Lealtad Comercial
              </h1>
            </div>
          </div>
          <p className="text-xs text-sky-100 mt-4 leading-relaxed font-light">
            Sistema Oficial de Control de Precios y Abastecimiento Comercial — Catamarca Inspecciones
          </p>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-600 text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Usuario Inspector
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <User className="w-4 h-4" />
              </span>
              <input
                id="login_username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ejemplo: catamarca"
                required
                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-blue-500 focus:outline-none transition-all placeholder:text-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Contraseña de Fiscalización
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <Lock className="w-4 h-4" />
              </span>
              <input
                id="login_password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite clave secreta"
                required
                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-blue-500 focus:outline-none transition-all placeholder:text-slate-400"
              />
            </div>
          </div>

          <button
            id="login_submit_btn"
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-3 bg-[#003870] hover:bg-[#002f5e] border border-transparent rounded-xl text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#003870] transition-all shadow-md group mt-2"
          >
            Acceder al Sistema
            <ArrowRight className="w-4 h-4 text-sky-300 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            id="login_bypass_btn"
            type="button"
            onClick={() => onLoginSuccess('Inspector de Guardia (Catamarca)')}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 hover:border-blue-400 rounded-xl text-xs font-bold text-slate-700 transition-all cursor-pointer"
          >
            Entrar sin contraseña (Acceso Directo)
          </button>
        </form>

        {/* Footer interior con credenciales de prueba */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-500">
          <div className="flex items-start gap-1">
            <CornerDownRight className="w-3.5 h-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
            <div>
              <span className="font-semibold text-slate-700">Acceso Inspector Demostración:</span>
              <div className="mt-1 flex items-center gap-2">
                <span className="bg-slate-200 px-1.5 py-0.5 rounded text-[10px] font-mono select-all">catamarca</span>
                <span className="text-slate-400">/</span>
                <span className="bg-slate-200 px-1.5 py-0.5 rounded text-[10px] font-mono select-all">lealtad</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECCIÓN PWA / INSTALACIÓN PANTALLA COMPLETA */}
      <div className="w-full max-w-md mt-4 bg-slate-100 border border-slate-200 rounded-2xl overflow-hidden transition-all duration-300">
        <button
          id="toggle_pwa_guide"
          type="button"
          onClick={() => setShowInstallGuide(!showInstallGuide)}
          className="w-full px-5 py-3.5 flex justify-between items-center text-xs font-bold text-slate-700 hover:bg-slate-200 transition-all cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#003870] animate-bounce" />
            📱 ¿Cómo instalar y ver en PANTALLA COMPLETA?
          </span>
          <span className="text-slate-500 font-bold">
            {showInstallGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showInstallGuide && (
          <div className="p-5 border-t border-slate-200 bg-white space-y-4 text-xs text-slate-600">
            <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-slate-700 flex gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">
                <strong>¿Por qué instalar?</strong> Al instalar la app en su inicio, se abrirá en <span className="font-bold text-[#003870]">Pantalla Completa</span> (sin barras de navegador web) y el sistema mantendrá guardado de forma permanente el permiso de acceso a la <span className="font-bold">cámara trasera</span>.
              </p>
            </div>

            <div className="space-y-3">
              {/* Opción iOS */}
              <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-150">
                <div className="flex items-center gap-1.5 font-bold text-[#003870] text-xs">
                  <Compass className="w-4 h-4 text-sky-600" />
                  Instalar en iPhone / iPad (Safari)
                </div>
                <ol className="list-decimal list-inside pl-1 text-[11px] leading-relaxed text-slate-600 space-y-1">
                  <li>Abra la app desde el navegador <strong className="text-slate-800">Safari</strong> oficial.</li>
                  <li>Presione el botón <strong className="text-slate-800 inline-flex items-center gap-1 whitespace-nowrap">Compartir <Share2 className="w-3 h-3 text-blue-500" /></strong> (flecha arriba).</li>
                  <li>Deslice hacia abajo y pulse <strong className="text-slate-800">"Agregar a la pantalla de inicio"</strong>.</li>
                  <li>Guarde con el nombre por defecto. ¡Listo! Ábrala desde su escritorio.</li>
                </ol>
              </div>

              {/* Opción Android */}
              <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-150">
                <div className="flex items-center gap-1.5 font-bold text-[#003870] text-xs">
                  <Chrome className="w-4 h-4 text-amber-600" />
                  Instalar en Android (Chrome)
                </div>
                <ol className="list-decimal list-inside pl-1 text-[11px] leading-relaxed text-slate-600 space-y-1">
                  <li>Abra el enlace en el navegador <strong className="text-slate-800">Google Chrome</strong>.</li>
                  <li>Presione el menú de <strong className="text-slate-800">3 puntos</strong> verticales arriba a la derecha.</li>
                  <li>Toque la opción <strong className="text-slate-800">"Instalar aplicación"</strong> o <strong className="text-slate-800">"Agregar a la pantalla principal"</strong>.</li>
                  <li>Presione "Aceptar" o "Instalar". Se descargará el acceso directo de inmediato.</li>
                </ol>
              </div>
            </div>

            <p className="text-[10px] text-center text-slate-400 font-light italic leading-normal">
              * Nota: Si se encuentra dentro de navegadores integrados (como WhatsApp, Gmail o Telegram), pulse primero en "Abrir en navegador del sistema".
            </p>
          </div>
        )}
      </div>

      <div className="mt-8 text-center text-[11px] text-slate-400 max-w-sm leading-relaxed px-4">
        Departamento Lealtad Comercial Catamarca © 2026. Todos los derechos reservados bajo la ley de fiscalización y control de precios vigente.
      </div>
    </div>
  );
}
