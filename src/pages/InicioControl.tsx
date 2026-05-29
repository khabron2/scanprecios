/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Play, Store, ClipboardList, MapPin, User, FileText, Smartphone } from 'lucide-react';
import { CommerceData, ControlSession } from '../types';

interface InicioControlProps {
  inspectorName: string;
  onStartControl: (session: ControlSession) => void;
  activeSession: ControlSession | null;
}

const LOCALIDADES_CATAMARCA = [
  "San Fernando del Valle",
  "Valle Viejo",
  "Fray Mamerto Esquiú",
  "Andalgalá",
  "Belén",
  "Santa María",
  "Tinogasta",
  "Recreo",
  "Ancasti",
  "El Alto",
  "Pomán",
  "La Paz",
  "Capayán"
];

const SUPERMERCADOS_COMUNES = [
  "Super Vea (Cencosud)",
  "Carrefour",
  "ChangoMás",
  "Distribuidora El Cholo",
  "Supermercado Comodín",
  "La Anónima",
  "Fiambrería y Almacén Catamarca",
  "Minimarket Independiente"
];

export default function InicioControl({ inspectorName, onStartControl, activeSession }: InicioControlProps) {
  const [formData, setFormData] = useState<CommerceData>({
    name: '',
    supermarket: 'Carrefour',
    address: '',
    locality: 'San Fernando del Valle',
    owner: '',
    cuit: '',
    phone: '',
    observations: '',
    inspector: inspectorName,
    date: '',
    time: ''
  });

  useEffect(() => {
    // Generar fecha y hora actual automáticamente
    const now = new Date();
    const formattedDate = now.toLocaleDateString('es-AR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const formattedTime = now.toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    setFormData(prev => ({
      ...prev,
      inspector: prev.inspector || inspectorName,
      date: formattedDate,
      time: formattedTime
    }));
  }, [inspectorName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.address) {
      alert("Por favor complete el nombre del comercio y la dirección.");
      return;
    }

    // Crear ID único de control
    const controlId = "CTRL-" + Date.now().toString().slice(-6);

    const newSession: ControlSession = {
      id: controlId,
      commerce: formData,
      scannedProducts: [],
      completed: false
    };

    onStartControl(newSession);
  };

  // Cargar datos rápidos de prueba para agilizar fiscalización
  const handleAutoFill = (type: 'vea' | 'carrefour' | 'almacen') => {
    const now = new Date();
    const formattedDate = now.toLocaleDateString('es-AR', { year: 'numeric', month: '2-digit', day: '2-digit' });
    const formattedTime = now.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

    if (type === 'vea') {
      setFormData({
        name: 'Vea Catamarca Terminal',
        supermarket: 'Super Vea (Cencosud)',
        address: 'Av. Güemes 850',
        locality: 'San Fernando del Valle',
        owner: 'Cencosud S.A.',
        cuit: '30-68731043-4',
        phone: '0383-4458900',
        observations: 'Control de Precios Cuidados Trimestral.',
        inspector: inspectorName,
        date: formattedDate,
        time: formattedTime
      });
    } else if (type === 'carrefour') {
      setFormData({
        name: 'Carrefour Catamarca Centro',
        supermarket: 'Carrefour',
        address: 'Peatonal Rivadavia 540',
        locality: 'San Fernando del Valle',
        owner: 'INC S.A.',
        cuit: '30-54674324-5',
        phone: '0383-4431200',
        observations: 'Control preventivo por denuncias de desabastecimiento.',
        inspector: inspectorName,
        date: formattedDate,
        time: formattedTime
      });
    } else {
      setFormData({
        name: 'Almacén El Jumeal',
        supermarket: 'Minimarket Independiente',
        address: 'Av. Arturo Illia 1240',
        locality: 'San Fernando del Valle',
        owner: 'Luis Alfonso Pérez',
        cuit: '20-25444333-8',
        phone: '3834-556677',
        observations: 'Visita de asesoramiento sobre rotulado de góndolas.',
        inspector: inspectorName,
        date: formattedDate,
        time: formattedTime
      });
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="bg-white rounded-2xl shadow-md border border-slate-100 overflow-hidden">
        {/* Encabezado */}
        <div className="bg-[#003870] px-6 py-5 text-white flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 border border-white/20 rounded-lg text-white">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold font-space text-slate-100 tracking-tight">
                Iniciar Inspección Comercial
              </h1>
              <p className="text-xs text-slate-400 font-light mt-0.5">
                Complete los datos obligatorios para habilitar el lector de código de barras
              </p>
            </div>
          </div>
          
          <div className="hidden sm:block text-[10px] font-mono text-slate-400 bg-slate-900 px-2 py-1 rounded">
            Catamarca Fiscaliza
          </div>
        </div>

        {/* Acceso Rápido */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-100">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Completado Rápido para Demostración:</p>
          <div className="flex flex-wrap gap-2">
            <button
              id="fill_vea_btn"
              type="button"
              onClick={() => handleAutoFill('vea')}
              className="px-3 py-1.5 bg-white border border-slate-200 hover:border-blue-500 rounded-lg text-xs font-medium text-slate-700 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Store className="w-3.5 h-3.5 text-green-600" /> Vea Suc. Güemes
            </button>
            <button
              id="fill_carrefour_btn"
              type="button"
              onClick={() => handleAutoFill('carrefour')}
              className="px-3 py-1.5 bg-white border border-slate-200 hover:border-blue-500 rounded-lg text-xs font-medium text-slate-700 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Store className="w-3.5 h-3.5 text-blue-600" /> Carrefour Rivadavia
            </button>
            <button
              id="fill_almacen_btn"
              type="button"
              onClick={() => handleAutoFill('almacen')}
              className="px-3 py-1.5 bg-white border border-slate-200 hover:border-blue-500 rounded-lg text-xs font-medium text-slate-700 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Store className="w-3.5 h-3.5 text-amber-500" /> Almacén Barrial
            </button>
          </div>
        </div>

        {/* Formulario de Alta de Control */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Fila Inspector auto */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-blue-600" />
              <div>
                <span className="font-semibold block text-slate-400">Inspector a Cargo:</span>
                <span className="text-slate-900 font-medium">{formData.inspector}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 border-t md:border-t-0 md:border-l border-slate-200 pt-2 md:pt-0 md:pl-4">
              <span className="font-semibold block text-slate-400">Fecha:</span>
              <span className="text-slate-900 font-mono font-medium">{formData.date}</span>
            </div>
            <div className="flex items-center gap-2 border-t md:border-t-0 md:border-l border-slate-200 pt-2 md:pt-0 md:pl-4">
              <span className="font-semibold block text-slate-400">Hora de Inicio:</span>
              <span className="text-slate-900 font-mono font-medium">{formData.time}</span>
            </div>
          </div>

          <h2 className="text-xs font-semibold uppercase tracking-wider text-blue-700 border-b border-dashed border-slate-200 pb-1 mt-6">
            Identificación de la Sucursal Comercial
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Nombre Comercial</label>
              <input
                id="commerce_name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ejemplo: Supermercado Vea Sucursal 22"
                required
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-slate-800 transition-all bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Categoría / Razón Social Principal</label>
              <select
                id="commerce_supermarket"
                value={formData.supermarket}
                onChange={(e) => setFormData({ ...formData, supermarket: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-slate-800 transition-all bg-white"
              >
                {SUPERMERCADOS_COMUNES.map((sup) => (
                  <option key={sup} value={sup}>{sup}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Dirección Física</label>
              <input
                id="commerce_address"
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Calle y altura del comercio"
                required
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-slate-800 transition-all bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Localidad</label>
              <select
                id="commerce_locality"
                value={formData.locality}
                onChange={(e) => setFormData({ ...formData, locality: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-slate-800 transition-all bg-white"
              >
                {LOCALIDADES_CATAMARCA.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>
          </div>

          <h2 className="text-xs font-semibold uppercase tracking-wider text-blue-700 border-b border-dashed border-slate-200 pb-1 pt-4">
            Datos Fiscales y de Contacto
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Propietario / Gerente</label>
              <input
                id="commerce_owner"
                type="text"
                value={formData.owner}
                onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                placeholder="Nombre del titular responsable"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-slate-800 transition-all bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">CUIT (Opcional)</label>
              <input
                id="commerce_cuit"
                type="text"
                value={formData.cuit}
                onChange={(e) => setFormData({ ...formData, cuit: e.target.value })}
                placeholder="Ej: 30-XXXXXXXX-X"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-slate-800 transition-all bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Teléfono Comercio</label>
              <input
                id="commerce_phone"
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="Núm. contacto"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-slate-800 transition-all bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Observaciones de Entrada</label>
            <textarea
              id="commerce_observations"
              rows={2}
              value={formData.observations}
              onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
              placeholder="Detalles sobre rotación, cartelería u otros detalles antes de iniciar."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-slate-800 transition-all bg-white"
            />
          </div>

          {activeSession && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs flex flex-col gap-1">
              <p className="font-semibold">⚠️ Ya tienes un control activo en proceso:</p>
              <p className="font-mono text-[11px]">{activeSession.commerce.name} en {activeSession.commerce.locality}</p>
              <p className="mt-1">Si inicias este nuevo control, el anterior se guardará temporalmente o puedes continuar con el ya iniciado.</p>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex gap-3">
            <button
              id="start_control_submit_btn"
              type="submit"
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-[#003870] hover:bg-[#002f5e] border border-transparent rounded-xl text-sm font-semibold text-white hover:scale-[1.01] transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 shadow-md group cursor-pointer"
            >
              <Play className="w-4 h-4 text-sky-300 fill-sky-300 group-hover:scale-110 transition-transform" />
              Iniciar Control e Ir al Escáner
            </button>
          </div>
        </form>
      </div>

      {/* PWA Badge Informative */}
      <div className="mt-6 p-4 bg-[#003870] rounded-2xl text-white text-xs border border-blue-900 flex items-center gap-3">
        <div className="p-2 bg-white/10 text-white rounded-lg">
          <Smartphone className="w-5 h-5" />
        </div>
        <div>
          <span className="font-bold text-sky-400 block font-space">Aplicación PWA Instalable Catamarca</span>
          <span className="text-slate-150">Puedes usar esta herramienta fuera de línea durante las auditorías de productos si la señal del comercio es débil.</span>
        </div>
      </div>
    </div>
  );
}
