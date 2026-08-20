/**
 * スプレッドシートの読み書きを担当するヘルパー
 */

function getActiveDataSheet_() {
  return SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
}

/**
 * ステータスが「未生成」の行番号一覧を取得する
 * @return {number[]} 行番号（1始まり）の配列
 */
function getPendingRows_(sheet) {
  var lastRow = sheet.getLastRow();
  var rows = [];
  for (var row = HEADER_ROW + 1; row <= lastRow; row++) {
    var status = sheet.getRange(row, COLUMNS.STATUS).getValue();
    if (status === '' || status === STATUS.PENDING) {
      rows.push(row);
    }
  }
  return rows;
}

function readKeywordRow_(sheet, row) {
  return {
    keyword: sheet.getRange(row, COLUMNS.KEYWORD).getValue(),
    subKeyword: sheet.getRange(row, COLUMNS.SUB_KEYWORD).getValue(),
  };
}

function setStatus_(sheet, row, status) {
  sheet.getRange(row, COLUMNS.STATUS).setValue(status);
  SpreadsheetApp.flush(); // 途中経過をすぐ反映（失敗時にどこまで進んだか分かるように）
}

function writeResult_(sheet, row, title, wpUrl, charCount, metaDescription, content) {
  sheet.getRange(row, COLUMNS.TITLE).setValue(title);
  sheet.getRange(row, COLUMNS.WP_URL).setValue(wpUrl);
  sheet.getRange(row, COLUMNS.CHAR_COUNT).setValue(charCount);
  sheet.getRange(row, COLUMNS.META_DESCRIPTION).setValue(metaDescription);
  sheet.getRange(row, COLUMNS.CONTENT).setValue(content);
}
