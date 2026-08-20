# GAS × AI × WordPress ブログ記事自動生成

Googleスプレッドシートにキーワードを入力するだけで、Claude APIがSEO記事の下書きを生成し、WordPressに下書き保存する自動化システムです。受託案件の模擬体験（ヒアリング→設計・提案→実装→納品）として開発しました。

## 課題背景

BtoB SaaS企業のWebマーケ担当者から、「SEOブログを週3本書かないといけないが、1本3時間かかっている」という相談を受けたという想定で進めました。

## システム構成

```
Googleスプレッドシート（キーワード入力）
   ↓ ボタン1つで実行（カスタムメニュー）
GAS（処理エンジン）
   ↓
Claude API（記事生成）
   ↓
WordPress REST API（下書き保存）
   ↓
スプレッドシートのステータス更新（生成中 → 完了 → 投稿済み）
   ↓
人による確認 → 公開
```

詳細設計は[docs/architecture.md](docs/architecture.md)を参照。

## 主な機能

- スプレッドシートのキーワードから、指定トーン・構成（導入→H2×3→まとめ、2,000〜3,000字）でSEO記事の下書きを生成
- メタディスクリプションを同時生成
- WordPress REST APIで下書き保存（自動公開はしない設計）
- 生成ステータス管理（未生成／生成中／生成済み／エラー）
- APIキーはコードに書かず、GASのスクリプトプロパティで管理

## 使い方

1. [docs/manual-api-key-setup.md](docs/manual-api-key-setup.md) — APIキーの設定手順
2. [docs/manual-how-to-use.md](docs/manual-how-to-use.md) — 日常運用の使い方
3. [docs/manual-troubleshooting.md](docs/manual-troubleshooting.md) — よくあるエラーと対処法

## 開発ドキュメント

- [docs/client-request.md](docs/client-request.md) — 依頼文
- [docs/hearing-sheet.md](docs/hearing-sheet.md) — ヒアリング内容・クライアント回答
- [docs/requirements.md](docs/requirements.md) — 要件定義（やる/やらない/将来やること）
- [docs/architecture.md](docs/architecture.md) — システム構成
- [docs/proposal.md](docs/proposal.md) — 提案書
- [docs/wbs.md](docs/wbs.md) — 工数見積もり
- [docs/test-results.md](docs/test-results.md) — 実データ5本でのテスト結果
- [docs/client-review-draft.md](docs/client-review-draft.md) — クライアント事前共有用ドラフト
- [docs/delivery-checklist.md](docs/delivery-checklist.md) — 納品前チェックリスト
- [docs/retrospective.md](docs/retrospective.md) — 振り返り

## 技術スタック

- Google Apps Script（[clasp](https://github.com/google/clasp)でローカル開発）
- Claude API（Tool useで構造化データを取得）
- WordPress REST API
- Google スプレッドシート

## 開発メモ

実装中に見つけた不具合（Claude APIレスポンスの`thinking`ブロック誤認識、JSON出力の不安定さ→Tool use方式への切り替え、AI生成特有の文字化け・文章重複への対処）は[docs/retrospective.md](docs/retrospective.md)・[docs/test-results.md](docs/test-results.md)・[docs/manual-troubleshooting.md](docs/manual-troubleshooting.md)に記録しています。
