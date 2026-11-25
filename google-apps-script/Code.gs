/**
 * Paper Bark Media: receives form entries from the website and adds them to this Sheet.
 *
 * Setup: see SETUP.md. The secret lives in Project Settings > Script properties
 * as SHEET_SECRET, and must match GOOGLE_SHEET_SECRET in the website's .env file.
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

    // One writer at a time, so two entries never land on the same row.
    lock.waitLock(15000);

    var book = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = book.getSheetByName(body.tab) || book.insertSheet(body.tab);

    var headers = ['Received (IST)'].concat(body.headers, ['Entry ID']);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    }

    // The website retries after a timeout. If this entry already arrived, do not add it twice.
    var last = sheet.getLastRow();
    if (last > 1) {
      var ids = sheet.getRange(2, headers.length, last - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        if (ids[i][0] === body.id) return reply({ ok: true, duplicate: true });
      }
    }

    var when = Utilities.formatDate(new Date(body.createdAt), 'Asia/Kolkata', 'dd MMM yyyy, hh:mm:ss a');
    sheet.appendRow([when].concat(body.values.map(plain), [body.id]));
    return reply({ ok: true });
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

/** Stops text that starts like a formula from being run by Sheets. Also keeps "+91..." numbers intact. */
function plain(value) {
  var s = String(value === null || value === undefined ? '' : value);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
