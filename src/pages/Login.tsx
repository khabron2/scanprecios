/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShieldCheck, User, Lock, ArrowRight, CornerDownRight } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (inspectorName: string) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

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

      <div className="mt-8 text-center text-[11px] text-slate-400 max-w-sm leading-relaxed px-4">
        Departamento Lealtad Comercial Catamarca © 2026. Todos los derechos reservados bajo la ley de fiscalización y control de precios vigente.
      </div>
    </div>
  );
}
