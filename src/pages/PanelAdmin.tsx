/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { getHistory, clearHistory, fetchAllProducts, resetSimulatedDatabase, syncProductsFromSheets } from '../services/sheetsService';
import { GOOGLE_APPS_SCRIPT_CODE } from '../services/gasCode';
import { ControlHistoryItem, Product } from '../types';
import { Clipboard, Shield, BookOpen, Clock, FileDown, RotateCcw, Search, BarChart3, Database, Check, Layers, Image as ImageIcon, ExternalLink, Settings, Copy, RefreshCw } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function PanelAdmin() {
  const [history, setHistory] = useState<ControlHistoryItem[]>([]);
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'history' | 'database' | 'script'>('history');

  // Buscadores
  const [historySearch, setHistorySearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  
  // Feedback copy
  const [copied, setCopied] = useState(false);
  const [isResettingDb, setIsResettingDb] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    // Cargar historial y base de productos local en el ciclo
    setHistory(getHistory());
    loadProductsDB();
  }, [activeSubTab]);

  const loadProductsDB = async () => {
    try {
      const prods = await fetchAllProducts();
      setProductsList(prods);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSyncFromSheets = async () => {
    setIsSyncing(true);
    try {
      const res = await syncProductsFromSheets();
      if (res.success) {
        alert(`¡Sincronización Exitosa!\nSe han descargado y cargado localmente ${res.count} productos de tu planilla de Google Sheets.`);
        await loadProductsDB();
      } else {
        alert(`Problema de Sincronización:\n${res.error}`);
      }
    } catch (e: any) {
      alert(`Error inesperado al conectar: ${e.message || e}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleResetSimulatorDb = () => {
    if (window.confirm("¿Seguro que desea reestablecer la base de datos de simulación al listado oficial por defecto de Catamarca? Se perderán las modificaciones locales de precios si no se actualizaron en Google Sheets.")) {
      setIsResettingDb(true);
      resetSimulatedDatabase();
      setTimeout(async () => {
        await loadProductsDB();
        setIsResettingDb(false);
        alert("Base de simulación restaurada con éxito.");
      }, 800);
    }
  };

  const handleClearHistoryAll = () => {
    if (window.confirm("⚠️ ¿CUIDADO: Desea purgar el HISTORIAL LOCAL de inspecciones en este dispositivo? Se borrarán todos los registros acumulados localmente.")) {
      clearHistory();
      setHistory([]);
    }
  };

  // Filtrado de Historial
  const filteredHistory = history.filter(item => {
    const q = historySearch.toLowerCase().trim();
    if (!q) return true;
    return (
      item.commerce.name.toLowerCase().includes(q) ||
      item.commerce.locality.toLowerCase().includes(q) ||
      item.commerce.inspector.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q)
    );
  });

  // Filtrado de Base
  const filteredProducts = productsList.filter(p => {
    const q = productSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      p.description.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q)
    );
  });

  // Métricas acumuladas del historial
  const totalAuditsNum = history.length;
  const totalAmountAudited = history.reduce((sum, item) => sum + item.totalAmount, 0);
  const totalProductsAudited = history.reduce((sum, item) => sum + item.totalProducts, 0);
  const totalNewAudites = history.reduce((sum, item) => sum + item.newProducts, 0);
  const totalDeviates = history.reduce((sum, item) => sum + item.updatedProducts, 0);

  // RE-GENERAR PDF DESDE HISTORIAL
  const handleRegeneratePdfFromHistory = (item: ControlHistoryItem) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const c = item.commerce;

      // Banner institucional
      doc.setFillColor(0, 56, 112); // Deep blue 
      doc.rect(0, 0, 210, 36, 'F');

      doc.setFillColor(14, 165, 233); // Sky blue
      doc.rect(0, 36, 210, 2, 'F');

      // Título
      doc.setTextColor(255, 255, 255);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(14);
      doc.text("GOBIERNO DE LA PROVINCIA DE CATAMARCA", 14, 12);
      
      doc.setFontSize(11);
      doc.setTextColor(14, 165, 233); // Sky blue accent
      doc.text("DIRECCIÓN DE FISCALIZÁCION Y REPRESIÓN DEL FRAUDE COMERCIAL", 14, 18);
      
      doc.setFontSize(13);
      doc.setTextColor(255, 255, 255);
      doc.text("DUPLICADO ARCHIVADO - REPORTE DE LEALTAD COMERCIAL", 14, 26);

      // Metadatos
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.text(`ID CONTROL: ${item.id}`, 155, 12);
      doc.text(`FECHA ORIGINAL: ${c.date}`, 155, 18);
      doc.text(`HORA INICIO: ${c.time}`, 155, 24);

      // Bloque de Comercio
      doc.setFillColor(248, 250, 252); 
      doc.roundedRect(12, 45, 186, 38, 2, 2, 'F');
      
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text("DETALLES COMERCIALES DE CONTROL", 16, 51);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8.5);
      doc.text(`Comercio fiscalizado: ${c.name} (${c.supermarket})`, 16, 58);
      doc.text(`Dirección declarada: ${c.address}, ${c.locality} - Provincia de Catamarca`, 16, 64);
      doc.text(`Titular / Gerente: ${c.owner || 'S/D'}`, 16, 70);
      doc.text(`CUIT: ${c.cuit || 'S/D'}          Teléfono: ${c.phone || 'S/D'}`, 16, 76);

      doc.text(`Inspector actuante: ${c.inspector}`, 120, 58);
      doc.text(`Método: Relevamiento con Escáner Móvil`, 120, 64);
      doc.text(`Fecha Firma: Recibida digitalmente`, 120, 70);

      const tableRows = item.scannedProducts.map((p, idx) => [
        (idx + 1).toString(),
        p.code,
        p.brand,
        p.description,
        p.unit,
        `$${p.originalPrice.toFixed(2)}`,
        `$${p.currentPrice.toFixed(2)}`,
        p.quantity.toString(),
        p.state === 'new' ? 'NUEVO' : p.state === 'updated' ? 'DESVIADO' : 'CONFORME',
        p.observations || '-'
      ]);

      const tableHeaders = [
        ["#", "CÓDIGO", "MARCA", "DESCRIPCIÓN", "UNID.", "PR. BASE", "PR. Góndola", "CANT.", "ESTADO", "OBSERVACIÓN"]
      ];

      autoTable(doc, {
        head: tableHeaders,
        body: tableRows,
        startY: 88,
        theme: 'striped',
        headStyles: {
          fillColor: [15, 23, 42],
          textColor: [255, 255, 255],
          fontSize: 7.5,
          fontStyle: 'bold',
          halign: 'center'
        },
        bodyStyles: {
          fontSize: 7,
          valign: 'middle'
        },
        columnStyles: {
          0: { cellWidth: 7, halign: 'center' },
          1: { cellWidth: 20 },
          2: { cellWidth: 16 },
          3: { cellWidth: 35 },
          4: { cellWidth: 14 },
          5: { cellWidth: 15, halign: 'right' },
          6: { cellWidth: 15, halign: 'right' },
          7: { cellWidth: 11, halign: 'center' },
          8: { cellWidth: 18, halign: 'center' },
          9: { cellWidth: 30 }
        },
        didDrawPage: (data) => {
          doc.setFontSize(7.5);
          doc.setTextColor(120);
          doc.text("Lealtad Comercial Catamarca - Ministerio de Industria, Comercio y Empleo Catamarca", 14, 285);
          doc.text(`Página ${doc.getNumberOfPages()}`, 180, 285);
        }
      });

      // Sumario final
      const finalY = (doc as any).lastAutoTable.finalY + 10;
      const metricsBoxY = finalY < 230 ? finalY : (doc.addPage(), 20);

      doc.setFillColor(241, 245, 249);
      doc.roundedRect(12, metricsBoxY, 186, 22, 1, 1, 'F');

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text("RESUMEN DE DUPLICADO:", 16, metricsBoxY + 6);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.text(`Nuevos registrados: ${item.newProducts} productos      Precios alterados: ${item.updatedProducts}`, 16, metricsBoxY + 12);
      doc.text(`Acumulado general auditoría: ${totalProductsAudited} unidades controlados`, 16, metricsBoxY + 17);

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.text(`VALOR TOTAL FISCALIZADO: $${item.totalAmount.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`, 115, metricsBoxY + 12);

      const signY = metricsBoxY + 28;
      doc.setFontSize(7.5);
      doc.setFont("Helvetica", "normal");
      doc.text("Firma o Sello Inspector:", 22, signY + 15);
      doc.text("Explotador Responsable:", 125, signY + 15);

      doc.line(22, signY + 11, 82, signY + 11);
      doc.line(125, signY + 11, 185, signY + 11);

      const pdfName = `Control_Duplicado_${item.id}_${c.name.replace(/\s+/g, '_')}.pdf`;
      doc.save(pdfName);
    } catch (e: any) {
      alert("Error al regenerar PDF: " + e.message);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 space-y-4">
      {/* Bento Grid Principal Admin */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        {/* Card 1: Controles completados */}
        <div className="bg-[#003870] text-white rounded-2xl p-4 border border-blue-900 shadow-sm relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-3 -translate-y-3 w-20 h-20 bg-white/5 rounded-full blur-xl"></div>
          <span className="text-[10px] text-sky-300 uppercase font-bold tracking-wider font-space">Inspecciones Totales</span>
          <p className="text-3xl font-bold font-mono mt-1">{totalAuditsNum}</p>
          <span className="text-[10px] text-sky-205 block mt-1 flex items-center gap-1">
            <Clock className="w-3 h-3 text-sky-300" /> Registrados en el equipo
          </span>
        </div>

        {/* Card 2: Monto controlado */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Monto Fiscalizado</span>
          <p className="text-xl font-bold font-mono mt-1 text-slate-800">
            ${totalAmountAudited.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
          </p>
          <span className="text-[10px] text-slate-400 block mt-1">Acumulado bruto</span>
        </div>

        {/* Card 3: Desviaciones */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Precios Desviados</span>
          <p className="text-xl font-bold font-mono mt-1 text-red-650">{totalDeviates} items</p>
          <span className="text-[10px] text-slate-400 block mt-1">Faltas a precios acordados</span>
        </div>

        {/* Card 4: Nuevos de gondola */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Nuevos Tipificados</span>
          <p className="text-xl font-bold font-mono mt-1 text-amber-600">{totalNewAudites} items</p>
          <span className="text-[10px] text-slate-400 block mt-1">Dados de alta en Sheets</span>
        </div>
      </div>

      {/* Navegación Sub-menú Admin */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="flex border-b border-slate-100 bg-slate-50">
          <button
            id="subtab_history_btn"
            onClick={() => setActiveSubTab('history')}
            className={`flex-1 py-3 text-xs font-bold font-space flex items-center justify-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeSubTab === 'history' ? 'border-[#003870] bg-white text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Clock className="w-4 h-4 text-[#003870]" /> Historial de Actas
          </button>
          
          <button
            id="subtab_database_btn"
            onClick={() => setActiveSubTab('database')}
            className={`flex-1 py-3 text-xs font-bold font-space flex items-center justify-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeSubTab === 'database' ? 'border-[#003870] bg-white text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Database className="w-4 h-4 text-[#003870]" /> Base de Datos General ({productsList.length})
          </button>

          <button
            id="subtab_script_btn"
            onClick={() => setActiveSubTab('script')}
            className={`flex-1 py-3 text-xs font-bold font-space flex items-center justify-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeSubTab === 'script' ? 'border-[#003870] bg-white text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Settings className="w-4 h-4 text-[#003870]" /> Código Google Sheets (Instalar)
          </button>
        </div>

        {/* CONTENIDOS SUBTAB */}
        <div className="p-5">
          
          {/* 1. SECCIÓN HISTORIAL */}
          {activeSubTab === 'history' && (
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row justify-between items-center gap-3">
                
                <div className="relative w-full md:max-w-xs">
                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-400">
                    <Search className="w-3.5 h-3.5" />
                  </span>
                  <input
                    id="search_history_input"
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Filtrar por comercio o inspector..."
                    className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-200 focus:bg-white rounded-lg focus:outline-none"
                  />
                </div>

                {history.length > 0 && (
                  <button
                    id="clear_all_history_button"
                    onClick={handleClearHistoryAll}
                    className="px-3 py-1.5 hover:bg-red-50 text-red-650 border border-slate-200 hover:border-red-200 transition-all rounded-lg text-xs font-semibold flex items-center gap-1 flex-shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Borrar todo el historial
                  </button>
                )}
              </div>

              {filteredHistory.length > 0 ? (
                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  <table className="min-w-full divide-y divide-slate-150 text-left text-xs text-slate-600 bg-white">
                    <thead className="bg-slate-50 font-bold font-space text-[10px] text-slate-400 uppercase">
                      <tr>
                        <th className="px-4 py-3">Código</th>
                        <th className="px-4 py-3">Establecimiento / Localidad</th>
                        <th className="px-4 py-3">Inspector</th>
                        <th className="px-4 py-3">Auditoría</th>
                        <th className="px-4 py-3 text-right">Monto Total</th>
                        <th className="px-4 py-3 text-center">Exportar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-light text-slate-800">
                      {filteredHistory.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/50 transition-all">
                          <td className="px-4 py-3 font-mono font-bold text-slate-705">
                            {item.id}
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-semibold block">{item.commerce.name}</span>
                            <span className="text-[10px] text-slate-400 block">{item.commerce.address}, {item.commerce.locality}</span>
                          </td>
                          <td className="px-4 py-3 font-medium">
                            {item.commerce.inspector}
                          </td>
                          <td className="px-4 py-3">
                            <span className="block text-[10px] text-slate-400 font-mono">{item.completedAt.split('T')[0]}</span>
                            <span className="text-[10px] mt-0.5 inline-flex gap-1">
                              <span className="bg-slate-105 border rounded px-1 text-[9px] text-slate-500 font-mono">Tot: {item.totalProducts}</span>
                              <span className="bg-amber-105 border rounded px-1 text-[9px] text-amber-700 font-mono">Nuev: {item.newProducts}</span>
                              <span className="bg-rose-105 border rounded px-1 text-[9px] text-rose-700 font-mono">Mod: {item.updatedProducts}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold">
                            ${item.totalAmount.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              id={`history_pdf_trigger_${item.id}`}
                              onClick={() => handleRegeneratePdfFromHistory(item)}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-900 border border-slate-200 hover:border-blue-200 rounded text-[10px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <FileDown className="w-3.5 h-3.5 text-blue-600" /> Duplicado PDF
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed text-slate-400">
                  <p className="text-xs">No se encontraron actas terminadas en este dispositivo.</p>
                  <p className="text-[10px] text-slate-400 mt-1">Haga un control e imprima el informe final para verlo en este log.</p>
                </div>
              )}
            </div>
          )}

          {/* 2. SECCIÓN BASE DE DATOS */}
          {activeSubTab === 'database' && (
            <div className="space-y-4">
              {/* Card de ayuda informativa */}
              <div className="bg-blue-50/55 border border-blue-100 rounded-xl p-3.5 flex items-start gap-3">
                <div className="p-1 px-1.5 bg-blue-100 border border-blue-200 rounded text-blue-800 font-bold text-xs mt-0.5 animate-pulse">
                  INFO
                </div>
                <div className="text-xs text-slate-700 space-y-1">
                  <p className="font-semibold text-[#003870]">Sincronización de Base de Datos General</p>
                  <p className="font-light text-[11px] leading-relaxed">
                    Si agregaste productos directamente en tu planilla de Google Sheets, haz clic en el botón <strong className="font-bold">"Sincronizar y Descargar de Sheets"</strong> para descargarlos y guardarlos localmente en el persistente del equipo.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                
                <div className="relative flex-1 max-w-sm">
                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-400">
                    <Search className="w-3.5 h-3.5" />
                  </span>
                  <input
                    id="search_db_input"
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Buscar producto por nombre, marca o código..."
                    className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-200 focus:bg-white rounded-lg focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    id="sync_now_from_sheets_btn"
                    onClick={handleSyncFromSheets}
                    disabled={isSyncing}
                    className="px-3 py-1.5 bg-[#003870] hover:bg-[#002f5e] disabled:bg-slate-300 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-sky-200 ${isSyncing ? 'animate-spin' : ''}`} />
                    {isSyncing ? 'Sincronizando...' : 'Sincronizar y Descargar de Sheets'}
                  </button>

                  <button
                    id="reset_simulator_db_btn"
                    onClick={handleResetSimulatorDb}
                    disabled={isResettingDb}
                    className="px-3 py-1.5 hover:bg-amber-50 text-amber-800 border border-amber-250 transition-all rounded-lg text-xs font-semibold flex items-center gap-1 flex-shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> {isResettingDb ? 'Restaurando...' : 'Restaurar Base de Prueba Catamarca'}
                  </button>
                </div>
              </div>

              {filteredProducts.length > 0 ? (
                <div className="overflow-x-auto border border-slate-100 rounded-xl max-h-[400px]">
                  <table className="min-w-full divide-y divide-slate-150 text-left text-xs bg-white">
                    <thead className="bg-slate-50 font-bold font-space text-[10px] text-slate-400 uppercase sticky top-0">
                      <tr>
                        <th className="px-4 py-3">ID</th>
                        <th className="px-4 py-3">Código Barras</th>
                        <th className="px-4 py-3">Marca</th>
                        <th className="px-4 py-3">Descripción / Detalle</th>
                        <th className="px-4 py-3">Unidad</th>
                        <th className="px-4 py-3 text-right">Precio Base</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-light text-slate-800">
                      {filteredProducts.map((p) => (
                        <tr key={p.id || p.code} className="hover:bg-slate-50/50 transition-all">
                          <td className="px-4 py-3 text-[10px] font-mono text-slate-400">{p.id || 'N/A'}</td>
                          <td className="px-4 py-3 font-mono font-bold text-slate-800">{p.code}</td>
                          <td className="px-4 py-3 font-semibold text-blue-700 uppercase text-[10px]">{p.brand}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {p.photo && (
                                <div className="w-6 h-6 border rounded overflow-hidden flex-shrink-0">
                                  <img src={p.photo} alt="P" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                                </div>
                              )}
                              <span className="font-semibold">{p.description}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-500">{p.unit}</td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-slate-700">
                            ${p.price.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed text-slate-400">
                  <p className="text-xs">No hay productos cargados en su planilla simulación que coincidan.</p>
                </div>
              )}
            </div>
          )}

          {/* 3. SECCIÓN REPOSITORIO APPS SCRIPT CÓDIGO */}
          {activeSubTab === 'script' && (
            <div className="space-y-4 text-xs text-slate-650 leading-relaxed">
              <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h4 className="text-sm font-bold text-white font-space flex items-center gap-2">
                    <Shield className="w-4 h-4 text-sky-400" />
                    Módulo de Integración Nube Google-Sheets
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1 max-w-2xl font-light">
                    Use este script para conectar su Applet en directo con Google Sheets y Google Drive para adjuntar fotos de productos nuevos y registrar inspecciones en base centralizada. Sin servidores dedicados ni bases pagas.
                  </p>
                </div>
                <button
                  id="copy_gas_code_btn"
                  onClick={handleCopyCode}
                  className="px-3.5 py-2 bg-[#003870] hover:bg-[#002f5e] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-md cursor-pointer self-stretch md:self-auto justify-center"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" /> ¡Código Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 animate-pulse text-sky-300" /> Copiar Código Apps Script
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50">
                  <span className="font-bold text-slate-900 flex items-center gap-1 mb-1.5 font-space text-xs">
                    <span className="w-4 h-4 bg-slate-200 flex items-center justify-center rounded-full text-[10px]">1</span> 
                    Preparar Planilla
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Cree una Hoja de Cálculo en Google Sheets. Nombre de pestaña: <strong className="font-mono text-slate-900 bg-slate-200 px-1 rounded">Productos</strong>. Cree las columnas iniciales en la Fila 1 exactas con mayúsculas:<br/>
                    <code className="bg-slate-200 text-slate-800 px-1 py-0.5 rounded text-[10px] block mt-1 leading-normal">
                      IDArticulos | Codigo | Marca | Descipcion | Unid. | Precio | Foto
                    </code>
                  </p>
                </div>

                <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50">
                  <span className="font-bold text-slate-900 flex items-center gap-1 mb-1.5 font-space text-xs">
                    <span className="w-4 h-4 bg-slate-200 flex items-center justify-center rounded-full text-[10px]">2</span>
                    Pegar e Implementar
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Haga clic en <strong className="text-slate-900">Extensiones → Apps Script</strong> en su Google Sheets. Reemplace todo el contenido por el código copiado. Clic en "Nueva implementación" → Tipo Aplicación Web. Ajustar acceso para "Cualquiera" y guarde.
                  </p>
                </div>

                <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50">
                  <span className="font-bold text-slate-900 flex items-center gap-1 mb-1.5 font-space text-xs">
                    <span className="w-4 h-4 bg-slate-200 flex items-center justify-center rounded-full text-[10px]">3</span>
                    Vincular en Configuración
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Copie la URL generada de la aplicación web de Google, vaya a la pestaña de <strong className="text-slate-900">Configuración</strong> en este sistema, apague el modo de "Simulación local" y pegue su URL. Todo listo y conectado en directo.
                  </p>
                </div>
              </div>

              <div className="relative">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Previsualización del Script:</span>
                <pre className="p-4 bg-slate-950 text-slate-200 rounded-xl font-mono text-[9px] overflow-x-auto max-h-[190px] border border-slate-800">
                  {GOOGLE_APPS_SCRIPT_CODE}
                </pre>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
