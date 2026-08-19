/**
 * WordPress REST APIへの下書き投稿
 *
 * 認証情報（Application Password）はスクリプトプロパティに保存する:
 *   キー: WP_USERNAME / 値: WordPressのユーザー名
 *   キー: WP_APP_PASSWORD / 値: 発行したアプリケーションパスワード
 *
 * ENABLE_REAL_WP_POST が false の間は実際には送信せず、送信予定のペイロードを
 * Logger.log に出力するだけにする（Step3は①ペイロード確認までの方針のため）。
 * 本物のWordPress環境が用意できたら Constants.js の ENABLE_REAL_WP_POST を true にする。
 */

/**
 * @param {string} title
 * @param {string} content
 * @param {string} metaDescription
 * @return {{status: string, url: string}} 投稿結果（ログのみの場合は status: 'logged-only'）
 */
function postDraftToWordPress(title, content, metaDescription) {
  var payload = {
    title: title,
    content: content,
    status: 'draft', // 絶対に'publish'にしない（提案書の鉄則）
    excerpt: metaDescription,
  };

  if (!ENABLE_REAL_WP_POST) {
    Logger.log('【WordPress送信ペイロード（ログ出力のみ・実送信なし）】\n' + JSON.stringify(payload, null, 2));
    return { status: 'logged-only', url: '' };
  }

  var username = PropertiesService.getScriptProperties().getProperty('WP_USERNAME');
  var appPassword = PropertiesService.getScriptProperties().getProperty('WP_APP_PASSWORD');
  if (!username || !appPassword) {
    throw new Error('WP_USERNAME / WP_APP_PASSWORDが未設定です。スクリプト プロパティで設定してください。');
  }

  var options = {
    method: 'post',
    contentType: 'application/json',
    headers: {
      Authorization: 'Basic ' + Utilities.base64Encode(username + ':' + appPassword),
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  };

  var response = UrlFetchApp.fetch(WP_BASE_URL + '/wp-json/wp/v2/posts', options);
  var statusCode = response.getResponseCode();
  var body = response.getContentText();

  if (statusCode !== 201) {
    throw new Error('WordPressへの下書き投稿に失敗しました (status=' + statusCode + '): ' + body);
  }

  var json = JSON.parse(body);
  return { status: 'posted', url: json.link || '' };
}
