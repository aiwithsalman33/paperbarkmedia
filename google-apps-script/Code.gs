/**
 * Paper Bark Media: receives form entries from the website and keeps this Sheet up to date.
 * A new entry adds a row. A change in the admin inbox (status, notes, deletion) updates that same row.
 *
 * Setup: see SETUP.md. The secret lives in Project Settings > Script properties
 * as SHEET_SECRET, and must match GOOGLE_SHEET_SECRET in the website's settings.
 */

var ALLOWED_TABS = ['Contact Leads', 'Artist Submissions', 'Newsletter'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse(e.postData.contents);

    var secret = PropertiesService.getScriptProperties().getProperty('SHEET_SECRET');
    if (!secret) return reply({ ok: false, error: 'SHEET_SECRET is not set in Script properties.' });
    if (body.secret !== secret) return reply({ ok: false, error: 'Wrong secret.' });
    if (ALLOWED_TABS.indexOf(body.tab) === -1) return reply({ ok: false, error: 'Unknown tab.' });
    if (!body.id || !(body.values instanceof Array) || !(body.headers instanceof Array)) return reply({ ok: false, error: 'Incomplete request.' });

    // One writer at a time, so two entries never land on the same row.
    lock.waitLock(15000);

    var book = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = book.getSheetByName(body.tab) || book.insertSheet(body.tab);
    var headers = ['Received (IST)'].concat(body.headers, ['Entry ID']);
    var width = headers.length;

    // Headings: written on first use, and refreshed if the website adds columns later.
    var current = sheet.getLastRow() > 0 ? sheet.getRange(1, 1, 1, width).getValues()[0] : [];
    if (current.join('|') !== headers.join('|')) {
      sheet.getRange(1, 1, 1, width).setValues([headers]).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }

    var values = body.values.map(plain);
    var row = findRow(sheet, width, body.id);
    if (row) {
      // Known entry: update it in place and keep the original received time.
      var received = sheet.getRange(row, 1).getValue();
      sheet.getRange(row, 1, 1, width).setValues([[received].concat(values, [body.id])]);
      return reply({ ok: true, updated: true });
    }
    var when = Utilities.formatDate(new Date(body.createdAt), 'Asia/Kolkata', 'dd MMM yyyy, hh:mm:ss a');
    sheet.appendRow([when].concat(values, [body.id]));
    return reply({ ok: true, added: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/** Lets you check the deployment by opening the Web App link in a browser. */
function doGet() {
  return reply({ ok: true, message: 'The web app is running.' });
}

/** Row number holding this entry, or 0. The Entry ID is always the last column. */
function findRow(sheet, width, id) {
  var last = sheet.getLastRow();
  if (last < 2) return 0;
  var ids = sheet.getRange(2, width, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}

/** Stops text that starts like a formula from being run by Sheets. Also keeps "+91..." numbers intact. */
function plain(value) {
  var s = String(value === null || value === undefined ? '' : value);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
