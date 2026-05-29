/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * CÓDIGO GOOGLE APPS SCRIPT - DEPARTAMENTO LEALTAD COMERCIAL CATAMARCA
 * 
 * Instrucciones de instalación:
 * 1. Crea una nueva Hoja de Cálculo en Google Sheets.
 * 2. Nombra tu primera pestaña como "Productos" y agrega estas columnas en la fila 1:
 *    IDArticulos | Codigo | Marca | Descipcion | Unid. | Precio | Foto
 * 3. Crea una segunda pestaña llamada "Inspecciones" para guardar el log de controles:
 *    IdControl | Fecha | Inspector | Comercio | Direccion | TotalEscaneados | Nuevos | Actualizados | PDF_URL
 * 4. Abre Extensiones -> Apps Script en Google Sheets.
 * 5. Reemplaza el código existente por este de abajo.
 * 6. Configura una carpeta en Google Drive llamada "Lealtad Comercial Fotos" (para las imágenes tomadas).
 * 7. Reemplaza FOLDER_ID abajo con el ID de esa carpeta si deseas (o déjalo vacío para usar la raíz).
 * 8. Haz clic en "Nueva Implementación" -> Tipo: "Aplicación Web" -> Ejecutar como: "Tú" -> Quién tiene acceso: "Cualquiera".
 * 9. Copia la URL de aplicación web generada y pégala en la sección de "Configuración" de esta App.
 */

const FOLDER_ID = ""; // Opcional: ID de carpeta de Google Drive para guardar fotos de productos nuevos.

// Configuración CORS
function response(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Productos");
    if (!sheet) {
      return response({ success: false, error: "No se encontró la hoja llamada 'Productos'" });
    }
    
    const action = e.parameter.action;
    
    if (action === "getProducts") {
      const data = sheet.getDataRange().getValues();
      const headers = data[0];
      const products = [];
      
      for (let i = 1; i < data.length; i++) {
        const row = data[i];
        const product = {};
        headers.forEach((h, index) => {
          let fieldName = h.toString().trim();
          // Mapear campos consistentes
          if (fieldName === "IDArticulos") fieldName = "id";
          else if (fieldName === "Codigo") fieldName = "code";
          else if (fieldName === "Marca") fieldName = "brand";
          else if (fieldName === "Descipcion") fieldName = "description";
          else if (fieldName === "Unid.") fieldName = "unit";
          else if (fieldName === "Precio") fieldName = "price";
          else if (fieldName === "Foto") fieldName = "photo";
          
          product[fieldName] = row[index];
        });
        products.push(product);
      }
      return response({ success: true, products: products });
    }
    
    if (action === "searchProduct") {
      const code = e.parameter.code;
      if (!code) return response({ success: false, error: "Falta el parámetro 'code'" });
      
      const data = sheet.getDataRange().getValues();
      const headers = data[0];
      let foundIndex = -1;
      
      // Encontrar columna Codigo
      const codeColIndex = headers.indexOf("Codigo");
      if (codeColIndex === -1) return response({ success: false, error: "No se encontró la columna 'Codigo'" });
      
      for (let i = 1; i < data.length; i++) {
        if (data[i][codeColIndex].toString().trim() === code.toString().trim()) {
          foundIndex = i;
          break;
        }
      }
      
      if (foundIndex === -1) {
        return response({ success: false, found: false });
      }
      
      const row = data[foundIndex];
      const product = {};
      headers.forEach((h, index) => {
        let fieldName = h.toString().trim();
        if (fieldName === "IDArticulos") fieldName = "id";
        else if (fieldName === "Codigo") fieldName = "code";
        else if (fieldName === "Marca") fieldName = "brand";
        else if (fieldName === "Descipcion") fieldName = "description";
        else if (fieldName === "Unid.") fieldName = "unit";
        else if (fieldName === "Precio") fieldName = "price";
        else if (fieldName === "Foto") fieldName = "photo";
        
        product[fieldName] = row[index];
      });
      
      return response({ success: true, found: true, product: product });
    }
    
    return response({ success: false, error: "Acción inválida en doGet" });
  } catch (error) {
    return response({ success: false, error: error.toString() });
  }
}

function doPost(e) {
  try {
    const postData = JSON.parse(e.postData.contents);
    const action = postData.action;
    
    if (action === "createProduct") {
      const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Productos");
      if (!sheet) return response({ success: false, error: "No se encuentra la pestaña 'Productos'" });
      
      const p = postData.product;
      const headers = sheet.getDataRange().getValues()[0];
      const newRow = new Array(headers.length).fill("");
      
      // Auto-generación de ID si es necesario
      const lastRow = sheet.getLastRow();
      const nextId = "ART" + (lastRow + 1000);
      
      headers.forEach((h, index) => {
        const col = h.toString().trim();
        if (col === "IDArticulos") newRow[index] = p.id || nextId;
        else if (col === "Codigo") newRow[index] = p.code || "";
        else if (col === "Marca") newRow[index] = p.brand || "";
        else if (col === "Descipcion") newRow[index] = p.description || "";
        else if (col === "Unid.") newRow[index] = p.unit || "";
        else if (col === "Precio") newRow[index] = Number(p.price) || 0;
        else if (col === "Foto") newRow[index] = p.photo || "";
      });
      
      sheet.appendRow(newRow);
      return response({ success: true, message: "Producto creado correctamente", id: p.id || nextId });
    }
    
    if (action === "updatePrice") {
      const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Productos");
      if (!sheet) return response({ success: false, error: "No se encuentra la pestaña 'Productos'" });
      
      const code = postData.code;
      const newPrice = Number(postData.price);
      
      const data = sheet.getDataRange().getValues();
      const headers = data[0];
      const codeIndex = headers.indexOf("Codigo");
      const priceIndex = headers.indexOf("Precio");
      
      if (codeIndex === -1 || priceIndex === -1) {
        return response({ success: false, error: "Las columnas 'Codigo' o 'Precio' no fueron encontradas" });
      }
      
      let foundRowIndex = -1;
      for (let i = 1; i < data.length; i++) {
        if (data[i][codeIndex].toString().trim() === code.toString().trim()) {
          foundRowIndex = i + 1; // 1-based index + headers
          break;
        }
      }
      
      if (foundRowIndex === -1) {
        return response({ success: false, error: "Producto no encontrado en la base de datos" });
      }
      
      sheet.getRange(foundRowIndex, priceIndex + 1).setValue(newPrice);
      return response({ success: true, message: "Precio actualizado con éxito" });
    }
    
    if (action === "uploadImage") {
      const base64Data = postData.base64; // base64 string
      const fileName = postData.fileName || "producto_" + new Date().getTime() + ".jpg";
      
      if (!base64Data) return response({ success: false, error: "Falta base64 string" });
      
      const decodedImg = Utilities.base64Decode(base64Data.split(",")[1] || base64Data);
      const blob = Utilities.newBlob(decodedImg, "image/jpeg", fileName);
      
      let folder;
      if (FOLDER_ID && FOLDER_ID !== "") {
        folder = DriveApp.getFolderById(FOLDER_ID);
      } else {
        // Buscar o crear la carpeta Lealtad Comercial Catamarca
        const folders = DriveApp.getFoldersByName("Lealtad Comercial");
        if (folders.hasNext()) {
          folder = folders.next();
        } else {
          folder = DriveApp.createFolder("Lealtad Comercial");
        }
      }
      
      const file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      const url = file.getUrl();
      
      // Transformar para obtención directa (opcional, o usar la URL normal)
      // https://drive.google.com/uc?export=view&id=FILE_ID
      const fileId = file.getId();
      const directUrl = "https://drive.google.com/uc?export=view&id=" + fileId;
      
      return response({ success: true, photoUrl: directUrl, fileId: fileId });
    }
    
    if (action === "saveInspection") {
      let sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Inspecciones");
      if (!sheet) {
        // Crear si no existe
        sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet("Inspecciones");
        sheet.appendRow(["IdControl", "Fecha", "Inspector", "Comercio", "Direccion", "TotalEscaneados", "Nuevos", "Actualizados", "PrecioTotal"]);
      }
      
      const session = postData.session;
      const c = session.commerce;
      const stats = postData.stats;
      
      sheet.appendRow([
        session.id,
        c.date + " " + c.time,
        c.inspector,
        c.name + " (" + c.supermarket + ")",
        c.address + ", " + c.locality,
        stats.total,
        stats.newProducts,
        stats.updated,
        stats.totalAmount
      ]);
      
      return response({ success: true, message: "Inspección registrada con éxito en el logs" });
    }
    
    return response({ success: false, error: "Acción inválida en doPost" });
  } catch (error) {
    return response({ success: false, error: error.toString() });
  }
}
`;
