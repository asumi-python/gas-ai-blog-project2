/**
 * エントリーポイント（カスタムメニュー・記事生成の実行）
 */

var MAX_RUNTIME_MS = 5 * 60 * 1000; // GASの実行制限は6分。5分で切り上げて安全マージンを取る

/**
 * スプレッドシートを開いたときにカスタムメニューを追加する
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('記事生成')
    .addItem('未生成の記事をすべて生成', 'generatePendingArticles')
    .addToUi();
}

/**
 * ステータスが「未生成」の行をすべて処理する。
 * 1件ごとに ステータス更新 → AI生成 → WordPress投稿(またはログ出力) → 結果書き込み、を行う。
 * 途中で失敗した行は「エラー」のまま残し、次の行の処理は継続する。
 */
function generatePendingArticles() {
  var sheet = getActiveDataSheet_();
  var pendingRows = getPendingRows_(sheet);
  var startTime = Date.now();

  if (pendingRows.length === 0) {
    SpreadsheetApp.getUi().alert('「未生成」の行がありません。');
    return;
  }

  for (var i = 0; i < pendingRows.length; i++) {
    if (Date.now() - startTime > MAX_RUNTIME_MS) {
      Logger.log('実行時間の上限に近づいたため中断しました。残りは次回の実行で処理されます。');
      break;
    }

    var row = pendingRows[i];
    processRow_(sheet, row);
  }
}

function processRow_(sheet, row) {
  var data = readKeywordRow_(sheet, row);

  if (!data.keyword) {
    return; // キーワード未入力の行はスキップ
  }

  try {
    setStatus_(sheet, row, STATUS.IN_PROGRESS);

    var prompt = buildArticlePrompt(data.keyword, data.subKeyword);
    var article = generateArticleWithClaude(prompt);

    var postResult = postDraftToWordPress(article.title, article.content, article.metaDescription);

    checkArticleQuality_(row, article);

    writeResult_(
      sheet, row, article.title, postResult.url, article.content.length,
      article.metaDescription, article.content
    );
    setStatus_(sheet, row, postResult.status === 'posted' ? STATUS.POSTED : STATUS.GENERATED);
  } catch (e) {
    Logger.log('行' + row + 'の処理中にエラー: ' + e.message);
    setStatus_(sheet, row, STATUS.ERROR);
  }
}

/**
 * 生成された記事が仕様（H2見出し3個＋まとめ、文字数2,000〜3,000）を満たしているか簡易チェックし、
 * 逸脱していればログに警告を残す（処理は止めない。最終判断は人間が行う前提）。
 */
function checkArticleQuality_(row, article) {
  var h2Count = (article.content.match(/^## /gm) || []).length;
  if (h2Count !== 3) { // 仕様は「導入→H2×3→まとめ」。まとめは見出し無しの結び文でよい
    Logger.log(
      '⚠️ 行' + row + ': H2見出しの数が期待と異なります（期待3個 / 実際' + h2Count + '個）。' +
      '公開前に人間の確認が必要です。'
    );
  }

  var length = article.content.length;
  if (length < 2000 || length > 3000) {
    Logger.log(
      '⚠️ 行' + row + ': 文字数が目安(2,000〜3,000字)から外れています（実際' + length + '字）。' +
      '公開前に人間の確認が必要です。'
    );
  }
}
