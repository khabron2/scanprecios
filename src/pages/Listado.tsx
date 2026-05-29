/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Search, Trash2, FileDown, Edit, ArrowLeftRight, CheckCircle, PlusCircle, AlertTriangle, Play, HelpCircle, User, Store, Calendar, Image as ImageIcon } from 'lucide-react';
import { ScannedProduct, ControlSession } from '../types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface ListadoProps {
  session: ControlSession;
  onUpdateSession: (updatedSession: ControlSession) => void;
  onFinalizeSession: () => void;
  onNavigateToTab: (tab: string) => void;
}

export default function Listado({ session, onUpdateSession, onFinalizeSession, onNavigateToTab }: ListadoProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingItem, setEditingItem] = useState<ScannedProduct | null>(null);

  // Estados locales para edición modal
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editQuantity, setEditQuantity] = useState<number>(1);
  const [editObservations, setEditObservations] = useState<string>('');

  const scannedList = session.scannedProducts;

  // Filtrado de productos por búsqueda
  const filteredProducts = scannedList.filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      p.description.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.observations.toLowerCase().includes(q)
    );
  });

  // Métricas
  const totalScanned = scannedList.reduce((sum, p) => sum + p.quantity, 0);
  const uniqueScanned = scannedList.length;
  const newProductsCount = scannedList.filter(p => p.state === 'new').length;
  const updatedCount = scannedList.filter(p => p.state === 'updated').length;
  const totalAmount = scannedList.reduce((sum, p) => sum + (p.currentPrice * p.quantity), 0);

  // Modificadores de cantidad rápidos en listado
  const handleModifyQuantity = (id: string, delta: number) => {
    const updated = scannedList.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    });
    onUpdateSession({ ...session, scannedProducts: updated });
  };

  // Eliminar producto individual
  const handleDeleteItem = (id: string, name: string) => {
    if (window.confirm(`¿Está seguro de eliminar "${name}" del listado de control?`)) {
      const updated = scannedList.filter(item => item.id !== id);
      onUpdateSession({ ...session, scannedProducts: updated });
    }
  };

  // Vaciar lista completa
  const handleClearAll = () => {
    if (window.confirm("⚠️ ¿ADVERTENCIA CRÍTICA: Desea vaciar por COMPLETO los productos cargados en este control? Esta operación no se puede deshacer.")) {
      onUpdateSession({ ...session, scannedProducts: [] });
    }
  };

  // Iniciar edición modal
  const handleOpenEditModal = (item: ScannedProduct) => {
    setEditingItem(item);
    setEditPrice(item.currentPrice);
    setEditQuantity(item.quantity);
    setEditObservations(item.observations);
  };

  // Guardar edición modal
  const handleSaveEdit = () => {
    if (!editingItem) return;

    const updated = scannedList.map(item => {
      if (item.id === editingItem.id) {
        // Redeterminar estado si el precio varía
        let newState = item.state;
        if (item.state !== 'new') {
          newState = Number(editPrice) !== Number(item.originalPrice) ? 'updated' : 'found';
        }

        return {
          ...item,
          currentPrice: Number(editPrice),
          quantity: Number(editQuantity),
          state: newState,
          observations: editObservations
        };
      }
      return item;
    });

    onUpdateSession({ ...session, scannedProducts: updated });
    setEditingItem(null);
  };

  // GENERAR INFORME PDF PROFESIONAL CATAMARCA LEALTAD COMERCIAL
  const handleGeneratePdf = () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const c = session.commerce;

      // 1. Diseño de Encabezado Decorado e Institucional
      doc.setFillColor(15, 23, 42); // slate-900 color corporativo
      doc.rect(0, 0, 210, 36, 'F');

      // Línea dorada decorativa de Catamarca
      doc.setFillColor(204, 161, 92); // dorada #cca15c
      doc.rect(0, 36, 210, 2, 'F');

      // Títulos del Encabezado
      doc.setTextColor(255, 255, 255);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(14);
      doc.text("GOBIERNO DE LA PROVINCIA DE CATAMARCA", 14, 12);
      
      doc.setFontSize(11);
      doc.setTextColor(204, 161, 92);
      doc.text("DIRECCIÓN DE FISCALIZACIÓN Y REPRESIÓN DEL FRAUDE COMERCIAL", 14, 18);
      
      doc.setFontSize(13);
      doc.setTextColor(255, 255, 255);
      doc.text("ACTA INFORME - DEPARTAMENTO LEALTAD COMERCIAL", 14, 26);

      // Metadatos de la Auditoría (Derecha del Banner)
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(226, 232, 240);
      doc.text(`ID CONTROL: ${session.id}`, 155, 12);
      doc.text(`FECHA: ${c.date}`, 155, 18);
      doc.text(`HORA: ${c.time}`, 155, 24);

      // 2. Bloque de Datos del Comercio
      doc.setFillColor(248, 250, 252); // Gris muy claro
      doc.roundedRect(12, 45, 186, 38, 2, 2, 'F');
      
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text("INFORMACIÓN DE CONTROL DE SUCURSAL", 16, 51);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8.5);
      doc.text(`Comercio fiscalizado: ${c.name} (${c.supermarket})`, 16, 58);
      doc.text(`Dirección declarada: ${c.address}, ${c.locality} - Provincia de Catamarca`, 16, 64);
      doc.text(`Titular / Explotador: ${c.owner || 'S/D'}`, 16, 70);
      doc.text(`CUIT: ${c.cuit || 'S/D'}          Teléfono: ${c.phone || 'S/D'}`, 16, 76);

      // Datos del inspector en columna derecha
      doc.text(`Inspector asignado: ${c.inspector}`, 120, 58);
      doc.text(`Establecimiento verificado bajo ley provincial`, 120, 64);
      doc.text(`Estado del control: ACTA SELLA EN CURSO`, 120, 70);

      // 3. Tabla de Productos del Control (Usa autoTable para máxima robustez)
      const tableRows = filteredProducts.map((p, idx) => [
        (idx + 1).toString(),
        p.code,
        p.brand,
        p.description,
        p.unit,
        `$${p.originalPrice.toFixed(2)}`,
        `$${p.currentPrice.toFixed(2)}`,
        p.quantity.toString(),
        p.state === 'new' ? 'NUEVO' : p.state === 'updated' ? 'PRECIO MODIF.' : 'CONFORME',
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
          1: { cellWidth: 20, fontStyle: 'bold' },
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
          // Footer de página
          doc.setFontSize(7.5);
          doc.setTextColor(100);
          doc.text("Lealtad Comercial Catamarca - Ministerio de Industria, Comercio y Empleo Catamarca", 14, 285);
          doc.text(`Página ${doc.getNumberOfPages()}`, 180, 285);
        }
      });

      // 4. Secciones Finales del PDF
      const currentY = (doc as any).lastAutoTable.finalY + 10;

      if (currentY < 230) {
        // Todo entra en la misma página
        drawBottomReport(doc, currentY, session, totalScanned, newProductsCount, updatedCount, totalAmount);
      } else {
        // Nueva página para las firmas
        doc.addPage();
        drawBottomReport(doc, 20, session, totalScanned, newProductsCount, updatedCount, totalAmount);
      }

      // Guardar PDF
      const pdfName = `Control_LealtadComercial_${session.id}_${c.name.replace(/\s+/g, '_')}.pdf`;
      doc.save(pdfName);

    } catch (e: any) {
      alert("Error al intentar generar PDF: " + e.message);
    }
  };

  const drawBottomReport = (
    doc: jsPDF,
    y: number,
    session: ControlSession,
    total: number,
    newP: number,
    updP: number,
    amt: number
  ) => {
    // Caja de Resumen Estadístico
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(12, y, 186, 22, 1, 1, 'F');

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text("RESUMEN GENERAL DEL CONTROL:", 16, y + 6);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`Cantidad de Items Evaluados: ${session.scannedProducts.length} referenciales`, 16, y + 12);
    doc.text(`Volumen Total Unidades: ${total} u.      Productos Nuevos de Góndola: ${newP}      Precios Desviados: ${updP}`, 16, y + 17);

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.text(`MONTO FISCALIZADO TOTAL: $${amt.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`, 118, y + 12);

    // Caja de Firmas y Consentimiento
    const signY = y + 28;
    doc.setFontSize(8);
    doc.setFont("Helvetica", "normal");
    doc.text("Observaciones del Inspector Actuante:", 12, signY + 4);
    
    doc.setFillColor(255, 255, 255);
    doc.rect(12, signY + 7, 186, 12);
    if (session.commerce.observations) {
      doc.setFontSize(7.5);
      doc.text(session.commerce.observations, 14, signY + 11, { maxWidth: 180 });
    }

    // Líneas de firmas
    const lineY = signY + 38;
    doc.line(22, lineY, 82, lineY);
    doc.line(125, lineY, 185, lineY);

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text("FIRMA Y ACLARACIÓN INSPECTOR", 30, lineY + 4);
    doc.text("FIRMA Y SELLO RESPONSABLE COMERCIO", 130, lineY + 4);

    doc.setFont("Helvetica", "italic");
    doc.setFontSize(6.5);
    doc.setTextColor(120);
    doc.text("El presente control certifica el relevamiento presencial, con valor probatorio fiscal según normativas de defensa al consumidor vigentes.", 12, lineY + 14);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 space-y-4">
      
      {/* Resumen Superior Bento Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm text-center">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Monto Total</p>
          <p className="text-base font-bold text-slate-900 font-mono mt-0.5">
            ${totalAmount.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm text-center">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Unidades</p>
          <p className="text-base font-bold text-slate-900 font-mono mt-0.5">{totalScanned}</p>
        </div>
        <div className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm text-center">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Productos Únicos</p>
          <p className="text-base font-bold text-slate-900 font-mono mt-0.5">{uniqueScanned}</p>
        </div>
        <div className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm text-center bg-amber-50/50 border-amber-100">
          <p className="text-[10px] text-amber-600 font-bold uppercase tracking-wider">Nuevos</p>
          <p className="text-base font-bold text-amber-700 font-mono mt-0.5">{newProductsCount}</p>
        </div>
        <div className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm text-center bg-rose-50/50 border-rose-100 col-span-2 md:col-span-1">
          <p className="text-[10px] text-rose-600 font-bold uppercase tracking-wider font-space">Precios Desviados</p>
          <p className="text-base font-bold text-rose-700 font-mono mt-0.5">{updatedCount}</p>
        </div>
      </div>

      {/* Controles del Listado */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 space-y-3">
        <div className="flex flex-col md:flex-row justify-between items-center gap-3">
          
          {/* Campo Filtro de Texto */}
          <div className="relative w-full md:max-w-md">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
              <Search className="w-4 h-4" />
            </span>
            <input
              id="list_search_input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por descripción, marca, código..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white rounded-xl text-xs focus:outline-none focus:border-slate-800 transition-all"
            />
          </div>

          {/* Botones Acciones Especiales */}
          <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
            {scannedList.length > 0 && (
              <>
                <button
                  id="export_pdf_report_btn"
                  onClick={handleGeneratePdf}
                  className="px-3.5 py-2 bg-[#003870] hover:bg-[#002f5e] text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm flex-shrink-0 cursor-pointer"
                >
                  <FileDown className="w-4 h-4 text-sky-300" />
                  Generar Informe PDF Oficial
                </button>
                <button
                  id="kill_list_btn"
                  onClick={handleClearAll}
                  className="px-3.5 py-2 bg-white hover:bg-red-50 text-red-650 border border-slate-200 hover:border-red-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all flex-shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Vaciar Listado
                </button>
              </>
            )}
            
            <button
              id="finalize_control_session_btn"
              onClick={onFinalizeSession}
              disabled={scannedList.length === 0}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 text-white hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm flex-shrink-0 cursor-pointer"
            >
              Completar e Imprimir Acta
            </button>
          </div>
        </div>

        {/* LISTADO DE PRODUCTOS */}
        {filteredProducts.length > 0 ? (
          <div className="overflow-x-auto border border-slate-100 rounded-xl">
            <table className="min-w-full divide-y divide-slate-100 text-left text-xs bg-white">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold font-space">
                <tr>
                  <th scope="col" className="px-4 py-3 text-[10px]">Producto</th>
                  <th scope="col" className="px-4 py-3 text-[10px]">Código / Medida</th>
                  <th scope="col" className="px-4 py-3 text-[10px] text-right">Precio Base</th>
                  <th scope="col" className="px-4 py-3 text-[10px] text-right">Góndola</th>
                  <th scope="col" className="px-4 py-3 text-[10px] text-center">Cantidad</th>
                  <th scope="col" className="px-4 py-3 text-[10px] text-center">Estado</th>
                  <th scope="col" className="px-4 py-3 text-[10px]">Hora / Obs</th>
                  <th scope="col" className="px-4 py-3 text-[10px] text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-light">
                {filteredProducts.map((p) => {
                  const tieneDesviamiento = p.state === 'updated' && p.currentPrice !== p.originalPrice;
                  
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-all">
                      
                      {/* Imagen + Marca/Desc */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-slate-50 rounded border border-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                            {p.photo ? (
                              <img src={p.photo} alt={p.description} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                            ) : (
                              <ImageIcon className="w-4 h-4 text-slate-300" />
                            )}
                          </div>
                          <div>
                            <span className="text-[9px] font-bold text-blue-700 uppercase block">{p.brand}</span>
                            <span className="font-semibold text-slate-800 leading-tight block max-w-[200px] truncate">{p.description}</span>
                          </div>
                        </div>
                      </td>

                      {/* Código / Unidad */}
                      <td className="px-4 py-3">
                        <span className="font-mono text-[10px] block font-semibold text-slate-650">{p.code}</span>
                        <span className="text-[10px] text-slate-400 block">{p.unit}</span>
                      </td>

                      {/* Precio Base */}
                      <td className="px-4 py-3 text-right font-mono text-slate-400">
                        ${p.originalPrice.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                      </td>

                      {/* Precio góndola (rojo si está desviado) */}
                      <td className={`px-4 py-3 text-right font-mono font-bold ${
                        tieneDesviamiento ? 'text-red-700 bg-red-50/40 rounded' : 'text-slate-800'
                      }`}>
                        ${p.currentPrice.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                      </td>

                      {/* Selector de cantidad interactivo */}
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                          <button
                            id={`qty_row_minus_${p.id}`}
                            onClick={() => handleModifyQuantity(p.id, -1)}
                            className="px-1.5 py-0.5 hover:bg-white rounded hover:shadow-sm text-slate-600 transition-all font-bold"
                          >
                            -
                          </button>
                          <span className="px-2.5 font-mono font-semibold text-xs min-w-[20px]">{p.quantity}</span>
                          <button
                            id={`qty_row_plus_${p.id}`}
                            onClick={() => handleModifyQuantity(p.id, 1)}
                            className="px-1.5 py-0.5 hover:bg-white rounded hover:shadow-sm text-slate-600 transition-all font-bold"
                          >
                            +
                          </button>
                        </div>
                      </td>

                      {/* Estado */}
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                          p.state === 'new' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                          p.state === 'updated' ? 'bg-red-100 text-red-800 border border-red-200' :
                          'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}>
                          {p.state === 'new' ? 'Nuevo' : 
                           p.state === 'updated' ? 'Desviado' : 'Correcto'}
                        </span>
                      </td>

                      {/* Hora / Observaciones */}
                      <td className="px-4 py-3">
                        <span className="font-mono text-slate-400 text-[10px] block">{p.scannedAt}</span>
                        <span className="text-slate-500 font-medium text-[10px] block max-w-[140px] truncate" title={p.observations}>
                          {p.observations || <span className="text-slate-350 italic">Conforme</span>}
                        </span>
                      </td>

                      {/* Acciones */}
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            id={`edit_item_row_${p.id}`}
                            onClick={() => handleOpenEditModal(p)}
                            className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-all"
                            title="Editar detalle"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            id={`delete_item_row_${p.id}`}
                            onClick={() => handleDeleteItem(p.id, p.description)}
                            className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-all"
                            title="Quitar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center bg-slate-50 border border-dashed rounded-2xl flex flex-col justify-center items-center">
            <p className="font-semibold text-slate-700 text-xs">No hay productos que coincidan con la búsqueda.</p>
            <p className="text-xs text-slate-400 mt-1">Pruebe escribiendo otra marca o haga clic abajo para ir a escanear.</p>
            <button
              id="navigate_to_scanner_fallback"
              onClick={() => onNavigateToTab('escaner')}
              className="mt-3 px-3 py-1.5 bg-[#003870] hover:bg-[#002f5e] text-white text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4 text-sky-300" /> Volver al Escáner
            </button>
          </div>
        )}
      </div>

      {/* MODAL DE EDICIÓN RAPIDA */}
      {editingItem && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-100 shadow-xl overflow-hidden">
            <div className="bg-slate-900 px-4 py-3 text-white flex justify-between items-center">
              <span className="text-xs font-bold text-[#cca15c] uppercase font-space">Editar Datos de Auditoría</span>
              <button
                id="close_edit_modal_x"
                onClick={() => setEditingItem(null)}
                className="text-white hover:text-slate-300 font-bold"
              >
                ✕
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              <div className="text-xs text-slate-500 bg-slate-50 p-2.5 border border-slate-200 rounded-lg">
                <span className="font-bold text-slate-800 block">{editingItem.description}</span>
                <span className="font-mono">Código: {editingItem.code} | Marca: {editingItem.brand}</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Precio Auditado en Góndola ($)</label>
                <input
                  id="modal_edit_price"
                  type="number"
                  step="0.01"
                  value={editPrice}
                  onChange={(e) => setEditPrice(Number(e.target.value))}
                  className="w-full text-sm font-bold font-mono px-3 py-2 border border-slate-250 rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Cantidad Controlada</label>
                <input
                  id="modal_edit_qty"
                  type="number"
                  min="1"
                  value={editQuantity}
                  onChange={(e) => setEditQuantity(Number(e.target.value))}
                  className="w-full text-sm font-bold font-mono px-3 py-2 border border-slate-250 rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Observación / Desviaciones</label>
                <input
                  id="modal_edit_obs"
                  type="text"
                  value={editObservations}
                  onChange={(e) => setEditObservations(e.target.value)}
                  placeholder="Sin cartel, descuento especial..."
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  id="modal_cancel_btn"
                  onClick={() => setEditingItem(null)}
                  className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-705 text-xs font-bold rounded-xl transition-all"
                >
                  Cancelar
                </button>
                <button
                  id="modal_save_btn"
                  onClick={handleSaveEdit}
                  className="flex-1 py-2 bg-[#003870] text-sky-200 text-xs font-bold rounded-xl hover:bg-[#002f5e] transition-all shadow cursor-pointer"
                >
                  Guardar Cambios
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
