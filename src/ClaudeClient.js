/**
 * Claude API（Anthropic Messages API）を呼び出して記事を生成する
 *
 * Tool use（関数呼び出し）方式で構造化データを受け取る。
 * 自由形式のテキストとしてJSONを出力させて自分でパースする方式だと、Claudeがまれに
 * 崩れた形式（クォートの閉じ忘れ等）を出力したときにパースが失敗する。tool_choiceで
 * ツール呼び出しを強制すると、Anthropic側で構造が保証された形（input）で受け取れる。
 *
 * APIキーは .env ではなく「スクリプトプロパティ」に保存する（GASの標準的な秘密情報管理方法）。
 * 設定方法: Apps Scriptエディタ左メニュー「プロジェクトの設定」→「スクリプト プロパティ」で
 *   キー: CLAUDE_API_KEY / 値: 実際のAPIキー を追加する。
 */

var CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';
var CLAUDE_MODEL = 'claude-sonnet-5';
var SUBMIT_ARTICLE_TOOL_NAME = 'submit_article';

/**
 * @param {string} prompt buildArticlePrompt()で組み立てたプロンプト
 * @return {{title: string, content: string, metaDescription: string}}
 */
function generateArticleWithClaude(prompt) {
  var apiKey = PropertiesService.getScriptProperties().getProperty('CLAUDE_API_KEY');
  if (!apiKey) {
    throw new Error(
      'CLAUDE_API_KEYが未設定です。Apps Scriptの「プロジェクトの設定」→「スクリプト プロパティ」で設定してください。'
    );
  }

  var payload = {
    model: CLAUDE_MODEL,
    max_tokens: 4096,
    messages: [
      { role: 'user', content: prompt },
    ],
    tools: [
      {
        name: SUBMIT_ARTICLE_TOOL_NAME,
        description: '生成したブログ記事を提出する',
        input_schema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: '記事タイトル（メインキーワードを含む）' },
            content: {
              type: 'string',
              description: '記事本文。導入→H2見出し(## )×3→まとめ(## まとめ)の順。全体で2,000〜3,000文字。',
            },
            metaDescription: { type: 'string', description: '検索結果に表示される説明文。120字以内。' },
          },
          required: ['title', 'content', 'metaDescription'],
        },
      },
    ],
    tool_choice: { type: 'tool', name: SUBMIT_ARTICLE_TOOL_NAME },
  };

  var options = {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  };

  var response = UrlFetchApp.fetch(CLAUDE_API_URL, options);
  var statusCode = response.getResponseCode();
  var body = response.getContentText();

  if (statusCode !== 200) {
    throw new Error('Claude API呼び出しに失敗しました (status=' + statusCode + '): ' + body);
  }

  var json = JSON.parse(body);
  var toolUse = findToolUseBlock_(json.content, SUBMIT_ARTICLE_TOOL_NAME);
  if (!toolUse) {
    throw new Error('Claude APIのレスポンスにtool_useブロックが含まれていません: ' + body);
  }

  return toolUse.input;
}

/**
 * content配列から、指定した名前のtool_useブロックを探す。
 */
function findToolUseBlock_(content, toolName) {
  if (!content) return null;
  for (var i = 0; i < content.length; i++) {
    if (content[i].type === 'tool_use' && content[i].name === toolName) {
      return content[i];
    }
  }
  return null;
}
