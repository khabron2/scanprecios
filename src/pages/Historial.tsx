/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { getHistory } from '../services/sheetsService';
import { ControlHistoryItem } from '../types';
import { Search, Calendar, MapPin, ClipboardCheck, ArrowLeftRight, FileDown, PlusCircle, AlertCircle, ShoppingBag, Eye, CornerDownRight, BarChart } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function Historial() {
  const [historyList, setHistoryList] = useState<ControlHistoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    setHistoryList(getHistory());
  }, []);

  const filtered = historyList.filter(item => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      item.commerce.name.toLowerCase().includes(q) ||
      item.commerce.locality.toLowerCase().includes(q) ||
      item.commerce.inspector.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q)
    );
  });

  // Totales
  const numControls = historyList.length;
  const totalMoney = historyList.reduce((sum, h) => sum + h.totalAmount, 0);
  const totalAudits = historyList.reduce((sum, h) => sum + h.totalProducts, 0);

  // RE-GENERAR PDF DESDE HISTORIAL COPIADO DE PANELADMIN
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
      doc.text("DUPLICADO HISTORIAL - EXPEDIENTE LEALTAD COMERCIAL", 14, 26);

      // Metadatos
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.text(`ID CONTROL: ${item.id}`, 155, 12);
      doc.text(`FECHA ORIGINAL: ${c.date}`, 155, 18);
      doc.text(`HORA REGISTRO: ${c.time}`, 155, 24);

      // Bloque de Comercio
      doc.setFillColor(248, 250, 252); 
      doc.roundedRect(12, 45, 186, 38, 2, 2, 'F');
      
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text("DETALLES DEL COMERCIO AUDITADO", 16, 51);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8.5);
      doc.text(`Comercio fiscalizado: ${c.name} (${c.supermarket})`, 16, 58);
      doc.text(`Dirección declarada: ${c.address}, ${c.locality} - Provincia de Catamarca`, 16, 64);
      doc.text(`CUIT: ${c.cuit || 'S/D'}          Teléfono: ${c.phone || 'S/D'}`, 16, 70);
      doc.text(`Titular / Gerente: ${c.owner || 'S/D'}`, 16, 76);

      doc.text(`Inspector asignado: ${c.inspector}`, 120, 58);
      doc.text(`Método: Relevamiento con Escáner Móvil`, 120, 64);
      doc.text(`Estado Fiscal: Acta Certificada Electrónicamente`, 120, 70);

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
      doc.text("CÓMPUTOS DEL HISTORIAL DE ACTA:", 16, metricsBoxY + 6);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.text(`Nuevos registrados: ${item.newProducts} productos      Precios alterados: ${item.updatedProducts}`, 16, metricsBoxY + 12);
      doc.text(`Acumulado general auditoría: ${item.totalProducts} unidades controladas`, 16, metricsBoxY + 17);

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

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      
      {/* Banner Principal */}
      <div className="bg-[#003870] rounded-2xl p-6 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden shadow">
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
        <div>
          <span className="text-[10px] text-sky-300 font-bold uppercase tracking-widest font-space block">EXPEDIENTES ARCHIVADOS</span>
          <h1 className="text-xl font-bold font-space text-slate-100 mt-0.5">Historial de Fiscalizaciones</h1>
          <p className="text-xs text-sky-100 mt-1 font-light leading-relaxed max-w-xl">
            Visor histórico de actas de control comercial generadas desde este dispositivo. Permite revisar inventarios auditados, observaciones y re-imprimir reportes PDF en cuadruplicado.
          </p>
        </div>
        
        {/* Pequeña caja de estadísticas acumulativas */}
        <div className="bg-white/10 border border-white/20 p-3 rounded-xl flex items-center gap-3 self-stretch md:self-auto min-w-[180px]">
          <BarChart className="w-5 h-5 text-sky-300" />
          <div>
            <span className="text-[9px] text-sky-200 block font-bold uppercase">TOTAL AUDITADO</span>
            <span className="text-sm font-extrabold font-mono text-white">${totalMoney.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
            <span className="text-[9px] text-sky-250 block">{numControls} controles completados</span>
          </div>
        </div>
      </div>

      {/* Caja de Herramientas de búsqueda */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 space-y-4">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            id="history_view_search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre de supermercado, dirección, localidad, inspector, ID..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white rounded-xl text-xs focus:outline-none focus:border-slate-800 transition-all"
          />
        </div>

        {/* LISTA COLLAPSIBLE DE CONTROLES */}
        {filtered.length > 0 ? (
          <div className="space-y-3">
            {filtered.map(item => {
              const isExpanded = expandedId === item.id;
              
              return (
                <div key={item.id} className="border border-slate-150 rounded-xl overflow-hidden bg-white hover:border-slate-300 transition-all">
                  
                  {/* Fila Principal Resumen (Clickable) */}
                  <div 
                    onClick={() => toggleExpand(item.id)}
                    className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 cursor-pointer select-none bg-slate-50/50 hover:bg-slate-50 transition-all"
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 bg-blue-50 text-blue-700 border border-blue-100 rounded-xl mt-1 sm:mt-0 flex-shrink-0">
                        <ClipboardCheck className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold font-mono text-sky-400 bg-slate-900 text-slate-100 px-1.5 py-0.5 rounded leading-none">{item.id}</span>
                          <span className="text-xs text-slate-400 font-mono">{item.completedAt.split('T')[0]}</span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-850 mt-1">{item.commerce.name}</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" /> {item.commerce.address}, {item.commerce.locality}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center sm:self-center gap-3 self-end sm:self-auto">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 font-bold block uppercase font-space">Total Auditado</span>
                        <span className="text-sm font-bold font-mono text-slate-800">${item.totalAmount.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex flex-col gap-1 items-end">
                        <button
                          id={`pdf_download_from_historial_${item.id}`}
                          onClick={(e) => {
                            e.stopPropagation(); // Evitar expand collapse
                            handleRegeneratePdfFromHistory(item);
                          }}
                          className="p-1 px-2.5 bg-[#003870] text-white rounded-lg text-[9px] font-bold flex items-center gap-1 hover:bg-[#002f5e] transition-all cursor-pointer"
                        >
                          <FileDown className="w-3 h-3 text-sky-305" /> PDF
                        </button>
                        <button
                          id={`expand_collapse_button_${item.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpand(item.id);
                          }}
                          className="text-[10px] font-bold text-blue-700 hover:underline cursor-pointer"
                        >
                          {isExpanded ? 'Ocultar' : 'Ver detalle'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Panel Oculto Desplegado */}
                  {isExpanded && (
                    <div className="p-4 border-t border-slate-150 bg-white space-y-4 transition-all">
                      
                      {/* Metadatos adicionales */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-lg border text-[11px] text-slate-600">
                        <div>
                          <strong className="block text-slate-400">Inspector a Cargo:</strong>
                          <span className="font-semibold text-slate-800">{item.commerce.inspector}</span>
                        </div>
                        <div>
                          <strong className="block text-slate-400">Titular Fiscal:</strong>
                          <span className="font-semibold text-slate-800">{item.commerce.owner || 'No detallado'} ({item.commerce.cuit || 'CUIT S/D'})</span>
                        </div>
                        <div>
                          <strong className="block text-slate-400">Observaciones Generales:</strong>
                          <span className="font-semibold text-slate-800 italic">{item.commerce.observations || 'Sin observaciones al inicio'}</span>
                        </div>
                      </div>

                      {/* Lista de productos registrados en esta acta */}
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Productos Evaluados ({item.scannedProducts.length})</span>
                        
                        <div className="border rounded-lg overflow-hidden bg-slate-50/50">
                          <table className="min-w-full divide-y divide-slate-100 text-left text-[11px]">
                            <thead className="bg-slate-100 font-bold font-space text-[9pt] text-slate-500">
                              <tr>
                                <th className="px-3 py-2">Código</th>
                                <th className="px-3 py-2">Descripción</th>
                                <th className="px-3 py-2 text-right">Precio Inicial</th>
                                <th className="px-3 py-2 text-right">Precio Góndola</th>
                                <th className="px-3 py-2 text-center">Unids</th>
                                <th className="px-3 py-2 text-center">Estado</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-750">
                              {item.scannedProducts.map(prod => (
                                <tr key={prod.id} className="hover:bg-slate-100/45">
                                  <td className="px-3 py-1.5 font-mono font-medium text-slate-700">{prod.code}</td>
                                  <td className="px-3 py-1.5 font-medium">{prod.description} <span className="text-[9px] text-blue-705 uppercase font-bold">({prod.brand})</span></td>
                                  <td className="px-3 py-1.5 text-right font-mono text-slate-400">${prod.originalPrice.toFixed(2)}</td>
                                  <td className={`px-3 py-1.5 text-right font-mono font-bold ${
                                    prod.state === 'updated' ? 'text-red-700' : 'text-slate-800'
                                  }`}>${prod.currentPrice.toFixed(2)}</td>
                                  <td className="px-3 py-1.5 text-center font-mono font-medium">{prod.quantity}</td>
                                  <td className="px-3 py-1.5 text-center">
                                    <span className={`px-1 rounded text-[8px] font-bold uppercase ${
                                      prod.state === 'new' ? 'bg-amber-100 text-amber-800' :
                                      prod.state === 'updated' ? 'bg-red-150 text-red-850' :
                                      'bg-emerald-100 text-emerald-800'
                                    }`}>
                                      {prod.state === 'new' ? 'Nuevo' : prod.state === 'updated' ? 'Desviado' : 'Ref'}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                    </div>
                  )}

                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 text-center text-slate-400">
            <ClipboardCheck className="w-8 h-8 text-slate-350 mx-auto mb-2" />
            <p className="text-xs font-semibold">No se encontraron actas archivadas.</p>
            <p className="text-[10px] text-slate-400 mt-1 max-w-sm mx-auto">
              Realice su primer control de precios en góndola comercial, complete el acta para generar el reporte visualizador e imprimir.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
