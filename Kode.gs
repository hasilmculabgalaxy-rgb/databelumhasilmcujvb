/**
 * Fungsi ini menangani permintaan POST (pengiriman formulir) dari Netlify.
 * @param {Object} e Objek permintaan POST yang berisi data formulir.
 * @returns {Object} Respons JSON untuk frontend.
 */
function doPost(e) {
  
  // Perhatian: Pola ini menggunakan SPREADSHEET YANG DITAUTKAN (ACTIVE)
  // Ini berarti script ini HARUS dibuat dari dalam Google Sheet yang sama!
  
  if (!e || !e.parameter) {
    return ContentService.createTextOutput(JSON.stringify({ 
      result: "error", 
      message: "No data received." 
    })).setMimeType(ContentService.MimeType.JSON);
  }
  
  try {
    var data = e.parameter;
    var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    var sheetName = 'Cek Pengiriman Hasil';
    var sheet = spreadsheet.getSheetByName(sheetName) || spreadsheet.getActiveSheet();
    
    // Ambil header kolom (Baris 1) untuk memastikan urutan data
    // Pastikan header di Sheet Anda adalah: Tanggal_Waktu, NIP_NIK, Nama_Peserta, Departemen, Tanggal_Lahir, Jenis_Kelamin, No_Handphone
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var output = [];
    
    // 2. Petakan data yang masuk sesuai dengan urutan header Sheet (Case-sensitive!)
    for (var i = 0; i < headers.length; i++) {
      var header = headers[i];
      var cleanHeader = header.trim().toLowerCase(); // Bersihkan dan kecilkan huruf header Sheet
      
      if (cleanHeader === 'tanggal_waktu' || cleanHeader === 'timestamp') {
        output.push(new Date());
      } else if (data[cleanHeader]) {
        // Ambil data dari payload menggunakan nama input form (huruf kecil)
        output.push(data[cleanHeader]); 
      } else {
        output.push(''); 
      }
    }

    // 3. Tulis baris baru ke Sheet
    sheet.appendRow(output);
    
    // 4. Kembalikan respons sukses
    return ContentService.createTextOutput(JSON.stringify({
      result: "success", 
      row_added: sheet.getLastRow()
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    // Tangani error internal pada script
    Logger.log("FATAL ERROR: " + error.toString());
    return ContentService.createTextOutput(JSON.stringify({
      result: "error", 
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function normalizeId(value) {
  if (value == null) {
    return '';
  }
  return value.toString().trim().replace(/\s+/g, '').toLowerCase();
}

function normalizeDigits(value) {
  if (value == null) {
    return '';
  }
  var digits = value.toString().replace(/\D+/g, '');
  if (digits === '') {
    return '';
  }
  return digits.replace(/^0+/, '') || '0';
}

/**
 * Fungsi ini menangani GET request untuk mencari status pengiriman berdasarkan NIP_NIK.
 * @param {Object} e Objek query parameter.
 * @returns {Object} Respons JSON untuk frontend.
 */
function doGet(e) {
  if (!e || !e.parameter || !e.parameter.nip_nik) {
    return ContentService.createTextOutput(JSON.stringify({
      result: "error",
      message: "Parameter nip_nik diperlukan."
    })).setMimeType(ContentService.MimeType.JSON);
  }

  try {
    var nipNik = e.parameter.nip_nik.toString().trim();
    var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    var sheetName = 'Cek Pengiriman Hasil';
    var sheet = spreadsheet.getSheetByName(sheetName) || spreadsheet.getActiveSheet();
    var values = sheet.getDataRange().getValues();

    if (values.length < 2) {
      return ContentService.createTextOutput(JSON.stringify({
        result: "not_found",
        message: "Data tidak ditemukan"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var headers = values[0].map(function(header) {
      return header.toString().trim().toLowerCase();
    });
    var nipIndex = headers.indexOf('nip_nik');
    var phoneIndex = headers.indexOf('phone_number');
    var statusIndex = headers.indexOf('status');
    var errorIndex = headers.indexOf('error');
    var createdIndex = headers.indexOf('created at') >= 0 ? headers.indexOf('created at') : headers.indexOf('created_at');

    if (nipIndex === -1) {
      return ContentService.createTextOutput(JSON.stringify({
        result: "error",
        message: "Kolom NIP_NIK tidak ditemukan di sheet."
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var searchRaw = normalizeId(nipNik);
    var searchDigits = normalizeDigits(nipNik);
    var lastMatch = null;
    for (var i = values.length - 1; i >= 1; i--) {
      var rowNipRaw = normalizeId(values[i][nipIndex]);
      var rowNipDigits = normalizeDigits(values[i][nipIndex]);
      if (rowNipRaw === searchRaw || (rowNipDigits !== '' && searchDigits !== '' && rowNipDigits === searchDigits)) {
        lastMatch = values[i];
        break;
      }
    }

    if (!lastMatch) {
      return ContentService.createTextOutput(JSON.stringify({
        result: "not_found",
        message: "Data tidak ditemukan"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput(JSON.stringify({
      result: "success",
      status: statusIndex !== -1 ? lastMatch[statusIndex] : '',
      phone_number: phoneIndex !== -1 ? lastMatch[phoneIndex] : '',
      error: errorIndex !== -1 ? lastMatch[errorIndex] : '',
      created_at: createdIndex !== -1 ? lastMatch[createdIndex] : ''
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    Logger.log("FATAL ERROR doGet: " + error.toString());
    return ContentService.createTextOutput(JSON.stringify({
      result: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}