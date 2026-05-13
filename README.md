# 簿記論 論点別トレーニング

自分用の簿記論学習アプリです。電車移動中に、論点別の短い問題を解いて、回答後に簿記論の処理・理論背景・関連基準を確認できます。

## 使い方

通常利用は、`index.html` をブラウザで直接開くだけで動きます。通常利用ではサーバーやインストールは不要です。
ただし、PWAとしてのService Worker、ホーム画面追加、オフライン起動を確認する場合のみ、`localhost` またはHTTPS配信が必要です。`file://` ではService Workerは登録されません。

## 公開URL

GitHub Pagesで以下に公開しています。PCとスマホのどちらからもアクセスできます。

https://hiro649.github.io/boki-training-pwa/

## 現在の到達点

- 問題データ新形式移行完了
- 総問題数133問、全問 `reviewed`
- `legacy` 0問
- `tags` / `subTopic` / `lastReviewedAt` 未設定 0問
- 短文解説補強完了
- 静的Webアプリ構成は維持
- `bokiProgress` / `bokiAttempts` の保存キーは変更なし
- 次フェーズは財務諸表論カードの内容拡充、問題追加と品質レビュー運用の継続、採点精度の改善

## 現状調査

### 1. 使用している技術構成

- HTML: `index.html`
- CSS: `styles.css`
- JavaScript: `app.js`
- 外部ライブラリ: なし
- ビルドツール: なし
- サーバー: なし
- データ保存: ブラウザの `localStorage`

現状は、1つの静的Webアプリとして構成されています。React、Vue、Next.js、Firebaseなどはまだ使っていません。

### 2. アプリの起動方法

`index.html` をブラウザで開くと起動します。

ローカルサーバーは不要ですが、将来的にクラウド保存、ログイン、PWA化、スマホホーム画面追加を進めるなら、開発サーバー付きの構成へ移行した方が管理しやすくなります。

### 3. 問題データの保存場所

問題データは [data/questions.js](./data/questions.js) に保存されています。
財務諸表論の独立理論カードは [data/theory-cards.js](./data/theory-cards.js) に保存されています。

問題データの関連データは `data/questions.js` 内にあります。

- `standardNotes`: 会計基準・条文背景
- `questions`: 問題本文、模範解答、解説、論点、難易度、問題タイプなど
- `accountAliases`: 自動採点用の勘定科目表記ゆれ辞書
- `textAnswerRules`: 文章回答系の専用採点ルール
- `topicOrder`: 論点表示順

[app.js](./app.js) は画面制御、回答処理、自動採点、復習モードを担当します。[storage.js](./storage.js) は `localStorage` の保存・読込を担当します。

[index.html](./index.html) は、`data/questions.js` → `data/theory-cards.js` → `storage.js` → `app.js` の順番で読み込みます。これにより、問題データ、独立理論カード、保存処理を先に用意してからアプリ本体を起動します。

### 4. 回答履歴の保存有無

回答履歴は保存されています。

保存先はブラウザの `localStorage` で、キーは `bokiProgress` です。保存される主な内容は以下です。

- 正誤
- 入力した解答
- 自動採点結果
- 回答日時

ただし、保存は端末・ブラウザ単位です。スマホとPC、別ブラウザ、別端末間では同期されません。

### 5. スマホ対応状況

スマホ対応は入っています。

- `index.html` に `viewport` 設定あり
- `styles.css` に `@media (max-width: 780px)` あり
- スマホ幅では2カラムから1カラムへ変更
- サイドバーの固定表示を解除
- ボタン配置をスマホ向けに調整

現状でもスマホで1問ずつ解く用途には合っています。次に見るべき点は、実機での入力欄の高さ、ボタンの押しやすさ、解説表示時のスクロール量です。

### 6. 今後クラウド保存に移行する場合の修正候補

優先候補は以下です。

1. 保存処理をクラウド対応しやすくする
   - 現状の `storage.js` は `loadProgress()` / `saveProgress(progress)` / `clearProgress()` に分離済み。
   - 次はこの内部実装を `localStorage` とクラウド保存の併用へ拡張する。

2. 問題データ構造を保守する
   - `questions` は `data/questions.js` に分離済み。
   - 当初105問の新形式移行は完了済みで、その後の追加問題も含めて現在133問すべて新形式。
   - 次は財務諸表論カードの内容拡充、問題追加と品質レビュー運用の継続、採点精度の改善を進める。

3. ユーザーIDを持てる設計にする
   - 将来のログイン、匿名ID、Googleログインなどに備える。
   - 回答履歴を `userId + questionId` で保存できる形にする。

4. クラウドDBを選ぶ
   - 小さく始めるなら Firebase / Supabase が候補。
   - 保存対象は `questionId`, `correct`, `userAnswer`, `autoGrade`, `answeredAt`。

5. ローカル保存とクラウド保存を併用する
   - 電車移動中の圏外や通信不安定に備える。
   - まず `localStorage` に保存し、通信可能時にクラウドへ同期する構成が実用的。

6. データ移行処理を作る
   - 既存の `bokiProgress` を初回ログイン時にクラウドへアップロードできるようにする。

### 7. 優先して修正すべきファイル

優先度順です。

1. [data/questions.js](./data/questions.js)
   - 問題追加、論点メタ情報、採点補助データを管理する中心ファイルです。

2. [data/theory-cards.js](./data/theory-cards.js)
   - 財務諸表論の独立理論カードを管理するファイルです。

3. [app.js](./app.js)
   - 画面制御、回答処理、自動採点、復習モードを担当します。

4. [storage.js](./storage.js)
   - `localStorage` と将来のクラウド保存を切り替える保存層です。

5. [index.html](./index.html)
   - 将来ログイン状態、同期状態、学習履歴画面を追加する場合に修正します。

6. [styles.css](./styles.css)
   - スマホ実機で見て、入力欄、ボタン、解説欄の余白や固定表示を調整します。

## 改善方針

現在は学習データの見える化、復習優先度、日次学習履歴、財務諸表論カード、問題データ検証、採点回帰テストまで実装済みです。次の改善方針は、既存の静的Webアプリ構成を維持しながら、学習内容と運用品質を強化することです。

1. 財務諸表論カードの内容拡充
2. 問題追加と品質レビュー運用の継続
3. 採点精度の改善
4. スマホ実機PWA確認・公開URLでのオフライン動作確認
5. クラウド保存設計
6. Firebase / Supabase による別デバイス同期

クラウド保存やログインはまだ実装せず、まずは現在のスマホ学習体験と検証運用を維持しながら改善します。

## 2026-05-09 分割後の構成

ブラウザで `index.html` を直接開くだけで動く構成は維持したまま、`app.js` に集中していた責務を分割しました。外部ライブラリ、ビルドツール、ログイン、Firebase / Supabase 連携は追加していません。

### ファイル構成

- [index.html](./index.html)
  - 画面のHTML構造
  - `data/questions.js`、`data/theory-cards.js`、`storage.js`、`app.js` をこの順番で読み込む

- [styles.css](./styles.css)
  - レイアウト、スマホ対応、ボタン、解説欄などの見た目

- [data/questions.js](./data/questions.js)
  - 問題データ
  - 会計基準・条文背景の `standardNotes`
  - 勘定科目の表記ゆれ辞書 `accountAliases`
  - 文章回答系の採点ルール `textAnswerRules`
  - 論点表示順 `topicOrder`

- [data/theory-cards.js](./data/theory-cards.js)
  - 財務諸表論の独立理論カード
  - 問題連動カードとは別に追加できる理論復習データ

- [storage.js](./storage.js)
  - 回答履歴の保存・読込
  - 現時点では `localStorage` を使用
  - 将来 Firebase / Supabase に差し替える入口

- [app.js](./app.js)
  - 画面表示
  - 論点選択
  - 回答処理
  - 自動採点
  - 復習モード
  - `storage.js` 経由での回答履歴保存

### 読み込み順

`index.html` では以下の順番で読み込みます。

```html
<script src="data/questions.js"></script>
<script src="data/theory-cards.js"></script>
<script src="storage.js"></script>
<script src="app.js"></script>
```

`app.js` は、先に読み込まれた `questions`、`theoryCards`、`accountAliases`、`textAnswerRules`、`topicOrder`、`loadProgress()`、`saveProgress()`、`clearProgress()` を利用します。

### 起動方法

これまで通り、`index.html` をブラウザで開くだけです。

サーバー起動、npm install、ビルドは不要です。

### bokiProgress の保存仕様

回答履歴は `storage.js` が管理します。

- 保存先: ブラウザの `localStorage`
- 保存キー: `bokiProgress`
- 保存形式: JSON文字列
- 主な保存内容:
  - `questionId`
  - `correct`
  - `userAnswer`
  - `autoGrade`
  - `answeredAt`

保存キー `bokiProgress` は変更していないため、既存の回答履歴はそのまま読み込めます。

`storage.js` には以下の関数があります。

- `getDefaultProgress()`
- `loadProgress()`
- `saveProgress(progress)`
- `clearProgress()`

### 動作確認手順

1. `index.html` をブラウザで開く
2. 論点一覧が表示されることを確認する
3. 任意の論点を選ぶ
4. 解答欄に仕訳または回答を入力する
5. `自動採点する` を押す
6. 正誤、模範解答、簿記論の処理、理論背景、基準・条文リンクが表示されることを確認する
7. `復習に入れる` を押す
8. 復習モードで対象問題が表示されることを確認する
9. ブラウザを再読み込みし、回答済み数や復習対象が残ることを確認する
10. 開発者ツールでコンソールエラーが出ていないことを確認する

### 今回確認したこと

- `app.js`、`data/questions.js`、`data/theory-cards.js`、`storage.js` の構文チェック
- 現在の全問題数の読み込み
- 既存 `bokiProgress` の読み込み
- 自動採点結果の保存
- 復習モードへの切り替え
- `app.js` から `localStorage` の直接操作を削除

実ブラウザでのクリック確認は、この環境に Playwright が入っていなかったため未実施です。代わりに、同じ読み込み順でDOMを模擬したNodeテストを行っています。

### 今後クラウド保存へ進む場合の次ステップ

1. `storage.js` の内部実装だけを差し替える
   - まずは `localStorage` とクラウド保存の併用にする
   - アプリ側は `loadProgress()` / `saveProgress(progress)` を呼ぶだけにする

2. ユーザー識別を追加する
   - 匿名IDまたはログインIDを導入する
   - 保存単位を `userId + questionId` にする

3. 同期仕様を決める
   - ローカル優先
   - クラウド優先
   - 更新日時が新しい方を採用

4. 既存 `bokiProgress` の移行処理を作る
   - 初回同期時にローカル履歴をクラウドへアップロードする

### 問題データを追加する場合

問題を追加・修正する場合は、原則として [data/questions.js](./data/questions.js) を編集します。

主な編集箇所は以下です。

- `questions`: 問題本体
- `standardNotes`: 会計基準・条文背景
- `accountAliases`: 自動採点で許容する勘定科目の表記ゆれ
- `textAnswerRules`: 文章回答系の採点条件
- `topicOrder`: 論点一覧の表示順

## 初期機能

- 論点別の問題選択
- 仕訳・金額・判断の入力式回答
- 勘定科目・金額ベースの自動採点
- 許容表記ゆれ辞書による採点補正
- 文章回答系の専用採点ルール
- 自動採点後の手動修正
- 解説表示
- 間違えた問題の復習モード
- `localStorage` による回答履歴保存

## 現在の論点

- 現金預金
- 債権債務
- 貸倒引当金
- 棚卸資産
- 特殊商品売買
- 固定資産
- 減損・資産除去債務
- 有価証券
- 為替予約
- 為替ヘッジ
- 社債
- 純資産
- 引当金・賞与引当金
- 退職給付
- 税効果会計
- リース
- 研究開発・ソフトウェア
- 工事契約
- 連結会計
- 総合問題の解き方

## 問題データの考え方

実際の過去問で頻出する論点・問われ方を参考にしつつ、問題文・数値・選択肢・解説は独自に作成しています。市販教材や過去問本文の丸写しは避ける前提です。

公式の確認元:

- [令和7年度 税理士試験問題、答案用紙及び正誤表](https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/75/touanyoushi.htm)
- [令和6年度 税理士試験問題、答案用紙及び正誤表](https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/74/touanyoushi.htm)
- [令和5年度 税理士試験問題及び答案用紙](https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/73/touanyoushi.htm)
- [ASBJ 会計基準検索システム](https://www.asb-j.jp/jp/accounting_standards_system.html)
- [外貨建取引等会計処理基準](https://www.fsa.go.jp/p_mof/singikai/kaikei/tosin/1a924c.htm)

## 現在の次に増やす候補

- 財務諸表論カードの内容拡充
- 問題追加と品質レビュー運用の継続
- 採点精度の改善
- スマホ実機PWA確認
- 公開URLでのManifest / Service Worker / icons / Offline確認
- クラウド保存設計
- Firebase / Supabase による別デバイス同期

## 2026-05-09 保存処理の耐久性改善

[storage.js](./storage.js) の構成は維持したまま、`localStorage` 操作の失敗に備える処理を追加しました。

### 改善内容

- `saveProgress(progress)` に `try/catch` を追加
- `clearProgress()` に `try/catch` を追加
- 保存・削除に失敗した場合は `console.warn` で理由を出す
- `loadProgress()` で JSON の読み込みに失敗した場合、壊れた文字列をバックアップキーへ退避する
- 既存の保存キー `bokiProgress` は変更なし
- Firebase / Supabase などのクラウド保存は未実装

壊れた JSON の退避先キーは以下の形式です。

```text
bokiProgressBackup_YYYY-MM-DDTHH:mm:ss.sssZ
```

`bokiProgress` 自体は削除しません。読み込みに失敗した場合は、アプリを止めずに空の履歴で起動します。

### storage.js の戻り値

- `getDefaultProgress()`
  - 空の履歴オブジェクト `{}` を返す

- `loadProgress()`
  - 正常時: `bokiProgress` の JSON をパースした履歴オブジェクト
  - 未保存時: `{}`
  - JSON破損時: 可能ならバックアップを作成し、`{}`

- `saveProgress(progress)`
  - 保存成功時: `true`
  - 保存失敗時: `console.warn` を出して `false`

- `clearProgress()`
  - 削除成功時: `{}`
  - 削除失敗時: `console.warn` を出し、現在読み込める履歴を返す

### bokiProgress の保存仕様変更

保存キー、保存先、基本構造は変更していません。

- 保存キー: `bokiProgress`
- 保存先: ブラウザの `localStorage`
- 既存履歴: 継続して読み込み可能

今回の変更は、保存失敗・削除失敗・JSON破損時の安全性を上げるためのものです。

### 手動採点時の保存仕様

自動採点後に `正解にする` または `復習に入れる` で手動修正した場合、既存の `autoGrade` は消さないようにしました。

手動修正後の履歴には以下が残ります。

- `correct`: 手動修正後の正誤
- `userAnswer`: 入力した解答
- `autoGrade`: 自動採点の結果があれば維持
- `manualOverride`: `true`
- `answeredAt`: 手動修正した時刻に更新

これにより、将来「自動採点では不正解だが手動では正解にした問題」や「自動採点の改善対象」を分析しやすくなります。

## 問題データ構造の改善案

### 現状の問題データ構造

現在の [data/questions.js](./data/questions.js) では、`q()` ヘルパーに以下を渡して問題を作っています。

```js
q(id, topic, difficulty, text, modelAnswer, bookkeeping, theory, standardKey)
```

実際の問題オブジェクトは以下の構造です。

```js
{
  id,
  topic,
  difficulty,
  text,
  modelAnswer,
  bookkeeping,
  theory,
  standard
}
```

この節は、問題データ新形式移行前の設計メモです。現在は全133問が新形式で、論点別成績、苦手論点スコア、日次学習履歴、財務諸表論カード表示、検索、品質サマリーに必要な基本メタデータは整備済みです。

### 今後追加した方がよい項目

- `id`
  - 既に存在
  - クラウド保存時の主キーになるため、変更しない運用が必要

- `topic`
  - 既に存在
  - 論点別成績と復習モードの基本軸

- `subTopic`
  - 追加候補
  - 例: `銀行勘定調整`, `棚卸減耗`, `減損認識`, `為替予約の振当処理`
  - 苦手論点スコアを細かく出すために必要

- `difficulty`
  - 既に存在
  - 現状は `基礎`, `標準`, `応用`
  - 将来は難易度別正答率に使える

- `questionType`
  - 追加候補
  - 例: `journal`, `amount`, `text`, `strategy`
  - 採点ロジックを問題タイプごとに切り替えるために必要

- `text`
  - 既に存在
  - 問題文

- `modelAnswer`
  - 既に存在
  - 自動採点と模範解答表示に使用

- `bookkeeping`
  - 既に存在
  - 簿記論の処理解説

- `theory`
  - 既に存在
  - 財務諸表論につなげる理論背景

- `standard`
  - 既に存在
  - 現状は `standardKey` から本文を埋め込んでいる
  - 将来は `standardRefs` のように基準名・項番号・引用文を分けるとよい

- `tags`
  - 追加候補
  - 例: `["決算整理", "BS", "PL", "税効果連動"]`
  - 横断復習、検索、総合問題対策に使える

- `qualityStatus`
  - 追加候補
  - 例: `draft`, `reviewed`, `needsReview`
  - 問題品質管理に使う

- `sourceNote`
  - 追加候補
  - 例: `過去問頻出論点を参考にした独自問題`
  - 著作権管理と出典メモに使う

- `lastReviewedAt`
  - 追加候補
  - 例: `2026-05-09`
  - 会計基準変更や問題見直しの管理に使う

### 各機能への効き方

- 論点別成績
  - `topic`, `subTopic`, `difficulty`, `questionType` が必要

- 苦手論点スコア
  - `subTopic`, `tags`, 回答履歴の `correct`, `answeredAt` が必要

- 日次学習履歴
  - 問題側は `id`, `topic`, `subTopic`
  - 履歴側は `answeredAt`, `correct`, `userAnswer`

- 復習モード
  - 現状どおり `correct === false` で動く
  - 将来は `lastAnsweredAt`, `wrongCount`, `nextReviewAt` があると強い

- 財務諸表論の理論カード
  - `theory`, `standard`, `tags`, `questionType`
  - 将来は `theoryCard` を別項目にしてもよい

- 将来のクラウドDB保存
  - `id` を不変IDにする
  - `topic` / `subTopic` / `questionType` で集計しやすくする
  - `qualityStatus` / `lastReviewedAt` で問題管理しやすくする

### 問題データ構造改善手順の履歴

この節は、全105問を新形式へ移行する前の実装計画です。現在は新形式移行が完了しており、以下は当時の段階的な進め方として残しています。

1. `q()` ヘルパーをオブジェクト引数対応にする
   - 既存の `q(id, topic, ...)` は残す
   - 新形式 `q({ id, topic, subTopic, ... })` も受けられるようにする

2. 新規追加する問題から新形式へ移行する
   - 当初は既存105問を一気に書き換えない方針で開始
   - 当初105問の新形式移行は完了し、その後の追加問題も含めて現在133問すべて新形式
   - 新問だけ `subTopic`, `questionType`, `tags` を持たせる

3. 採点ロジックを `questionType` に対応させる
   - `journal`: 仕訳採点
   - `amount`: 金額採点
   - `text`: 文章採点
   - `strategy`: 総合問題の解き方

4. 履歴に集計用項目を追加する
   - 保存時に `topic`, `subTopic`, `questionType` をスナップショットとして持たせるか検討する
   - クラウドDBでは集計しやすくなる

5. 既存問題を論点ごとに少しずつ移行する
   - まずは `現金預金`, `棚卸資産`, `有価証券` など頻出論点から
   - 現在は全問題の移行が完了

## 2026-05-09 問題データ新旧両対応

問題データを将来の成績分析・苦手論点スコア・日次履歴・財務諸表論カード・クラウドDB保存に進めやすくするため、`q()` ヘルパーを新旧両対応にしました。

### q() の対応形式

旧形式は互換性のため引き続き受け付けます。当時の105問はすべて新形式へ移行済みで、その後の追加問題も含めて現在133問すべて新形式です。

```js
q(id, topic, difficulty, text, modelAnswer, bookkeeping, theory, standardKey)
```

新形式では、オブジェクトで問題メタ情報を渡せます。

```js
q({
  id: "cash-01",
  topic: "現金預金",
  subTopic: "現金過不足",
  difficulty: "基礎",
  questionType: "journal",
  text: "...",
  modelAnswer: "...",
  bookkeeping: "...",
  theory: "...",
  standardKey: "general",
  tags: ["決算整理", "現金預金"],
  qualityStatus: "reviewed",
  sourceNote: "過去問頻出論点を参考にした独自問題",
  lastReviewedAt: "2026-05-09"
})
```

初回は全105問を一括変換せず、以下の3問だけを新形式へ移行しました。その後、段階的に対象を広げ、当初105問の新形式移行を完了しました。現在は追加後の133問もすべて新形式です。ID、問題文、模範解答、解説は維持しています。

- `cash-01`
- `inventory-01`
- `securities-01`

### 追加項目の意味

- `subTopic`
  - 論点内の細分類
  - 例: `現金過不足`, `売上原価算定`, `売買目的有価証券の取得`

- `questionType`
  - 採点・表示・分析の分類
  - 想定値: `journal`, `amount`, `text`, `strategy`

- `tags`
  - 横断検索や苦手分析用のラベル
  - 例: `["決算整理", "棚卸資産", "売上原価"]`

- `qualityStatus`
  - 問題品質の管理状態
  - 例: `legacy`, `draft`, `reviewed`, `needsReview`

- `sourceNote`
  - 出典・作問メモ
  - 著作権管理のため、過去問や市販教材の丸写しではないことを管理する用途

- `lastReviewedAt`
  - 最終レビュー日
  - 会計基準改正や解説見直しの管理に使う

### 旧形式問題の補完値

現在の問題データに旧形式問題は残っていません。互換性のため、旧形式で作られた問題が追加された場合は `q()` が以下を自動補完します。

- `subTopic`: `""`
- `questionType`: 模範解答と論点から簡易推定
  - 仕訳形式なら `journal`
  - 金額だけなら `amount`
  - 総合問題の解き方なら `strategy`
  - その他は `text`
- `tags`: `[]`
- `qualityStatus`: `"legacy"`
- `sourceNote`: `""`
- `lastReviewedAt`: `""`

### 回答履歴に追加された項目

新しく回答した履歴には、将来の集計用に以下を保存します。

- `topic`
- `subTopic`
- `difficulty`
- `questionType`

既存項目も維持します。

- `correct`
- `userAnswer`
- `autoGrade`
- `manualOverride`
- `answeredAt`

### 既存 bokiProgress との互換性

保存キー `bokiProgress` は変更していません。

既存履歴には `topic`, `subTopic`, `difficulty`, `questionType` が入っていない可能性がありますが、現在の復習モードは `correct === false` を基準にしているため、そのまま動作します。

今後、論点別成績画面を作る場合は、古い履歴にメタ情報がないケースを考慮し、`questionId` から現在の問題データを参照して補完する方針が安全です。

### 当時の次に実装すべき候補（実装済み）

- 論点別成績画面
  - `topic`, `subTopic`, `difficulty`, `questionType` ごとに正答率を表示する

- 苦手論点スコア
  - 誤答数、連続誤答、最終回答日からスコア化する

- 日次学習履歴
  - `answeredAt` を日付別に集計する

- 財務諸表論カード
  - `theory`, `standard`, `tags` を使って理論カード表示を作る

## 2026-05-09 questionType 別採点の土台

`questionType` を単なるメタ情報ではなく、採点処理の入口として使えるようにしました。

### gradeAnswer(question, userAnswer) の役割

[app.js](./app.js) に `gradeAnswer(question, userAnswer)` を追加しました。

この関数は `question.questionType` を見て、採点関数へ振り分けます。

```js
gradeAnswer(question, userAnswer)
```

現在の振り分けは以下です。

- `journal` -> `gradeJournalAnswer(userAnswer, modelAnswer, questionId)`
- `amount` -> `gradeAmountAnswer(userAnswer, modelAnswer, questionId)`
- `text` -> `gradeTextAnswer(userAnswer, modelAnswer, questionId)`
- `strategy` -> `gradeTextAnswer(userAnswer, modelAnswer, questionId)`
- 不明な型 -> `gradeJournalAnswer(userAnswer, modelAnswer, questionId)`

`showModelAnswer()` は、直接 `gradeJournalAnswer()` を呼ばず、`gradeAnswer(question, userAnswer)` を呼ぶように変更しました。

### questionType 別の採点方法

- `journal`
  - 仕訳問題
  - 既存の `gradeJournalAnswer()` を使う
  - 借方/貸方、勘定科目、金額を抽出して判定する
  - `仕訳なし` も従来通り判定する

- `amount`
  - 金額問題
  - 新規追加した `gradeAmountAnswer()` を使う
  - `modelAnswer` に含まれる金額が `userAnswer` に含まれていれば正解
  - カンマあり/なし、`円` の有無を許容する

- `text`
  - 文章回答問題
  - 既存の `gradeTextAnswer()` を使う
  - `textAnswerRules` がある問題は専用ルールで判定する
  - ルールがない場合は主要語句と金額で判定する

- `strategy`
  - 総合問題の解き方・判断手順
  - 現時点では `text` と同じく `gradeTextAnswer()` を使う
  - 将来、手順問題専用の採点ルールへ分ける余地を残している

### 今回変更していないこと

- UIは変更していません
- `index.html` を直接開く運用は維持しています
- `bokiProgress` の保存キーは変更していません
- Firebase / Supabase は追加していません
- ログイン機能は追加していません
- 外部ライブラリやビルドツールは追加していません
- 既存105問を一括変換していません

### 当時の次に実装すべき候補（実装済み）

- 論点別成績画面
  - `topic`, `subTopic`, `difficulty`, `questionType` ごとの正答率を表示する

- 苦手論点スコア
  - 誤答数、最終回答日、連続誤答からスコア化する

- 日次学習履歴
  - `answeredAt` を日別に集計する

- 財務諸表論カード
  - `theory`, `standard`, `tags` を使って理論確認カードを表示する

## 2026-05-09 README整合性とamount採点表示の修正

論点別成績画面へ進む前の小修正として、READMEの古い構成説明と `amount` 採点結果の保存表示を整えました。

### READMEの構成説明修正

README前半に残っていた「問題データは `app.js` 内の `questions` 配列に直接保存」という古い説明を、現在の構成に合わせて修正しました。

現在の役割は以下です。

- [data/questions.js](./data/questions.js): 問題データ、会計基準メモ、採点補助データ
- [data/theory-cards.js](./data/theory-cards.js): 財務諸表論の独立理論カード
- [app.js](./app.js): 画面制御、採点、回答処理、復習モード
- [storage.js](./storage.js): `localStorage` の保存・読込
- [index.html](./index.html): `data/questions.js` → `data/theory-cards.js` → `storage.js` → `app.js` の順に読み込み

### amount採点のexpected / actual

`gradeAmountAnswer(userAnswer, modelAnswer, questionId)` の戻り値を改善しました。

- `expected`: `modelAnswer` から抽出した金額配列
- `actual`: `userAnswer` から抽出した金額配列
- `correct`: 従来通り、模範解答側の金額が入力側に含まれていれば `true`

これにより、後から履歴やデバッグで「期待金額」と「入力金額」を確認しやすくなります。

### autoGrade表示の整形

`autoGrade.expected` / `autoGrade.actual` の保存表示を `questionType` ごとに分けました。

- `journal`: 従来通り `formatEntries()` で仕訳形式に整形
- `amount`: `formatAmounts()` で `100,000円 / 200,000円` のように整形
- `text` / `strategy`: 抽出対象がなければ `抽出なし`

UIやクラウド保存は変更していません。`bokiProgress` の保存キーも変更していません。

### 当時の次に進む候補（一部実装済み）

当時は `bokiProgress` と `questions` のメタ情報を使った「論点別成績画面」を次の候補としていました。現在は実装済みです。

## 2026-05-09 論点別成績画面

保存された回答履歴を学習改善に使えるように、シンプルな論点別成績画面を追加しました。

### 集計対象

集計対象は `localStorage` の `bokiProgress` です。

既存の古い履歴には `topic`, `subTopic`, `questionType` が入っていない場合があります。その場合は、履歴の `questionId` から [data/questions.js](./data/questions.js) の `questions` を探し、現在の問題データから論点情報を補完します。

`questions` に存在しない古い `questionId` がある場合でも、アプリが止まらないように `不明な問題` として集計します。

### 表示項目

全体成績:

- 全体回答数
- 全体正解数
- 全体正答率
- 復習対象数

論点別成績:

- 論点名
- 論点別回答数
- 論点別正解数
- 論点別正答率
- 論点別復習対象数

表示例:

```text
税効果会計: 5問中3問正解、正答率60%、復習2問
```

### 実装メモ

[app.js](./app.js) に以下の集計・表示関数を追加しました。

- `getProgressEntries()`
- `buildStats()`
- `buildTopicStats(entries)`
- `renderStats()`

回答後、自動採点後、手動採点後、進捗リセット後に `renderStats()` を呼び、画面の成績表示を更新します。

[index.html](./index.html) には `学習成績` セクションを追加しました。[styles.css](./styles.css) にはスマホでも崩れにくいカード型のスタイルを追加しています。

### 当時の次に進む候補（一部実装済み）

- 苦手論点スコア
  - 正答率、誤答数、最終回答日から優先復習論点を出す

- 日次学習履歴
  - `answeredAt` を日別に集計する

- 財務諸表論カード
  - `theory`, `standard`, `tags` を使って理論確認カードを表示する

- クラウド保存設計
  - `storage.js` の内部を将来 Firebase / Supabase に差し替えられるようにする

## 2026-05-09 苦手論点スコア

論点別成績画面に、簡易版の苦手論点スコアを追加しました。

### 集計対象

スコアは `localStorage` の `bokiProgress` に保存されている最新回答履歴から計算しています。
新しい保存キーやクラウド保存用の形式は追加していません。

既存どおり、古い履歴に `topic`, `subTopic`, `questionType` がない場合は、`questionId` から [data/questions.js](./data/questions.js) の `questions` を参照して補完します。

### 判定基準

論点別の `answeredCount`, `wrongCount`, `accuracyRate` から、以下のラベルを表示します。

- データ少
  - 回答数が3問未満の論点
  - 回答数が少ない段階では苦手判定を強くしすぎない
- 苦手
  - 正答率が60%未満
  - または、誤答数が多く正答率も80%未満
- 要復習
  - 正答率が60%以上80%未満
  - または、一定数の誤答がある論点
- 良好
  - 正答率が80%以上で、誤答数も少ない論点

論点カードの並び順は、学習中に迷いにくいように従来どおり `topicOrder` 順を維持しています。

### 現時点で使っていない情報

現時点では `bokiProgress` の最新回答状態だけを使っています。
この記述は当時の計画です。現在は `bokiAttempts`、日次学習履歴、連続誤答分析、復習優先度の土台を実装済みです。

当時は回答イベント履歴を追加すると、以下へ拡張できる想定でした。

- 日次学習履歴
- 連続誤答分析
- 最終回答日を使った復習優先度
- 苦手論点スコアの精度改善

## 2026-05-09 bokiAttempts 回答イベント履歴

日次学習履歴や連続誤答分析へ進むための土台として、`bokiAttempts` を追加しました。

### bokiProgress と bokiAttempts の役割

- `bokiProgress`
  - 各問題の最新状態を保存する
  - 復習モード、論点別成績、苦手論点スコアの現在値に使う
  - 保存キーは従来どおり `bokiProgress`
- `bokiAttempts`
  - 回答するたびに1件ずつ追記するイベント履歴
  - 日次学習履歴、連続誤答分析、解き直し回数の集計に使う
  - 保存キーは `bokiAttempts`

`bokiProgress` の保存仕様は変更していません。

### bokiAttempts の保存形式

`bokiAttempts` は配列として `localStorage` に保存します。
`attemptId` は回答日時、問題ID、ランダム文字列を組み合わせて作成します。
将来クラウド同期する場合も、回答イベント単位で扱いやすくするためです。

保存項目:

- `attemptId`
- `questionId`
- `topic`
- `subTopic`
- `difficulty`
- `questionType`
- `correct`
- `userAnswer`
- `autoGrade`
- `manualOverride`
- `answeredAt`

### 保存タイミング

自動採点時:

- `bokiProgress` に対象問題の最新状態を保存する
- `bokiAttempts` に `manualOverride: false` のイベントを1件追加する
- `autoGrade` には自動採点理由、期待値、実際の入力値を保存する

手動採点時:

- `bokiProgress` に手動修正後の最新状態を保存する
- `bokiAttempts` に `manualOverride: true` のイベントを1件追加する
- 直前の `autoGrade` がある場合は引き継ぐ

### リセット時の扱い

進捗リセット時は、現在の実装では以下を両方削除します。

- `bokiProgress`
- `bokiAttempts`

削除関数は `clearProgress()` と `clearAttempts()` に分けています。
将来的に「最新状態だけリセット」「イベント履歴も含めてリセット」を画面上で選べるようにする余地を残しています。

### 当時の次に実装する候補（実装済み）

当時は `bokiAttempts` を使った日次学習履歴画面を次の候補としていました。現在は実装済みです。

`bokiAttempts` を使うと、以下を集計できます。

- 日次学習履歴
- 連続誤答分析
- 総回答数
- 学習日数
- 最終回答日による復習優先度
- 問題ごとの解き直し回数

## 2026-05-10 日次学習履歴画面

`bokiAttempts` に保存された回答イベント履歴を使って、日次学習履歴画面を追加しました。

### 集計対象

- `bokiProgress`
  - 各問題の最新状態
  - 復習モード、論点別成績、苦手論点スコアに使う
- `bokiAttempts`
  - 回答イベント履歴
  - 日次学習履歴、総回答数、学習日数、最終学習日の集計に使う

`bokiProgress` と `bokiAttempts` の保存キーは変更していません。

### 表示項目

- 今日の回答数
- 今日の正解数
- 今日の正答率
- 総回答イベント数
- 学習日数
- 最終学習日
- 直近7日間の日別回答数

`bokiAttempts` がない場合や空配列の場合は、アプリを止めずに空の学習履歴として表示します。
`answeredAt` が不正な履歴は日次集計から除外します。

### 実装メモ

[app.js](./app.js) に以下の関数を追加しました。

- `getAttemptsEntries()`
- `buildDailyStats()`
- `buildRecentDailyStats()`
- `renderDailyStats()`

自動採点後、手動採点後、進捗リセット後に `renderDailyStats()` を呼び、日次学習履歴を更新します。

### 当時の次に進む候補（一部実装済み）

- 復習優先度の強化
- 連続誤答分析
- 財務諸表論カード
- クラウド保存設計

## 2026-05-10 復習優先度の簡易計算

復習モードを単なる不正解リストから、優先して解き直すべき問題が上に出る形へ改善しました。

### 集計対象

- `bokiProgress` の最新状態で `correct === false` の問題を復習対象にする
- `bokiAttempts` から問題ごとの回答回数、正答回数、誤答回数、最終回答日を集計する
- `manualOverride` の有無は今回は表示しないが、`correct` の値は集計に使う

### 簡易スコア

現時点では以下のような簡易計算です。

```text
priorityScore = wrongAttemptCount * 10 + recentWrongBonus
```

誤答回数が多いほど優先度を上げ、直近の最終回答が不正解の場合は追加で優先度を上げます。
復習モードでは、この優先度が高い問題から表示します。

表示ラベル:

- 最優先
- 優先
- 通常

復習モード中は問題メタに `復習優先度` と `誤答回数` を表示します。

### 今後の強化候補

今回は簡易版です。
将来は以下を組み合わせると、復習優先度の精度を上げられます。

- 最終回答日
- 連続誤答数
- 経過日数
- 論点別苦手度
- 問題ごとの解き直し回数

## 2026-05-10 連続誤答分析

`bokiAttempts` から問題ごとの直近回答履歴を作り、連続誤答数を計算する土台を追加しました。

### 集計方法

- `bokiAttempts` を `questionId` ごとにまとめる
- `answeredAt` の新しい順に並べる
- 直近から `correct === false` が続く回数を連続誤答数として数える
- 直近の回答が `correct === true` の場合、連続誤答数は0にする
- `answeredAt` が不正な履歴は集計から除外する

### 復習優先度への反映

復習優先度に連続誤答ボーナスを追加しました。

```text
priorityScore = wrongAttemptCount * 10 + recentWrongBonus + consecutiveWrongCount * 15
```

`priorityScore >= 50` または `consecutiveWrongCount >= 3` の問題は `最優先` とします。
復習モード中は、問題メタに `復習優先度`, `誤答回数`, `連続ミス回数` を表示します。

### 今後の強化候補

- 正解後の間隔復習
- 論点別苦手度
- 難易度
- 最終回答日からの経過日数

## 2026-05-10 財務諸表論カード

簿記論の処理と財務諸表論の理論背景をつなげて復習できるように、財務諸表論カードを追加しました。

### 表示内容

問題連動カードは [data/questions.js](./data/questions.js) の `questions` から生成し、独立理論カードは [data/theory-cards.js](./data/theory-cards.js) の `theoryCards` から表示します。

- 論点
- 細論点 `subTopic`
- 理論ポイント `theory`
- 関連基準 `standard`
- タグ `tags`
- 問題ID

論点を選択している場合は、その論点のカードだけを表示します。
論点未選択の場合は、全カードを論点ごとにまとめて表示します。

既存の回答後の解説表示は維持し、理論カードは問題演習中にまとめて確認する復習用カードとして扱います。

### 今後の強化候補

- 理論カードの検索条件保存
- 苦手論点に応じた理論カード表示
- 会計基準の項番号管理
- 財務諸表論の記述対策カード

## 2026-05-10 財務諸表論カード検索

財務諸表論カードに検索・絞り込み機能を追加しました。

検索対象:

- `topic`
- `subTopic`
- `theory`
- `standard`
- `tags`
- `questionId`

検索欄が空の場合は従来どおりカードを表示します。
論点選択中は、その論点内のカードだけを対象にさらに検索します。

検索結果が0件の場合は「該当する理論カードがありません。」と表示します。

## 2026-05-10 頻出論点のメタ情報追加

学習分析、理論カード検索、将来のクラウド保存に備えて、頻出論点から段階的に新形式 `q({ ... })` へ移行してきました。
当初105問の新形式移行は完了済みで、その後の追加問題も含めて現在133問すべて新形式です。旧形式 `q(id, topic, difficulty, text, modelAnswer, bookkeeping, theory, standardKey)` は互換性のため維持しています。

### 今回メタ情報を追加した論点

各論点から3問程度を対象に、既存の問題ID、問題文、模範解答、解説を維持したままメタ情報を追加しました。

- 現金預金
- 棚卸資産
- 有価証券
- 税効果会計
- 退職給付
- 為替予約
- 為替ヘッジ

### 追加メタ情報の用途

- `subTopic`
  - 細論点別の成績、苦手分析、理論カード整理に使う
- `questionType`
  - `journal`, `amount`, `text`, `strategy` の採点分岐に使う
- `tags`
  - 財務諸表論カード検索、横断復習、総合問題対策に使う
- `qualityStatus`
  - 問題レビュー状態を管理する
- `sourceNote`
  - 頻出論点を参考にした独自問題であることを記録する
- `lastReviewedAt`
  - 最終確認日を記録し、将来のメンテナンスに使う

### 今後の方針

新形式移行は完了済みです。
今後は問題追加や会計処理レビューのタイミングで、`tags`、`subTopic`、`theory`、`bookkeeping` の質を維持します。
特に `tags` は、財務諸表論カード検索や横断復習の精度に効くため、2〜5個程度を目安に整備します。

## 2026-05-10 問題データ品質サマリー

問題データを増やす前に整備状況を見える化するため、管理用の「問題データ品質サマリー」を追加しました。

確認できる内容:

- 総問題数
- メタ情報整備済み問題数
- 旧形式 `legacy` 問題数
- `qualityStatus` 別件数
- 論点別の新形式移行数
- `tags` 未設定数
- `subTopic` 未設定数
- `lastReviewedAt` 未設定数

これは学習者向けの主要機能ではなく、今後の問題追加、レビュー、タグ整備を管理しやすくするための開発・管理用表示です。

## 2026-05-10 legacy 問題の追加メタ情報移行

問題データ品質サマリーで `legacy` として残っていた問題から、次の論点を追加で新形式 `q({ ... })` へ移行しました。

今回追加で移行した論点:

- 債権債務
- 貸倒引当金
- 固定資産
- 減損・資産除去債務
- 社債
- 引当金・賞与引当金
- リース

各論点3問程度ずつ、既存の問題ID、問題文、模範解答、簿記論の処理解説、理論背景、`standardKey` を維持したまま、以下のメタ情報を追加しています。

- `subTopic`
- `questionType`
- `tags`
- `qualityStatus`
- `sourceNote`
- `lastReviewedAt`

この段階で、問題データ品質サマリー上の `legacy` 数は減り、`reviewed` 数が増えました。
現在は全問題の新形式移行が完了しており、今後は問題内容レビューと問題数増量を進めます。

## 2026-05-10 連結会計・工事契約・純資産のメタ情報移行

問題データ品質サマリーで `legacy` として残っていた問題から、以下の論点を追加で新形式 `q({ ... })` へ移行しました。

- 連結会計
- 工事契約
- 純資産

各論点3問程度ずつ、既存の問題ID、問題文、模範解答、`bookkeeping`, `theory`, `standardKey` を維持したまま、`subTopic`, `questionType`, `tags`, `qualityStatus`, `sourceNote`, `lastReviewedAt` を追加しています。

この移行により、品質サマリー上では `reviewed` が増え、`legacy` が減りました。

## 2026-05-10 問題データ品質サマリーの詳細化

残っている `legacy` 問題を次に移行しやすくするため、問題データ品質サマリーを管理用に拡張しました。

追加・変更した表示:

- 総問題数、`reviewed` 件数、`legacy` 件数
- 論点別の `reviewed` / `legacy` / total 件数
- `legacy` が多い論点順の表示
- `tags` 未設定の問題ID一覧
- `subTopic` 未設定の問題ID一覧
- `lastReviewedAt` 未設定の問題ID一覧

問題本文、模範解答、既存IDは変更していません。
この表示を使って、残っていた `legacy` 問題を論点単位で順次新形式へ移行しました。

## 2026-05-10 legacy 多め論点の追加移行

問題データ品質サマリーで `legacy` が多かった論点から、以下を追加で新形式 `q({ ... })` へ移行しました。

- 社債
- 特殊商品売買
- 研究開発・ソフトウェア
- 総合問題の解き方

各論点3問程度ずつ、既存の問題ID、問題文、模範解答、`bookkeeping`, `theory`, `standardKey` を維持したまま、`subTopic`, `questionType`, `tags`, `qualityStatus`, `sourceNote`, `lastReviewedAt` を追加しています。

これにより、品質サマリー上の `legacy` 件数と、`tags` / `subTopic` / `lastReviewedAt` 未設定IDが減りました。

## 2026-05-10 社債論点の補正

`bonds-04` の模範解答を、社債の帳簿価額消滅と償却差額が読み取りやすい純額表示の仕訳へ修正しました。
また、`bonds-07`〜`bonds-10` を新形式 `q({ ... })` へ移行し、社債論点の `legacy` 件数を減らしました。
静的Webアプリ構成と `bokiProgress` / `bokiAttempts` の保存キーは変更していません。

## 2026-05-10 legacy 問題の横断追加移行

残っている `legacy` 問題から、優先15論点で各1問ずつ新形式 `q({ ... })` へ移行しました。
対象は、現金預金、棚卸資産、有価証券、固定資産、貸倒引当金、税効果会計、為替予約、為替ヘッジ、リース、退職給付、連結会計、債権債務、特殊商品売買、減損・資産除去債務、純資産です。
これにより、品質サマリー上の `legacy` 件数と、`tags` / `subTopic` / `lastReviewedAt` 未設定IDが減りました。

## 2026-05-10 legacy 問題の新形式移行完了

残っていた `legacy` 23問をすべて新形式 `q({ ... })` へ移行しました。
これにより、問題データ品質サマリー上の `legacy`、`tags` 未設定、`subTopic` 未設定、`lastReviewedAt` 未設定は0件になりました。
静的Webアプリ構成と `bokiProgress` / `bokiAttempts` の保存キーは変更していません。

## 2026-05-10 新形式移行後の品質チェック

現在の問題データは総問題数133問、全問 `reviewed`、`legacy` 0問です。
`tags` / `subTopic` / `lastReviewedAt` 未設定も0問で、静的Webアプリ構成と `bokiProgress` / `bokiAttempts` の保存キーは変更していません。

問題データ品質サマリーは、移行管理から品質チェック管理へ寄せました。
`standard` 未設定、不正な `questionType` / `qualityStatus`、`tags` が1個以下、`theory` や `bookkeeping` が20文字未満の問題IDを確認できます。

## 2026-05-10 短文解説の補強

品質サマリーで検出された `theory` または `bookkeeping` が短い問題を中心に、簿記論の処理手順と財務諸表論につながる背景説明を補強しました。
問題ID、問題文、模範解答、保存キー、静的Webアプリ構成は変更していません。

## 2026-05-10 重要論点の会計処理レビュー

税効果会計、退職給付、為替予約、為替ヘッジ、社債、減損・資産除去債務、連結会計をレビューしました。
大きな計算矛盾はなく、社債のプレミアム発行、繰延ヘッジ損益、内部配当消去、資産除去債務履行差額の説明・科目名を学習用に自然な表現へ整えました。
問題ID、総問題数、保存キー、静的Webアプリ構成は変更していません。

## 2026-05-10 頻出論点の問題追加

問題数増量フェーズとして、税効果会計、退職給付、為替予約、為替ヘッジ、減損・資産除去債務、連結会計に各2問ずつ追加しました。
総問題数は105問から117問になりました。
追加問題はすべて新形式 `q({ ... })`、`reviewed`、独自作成の問題です。
静的Webアプリ構成と `bokiProgress` / `bokiAttempts` の保存キーは変更していません。

## 2026-05-10 追加問題12問の内容レビュー

前回追加した12問について、問題文、模範解答、金額計算、借方・貸方、`questionType`、`tags`、`subTopic` を確認しました。
大きな計算矛盾はなく、`retirement-06` は数理計算上の差異が損失側であることを問題文に明記しました。
当時の問題数は117問、全問 `reviewed`、`legacy` 0問で、静的Webアプリ構成と保存キーは維持しています。

## 問題データ検証スクリプト

問題追加後の人間レビュー前に、機械的に検出できるミスを確認する管理用スクリプトを追加しました。

実行方法:

```bash
node scripts/validate-questions.js
```

検証内容:

- `data/questions.js` を読み込み、最終的な `questions` 配列を検証
- 総問題数、topic別、questionType別、difficulty別の件数を表示
- ID重複、ID形式、ID prefix別件数、ID連番抜けを確認
- 必須項目の空欄、`tags` 未設定、`standard` 未設定を検出
- `qualityStatus` が `reviewed` かを確認
- `tags` の件数不足、空文字、重複、多すぎる設定を確認
- `subTopic` が短すぎる、または `topic` と同一でないか確認
- `journal` は借方・貸方の有無と借方合計・貸方合計を簡易確認
- `amount` は模範解答と問題文から数値を抽出し、複数金額の曖昧さも確認
- `text` / `strategy` は回答長と `textAnswerRules` の有無、空ルールを確認
- `standard` が短すぎる、または長すぎる場合を確認
- `acceptedAccounts` の形式、空欄、重複、正規科目名と別名の同一設定を確認
- 局所的に扱うべき `未収入金` / `契約資産` / `工事未収入金` がグローバル `accountAliases` に戻っていないか確認
- README内の「総問題数◯問」表記と実際の `questions.length` を確認
- error件数、warning件数、エラー一覧、warning一覧、最後に `PASS` / `FAIL` を表示

warningだけなら `PASS`、errorが1件以上あれば `FAIL` です。現在の本番用問題データでは全問 `reviewed` を要求します。`draft` / `needsReview` / `legacy` は値として認識しますが、通常検証では `reviewed` 以外をerrorにする運用です。

このスクリプトは管理用であり、`index.html` からは読み込みません。静的Webアプリとして `index.html` を直接開く運用には影響しません。今後 `questions.js` に問題を追加したら、必ずこのスクリプトを実行し、その後に会計処理・理論背景の内容レビューへ進みます。

2026-05-10追記: `construction-02`、`strategy-02`、`strategy-04` の短い模範解答を補強し、検証warning 3件を解消しました。当時の問題数は117問で、静的Webアプリ構成、`bokiProgress` / `bokiAttempts` の保存キーは変更していません。

2026-05-10 問題追加運用の実践: リース、工事契約、特殊商品売買、研究開発・ソフトウェア、引当金・賞与引当金に各1問、合計5問を追加しました。総問題数は117問から122問になりました。`validate-questions.js` を実行し、error 0件、warning 0件、`PASS` を確認しています。静的Webアプリ構成と `bokiProgress` / `bokiAttempts` の保存キーは変更していません。

2026-05-11 README整合性と採点表記ゆれ改善: 現在地として読める117問表記を122問へ修正し、過去履歴として残す117問は当時の問題数であることが分かる表現に整理しました。`construction-06` は簿記論学習用に `完成工事未収入金 / 完成工事高` へ変更し、`未収入金`、`契約資産`、`工事未収入金` も採点上許容できるようにしました。あわせて `試送品`、`リース利息` の表記ゆれも追加しています。静的Webアプリ構成と `bokiProgress` / `bokiAttempts` の保存キーは変更していません。

2026-05-11 勘定科目別名の安全化: `未収入金` をグローバルに `完成工事未収入金` へ正規化すると、固定資産売却や委託販売など通常の未収入金まで工事契約科目扱いになるため、グローバルaliasから外しました。代わりに `construction-06` へ問題別の `acceptedAccounts` を追加し、この問題に限って `未収入金`、`契約資産`、`工事未収入金` を `完成工事未収入金` として許容します。当時の問題数は122問で、`node --check app.js` と `node scripts/validate-questions.js` を実行し、error 0件、warning 0件、`PASS` を確認しました。保存キーと静的Webアプリ構成は変更していません。

2026-05-11 acceptedAccounts検証追加: `validate-questions.js` に問題別 `acceptedAccounts` の構造チェックを追加しました。現在は `construction-06` の1問に3件の別名が設定されており、`未収入金`、`契約資産`、`工事未収入金` がグローバル `accountAliases` に戻っていないことも確認します。当時の問題数は122問で、`node --check scripts/validate-questions.js` と `node scripts/validate-questions.js` を実行し、error 0件、warning 0件、`PASS` を確認しました。

## 採点挙動テストスクリプト

`scripts/test-grading.js` は、管理用の採点挙動テストです。`validate-questions.js` は問題データの形式チェック、`test-grading.js` は採点結果の回帰チェックを担当します。どちらも `index.html` からは読み込みません。

`app.js` はブラウザDOM前提のため、`test-grading.js` では採点に必要な純粋ロジックだけを管理用に再現しています。`app.js` の採点ロジックを変更した場合は、`test-grading.js` 側の再現ロジックもあわせて見直してください。問題追加や採点ロジック修正後は、次の2つを実行します。

```bash
node scripts/validate-questions.js
node scripts/test-grading.js
```

現在のテスト対象:

- `construction-06` で `未収入金` / `契約資産` / `工事未収入金` が正解扱いになること
- `construction-08` で `完成工事未収入金` / `未収入金` / `契約資産` / `工事未収入金` が正解扱いになること
- `未収入金` / `契約資産` / `工事未収入金` がグローバル `accountAliases` に入っていないこと
- `acceptedAccounts` が `construction-06` と `construction-08` のみに設定されていること
- 通常仕訳、金額問題、文章回答ルールの基本採点が正解になること
- 現在の採点テストは12件で、すべて `PASS` すること

2026-05-11 採点挙動テスト追加: `node --check scripts/test-grading.js`、`node scripts/test-grading.js`、`node scripts/validate-questions.js` を実行し、採点テスト8件、失敗0件を確認しました。当時の問題数は122問で、error 0件、warning 0件、`PASS` でした。保存キーと静的Webアプリ構成は変更していません。

2026-05-11 問題追加: 特殊商品売買 `special-sales-07`、リース `lease-07`、工事契約 `construction-07`、研究開発・ソフトウェア `rd-07`、引当金・賞与引当金 `provision-07` を追加しました。総問題数は122問から127問になりました。`node scripts/validate-questions.js` と `node scripts/test-grading.js` を実行し、どちらも `PASS` を確認しています。静的Webアプリ構成と `bokiProgress` / `bokiAttempts` の保存キーは変更していません。

2026-05-11 追加問題レビュー修正: `special-sales-07` の問題文と簿記論解説を三分法で仕入勘定へ振り替える問題として明確化しました。`rd-07` は市場販売目的ソフトウェアの完成後改良費に合わせ、専用の `software` 基準メモを追加して `standardKey` を切り替えました。当時の問題数は127問で、保存キー、静的Webアプリ構成は維持しています。

2026-05-11 論点別成績画面の強化: `bokiProgress` / `bokiAttempts` の既存履歴を使い、論点別に問題数、回答済み数、正解数、不正解数、正答率、最終回答日、苦手度を表示できるようにしました。あわせて、選択した論点の `subTopic` 別成績、苦手論点トップ5、未着手論点、復習優先論点を表示します。保存キーと静的Webアプリ構成は変更していません。

## 問題追加時の運用フロー

今後、問題を追加するときは以下の順で進めます。

1. `data/questions.js` に新形式 `q({ ... })` で問題を追加する
2. 既存IDと重複しないIDを付ける
3. `subTopic` / `questionType` / `tags` / `qualityStatus` / `sourceNote` / `lastReviewedAt` を必ず設定する
4. `bookkeeping` には簿記論の答案作成で使える解法手順を書く
5. `theory` には財務諸表論につながる背景、表示、会計基準上の考え方を書く
6. `node scripts/validate-questions.js` を実行する
7. `node scripts/test-grading.js` を実行する
8. error / warning が出たら問題データまたは検証条件を修正する
9. GPTで会計処理、金額計算、理論背景、採点許容範囲をレビューする
10. READMEに変更履歴を簡潔に追記する

## validate-questions.js の役割

`scripts/validate-questions.js` は問題データの形式チェック用です。ID重複、ID連番、必須項目、`questionType` と `modelAnswer` の整合性、`tags` / `subTopic` / `standard` / `acceptedAccounts` の品質、README内の総問題数表記を確認します。warningだけなら `PASS`、errorがあれば `FAIL` です。

## test-grading.js の役割

`scripts/test-grading.js` は採点挙動の回帰テスト用です。`construction-06` の `acceptedAccounts`、通常の `journal` / `amount` / `text` 問題の基本採点を確認します。`app.js` の採点関数を直接呼ぶのではなく、管理用に必要最小限の採点処理を再現しているため、`app.js` の採点ロジックを変更した場合は `test-grading.js` も見直します。

## 会計処理レビュー観点

- 問題文と模範解答が対応しているか
- 金額計算に矛盾がないか
- 仕訳の借方・貸方が自然か
- 勘定科目が簿記論の答案として自然か
- 三分法、売上原価対立法、連結修正仕訳など、前提が必要な処理は問題文で明確か
- `bookkeeping` が答案作成の手順として使えるか
- `theory` が財務諸表論の背景として大きくズレていないか
- `standardKey` が問題内容に合っているか
- 採点上、`accountAliases` または `acceptedAccounts` が必要ないか
- `textAnswerRules` が必要な文章問題では設定されているか

## 問題追加時のCodex依頼テンプレート

```text
最新のプロジェクト状態を前提に、以下の論点へ問題を追加してください。

追加対象論点:
- （例）税効果会計
- （例）リース

追加問題数:
- 各論点○問、合計○問

追加後の想定総問題数:
- 現在133問から○問へ

ルール:
- すべて新形式 q({ ... }) で作成する
- 既存IDと重複しないIDにする
- 既存prefixの連番にする
- qualityStatus は reviewed
- sourceNote は「過去問頻出論点を参考にした独自問題」
- lastReviewedAt は YYYY-MM-DD
- bookkeeping には簿記論の解法手順を書く
- theory には財務諸表論につながる背景を書く
- READMEに変更履歴を追記する
- node scripts/validate-questions.js を必ず実行する
- node scripts/test-grading.js を必ず実行する
```

## 理論カード追加時の運用ルール

`data/theory-cards.js` に財務諸表論カードを追加するときは、以下を守ります。

- `id` は `theory-論点名-連番` の形式にする
- `linkedQuestionIds` は実在する `question.id` のみを入れる
- `body` は暗記文だけでなく、簿記論の問題処理にどう効くかを書く
- `standard` は基準名・考え方を短く書き、長すぎる引用は避ける
- `tags` は検索用に2〜6個程度入れる
- `qualityStatus` は `reviewed` / `needsReview` のどちらかにする
- `lastReviewedAt` は `YYYY-MM-DD` 形式にする

## 次の優先順位

1. 財務諸表論カードの内容拡充
2. 問題追加と品質レビュー運用の継続
3. 採点精度の改善
4. スマホ実機PWA確認
5. 公開URLでのManifest / Service Worker / icons / Offline確認
6. クラウド保存設計
7. Firebase / Supabase による別デバイス同期

2026-05-12 理論カードのtopic名整合性修正: `theory-fx-hedge-01` の `topic` を `為替予約`、`theory-fx-hedge-02` の `topic` を `為替ヘッジ`、`theory-impairment-02` と `theory-impairment-03` の `topic` を `減損・資産除去債務` に修正し、`questions` 側の論点名と一致させました。`id`、本文、解説、`linkedQuestionIds`、保存キー、静的Webアプリ構成は変更していません。

2026-05-12 READMEの古い次ステップ記述を整理: 実装済みの論点別成績画面、苦手論点スコア、`bokiAttempts`、日次学習履歴、復習優先度、連続誤答分析、財務諸表論カード、財務諸表論カードの独立データ化を、現在の次ステップではなく当時の候補または実装済み履歴として読めるように整理しました。現在の候補は財務諸表論カードの内容拡充、問題追加と品質レビュー運用の継続、採点精度の改善、GitHub Pages公開・スマホ実機PWA確認、公開URLでのManifest / Service Worker / icons / Offline確認、クラウド保存設計、Firebase / Supabase による別デバイス同期です。コード本体、問題データ、理論カード、保存キー、静的Webアプリ構成は変更していません。

2026-05-12 PWA最小構成を追加: `manifest.webmanifest` と `service-worker.js` を追加し、`index.html` にmanifest、theme-color、Service Worker登録処理を追加しました。`manifest.webmanifest` はホーム画面追加用のアプリ名、表示方式、テーマ色、アイコン参照を定義します。`service-worker.js` は `index.html`、`styles.css`、`data/questions.js`、`data/theory-cards.js`、`storage.js`、`app.js`、`manifest.webmanifest` をキャッシュし、古いキャッシュを削除します。Service Workerは通常 `http://localhost` または `https` 配信で有効になり、`file://` で直接開いた場合は登録されません。従来どおり `index.html` を直接開く運用は通常アプリとして維持していますが、Service Worker、ホーム画面追加、オフライン起動の実確認はローカルサーバーまたはHTTPS配信で行います。`icons/icon-192.png` と `icons/icon-512.png` はmanifestから参照しているため、ホーム画面アイコン確認前に配置が必要です。問題追加やJS/CSS修正時は、古いキャッシュが残らないよう `service-worker.js` の `CACHE_NAME` を `v2`, `v3` のように更新します。`data/questions.js`、`data/theory-cards.js`、`bokiProgress` / `bokiAttempts` の保存キーは変更していません。

2026-05-13 PWA最小構成レビュー修正: `service-worker.js` のキャッシュ対象に `icons/icon-192.png` と `icons/icon-512.png` を追加し、`self.skipWaiting()`、`self.clients.claim()`、install時の `console.warn` 付きエラー処理を追加しました。READMEでは次ステップの `PWA化` を `PWA実機確認・アイコン配置・オフライン動作確認` に更新しました。画面UI、問題データ、理論カード、採点ロジック、保存仕様、静的Webアプリ構成は変更していません。

2026-05-13 PWA運用メモ更新: `service-worker.js` のinstall処理で `cache.addAll()` が失敗した場合、`console.warn` で理由を出したうえで `throw error` し、不完全なService Workerがinstall成功扱いにならないようにしました。`icons/icon-192.png` と `icons/icon-512.png` は実ファイルとして配置が必要です。PWA確認は `file://` ではなく `localhost` またはHTTPS配信で行います。`app.js`、`styles.css`、`data/questions.js`、`data/theory-cards.js`、`manifest.webmanifest` などを更新した場合は、スマホやブラウザに古いキャッシュが残らないよう `service-worker.js` の `CACHE_NAME` を `v2`, `v3` のように上げます。UI、問題データ、採点ロジック、保存キーは変更していません。

2026-05-13 PWA実機確認メモ追記: PWA確認は `file://` ではなく `localhost` またはHTTPS配信で行います。`icons/icon-192.png` と `icons/icon-512.png` は実ファイルとして存在する必要があります。`index.html`、`app.js`、`styles.css`、`data/questions.js`、`data/theory-cards.js`、`manifest.webmanifest` などを更新した場合は、`service-worker.js` の `CACHE_NAME` を `v2`, `v3` のように上げます。`CACHE_NAME` を上げないと、スマホやブラウザで古いキャッシュが残る可能性があります。実機確認では、ホーム画面追加、オフライン起動、更新反映、コンソールエラーの有無を確認します。今回はREADMEのみを更新し、`service-worker.js`、UI、問題データ、採点ロジック、保存キーは変更していません。

2026-05-11 問題追加・品質レビュー運用の整理: 当時は127問、全問 `reviewed`、`legacy` 0問の状態を前提に、問題追加時の手順、検証スクリプトの役割、採点テストの役割、会計処理レビュー観点、Codex依頼テンプレート、次の優先順位をREADMEへ整理しました。静的Webアプリ構成と `bokiProgress` / `bokiAttempts` の保存キーは変更していません。

2026-05-11 頻出論点6問追加: 連結会計 `consolidation-08`、税効果会計 `tax-effect-08`、退職給付 `retirement-08`、減損・資産除去債務 `impairment-08`、リース `lease-08`、工事契約 `construction-08` を追加しました。総問題数は127問から133問になりました。`node scripts/validate-questions.js` と `node scripts/test-grading.js` を実行し、どちらも `PASS` を確認しています。静的Webアプリ構成と `bokiProgress` / `bokiAttempts` の保存キーは変更していません。

2026-05-11 construction-08 の採点許容改善: `construction-08` の借方 `完成工事未収入金` について、`未収入金`、`契約資産`、`工事未収入金` を問題別 `acceptedAccounts` で許容しました。グローバル `accountAliases` には追加していません。総問題数133問、保存キー、静的Webアプリ構成は維持し、`validate-questions.js` と `test-grading.js` は `PASS` です。

2026-05-11 READMEの採点テスト説明を最新化: `acceptedAccounts` の対象が `construction-06` と `construction-08` の2問であること、現在の採点テストが12件であることをREADMEへ反映しました。あわせて `construction-08` の `完成工事未収入金`、`未収入金`、`契約資産`、`工事未収入金` の回帰テストを補強しました。総問題数133問、保存キー、静的Webアプリ構成は維持し、`validate-questions.js` と `test-grading.js` は `PASS` です。

2026-05-11 財務諸表論カードの独立データ化: `data/theory-cards.js` を追加し、税効果会計、退職給付、減損会計、連結会計、リース、工事契約の独立理論カードを8枚追加しました。既存の `questions` 由来カードも問題連動カードとして引き続き表示し、検索対象には独立カードの `title` / `body` / `standard` / `tags` / `topic` / `subTopic` / `linkedQuestionIds` も含めています。`index.html` の読み込み順は `data/questions.js` → `data/theory-cards.js` → `storage.js` → `app.js` です。保存キーと静的Webアプリ構成は維持しています。

2026-05-12 README整合性修正と理論カード拡充準備: 財務諸表論カードの独立データ化は実装済みとして、古くなった独立データ化関連の表現を整理し、次の優先順位を「財務諸表論カードの内容拡充」から始まる形へ更新しました。あわせて `data/theory-cards.js` へ理論カードを追加する際の運用ルールを追記しました。確認結果は `node --check app.js`、`node --check data/questions.js`、`node --check data/theory-cards.js`、`node --check scripts/validate-questions.js`、`node --check scripts/test-grading.js` がすべてOK、`node scripts/validate-questions.js` は総問題数133問、error 0件、warning 0件、`PASS`、`node scripts/test-grading.js` は12件成功、`PASS` です。保存キーと静的Webアプリ構成は変更していません。次にやるべきことは、財務諸表論カードの内容拡充を優先し、追加後に同じ検証手順を通すことです。

今回変更したファイル:

- `data/theory-cards.js`
- `app.js`
- `index.html`
- `styles.css`
- `README.md`

今回変更していないファイル:

- `data/questions.js`
- `storage.js`
- `scripts/validate-questions.js`
- `scripts/test-grading.js`

`bokiProgress` / `bokiAttempts` の保存キーは変更していません。静的Webアプリ構成も維持しています。次にやるべきことは、財務諸表論カードの内容拡充を優先しつつ、問題追加時には引き続き検証スクリプトと採点テストを通し、warningやFAILが出た項目を内容レビューへ回す運用を継続することです。

2026-05-12 README読み込み順説明の修正: `index.html` の読み込み順説明を現在の実装に合わせ、`data/questions.js` → `data/theory-cards.js` → `storage.js` → `app.js` に統一しました。`data/theory-cards.js` は財務諸表論の独立理論カードを管理するファイルとしてファイル構成にも追記しました。コード本体、保存キー、静的Webアプリ構成は変更していません。

2026-05-12 財務諸表論カードの内容拡充: `data/theory-cards.js` に独立理論カードを12枚追加しました。追加IDは `theory-tax-effect-03`、`theory-tax-effect-04`、`theory-retirement-03`、`theory-retirement-04`、`theory-fx-hedge-01`、`theory-fx-hedge-02`、`theory-impairment-02`、`theory-impairment-03`、`theory-consolidation-02`、`theory-consolidation-03`、`theory-lease-02`、`theory-construction-02` です。対象論点は税効果会計、退職給付、為替予約・為替ヘッジ、減損会計、連結会計、リース、工事契約です。`data/questions.js` は変更しておらず、総問題数133問、保存キー、静的Webアプリ構成は維持しています。`validate-questions.js` と `test-grading.js` は `PASS` です。

## PWA実機確認手順

- `localhost` またはHTTPS配信で起動します。ローカル確認例: `python -m http.server 8000`
- DevTools の Application タブで `manifest.webmanifest` と Service Worker の登録状態を確認します。
- `icons/icon-192.png` と `icons/icon-512.png` が404になっていないことを確認します。
- スマホでホーム画面追加できることを確認します。
- オフライン状態で再読み込み、またはホーム画面から再起動できることを確認します。
- `index.html`、`app.js`、`styles.css`、`data/questions.js`、`data/theory-cards.js`、`manifest.webmanifest` などを更新した場合は、`service-worker.js` の `CACHE_NAME` を `v2`, `v3` のように上げます。

2026-05-13 PWA実機確認準備: `icons/icon-192.png` と `icons/icon-512.png` の仮アイコンを配置し、`service-worker.js` の `CACHE_NAME` を `boki-training-pwa-v2` に更新しました。manifest、Service Worker、`index.html` のPWA設定を確認し、READMEにPWA実機確認手順を追記しました。UI、問題データ、採点ロジック、保存キーは変更していません。

2026-05-13 PWA実機確認補足: PCブラウザでの確認は `http://localhost:8000/` で行います。スマホ実機から `http://localhost:8000/` へアクセスしても、それはスマホ自身のlocalhostを指すためPC側のサーバーにはつながりません。スマホ実機確認ではHTTPS公開環境を使うのが安全です。LAN内の `http://PCのローカルIP:8000/` でページ表示できる可能性はありますが、Service WorkerやPWAホーム画面追加はHTTPS要件により期待どおり動かない可能性があります。

## GitHub Pagesで公開する場合の手順

スマホ実機でPWAを確認する場合は、`localhost` ではなくGitHub PagesなどのHTTPS公開URLを使います。

1. GitHubにリポジトリを作成します。
2. `index.html`、`styles.css`、`app.js`、`storage.js`、`data/`、`icons/`、`manifest.webmanifest`、`service-worker.js` を含むファイル一式をpushします。
3. GitHubの `Settings > Pages` で公開元ブランチとフォルダを選びます。Folder はGitHub画面上の表記に合わせて `/ (root)` を選びます。コードはGitHubリポジトリに置き、静的ファイルのHTTPS配信はGitHub Pagesが担当します。
4. 公開URL、例: `https://ユーザー名.github.io/リポジトリ名/` にPCとスマホからアクセスします。
5. DevTools の Application タブ、またはスマホ実機で Manifest / Service Worker / icons / Offline 動作を確認します。

localhostとGitHub Pagesの違い:

- `localhost`: PC上の開発確認用です。スマホから `http://localhost:8000/` にアクセスしても、スマホ自身のlocalhostを指すためPC側のサーバーにはつながりません。
- `GitHub Pages`: スマホ実機・PWA確認用です。GitHubに置いたコードをGitHub PagesがHTTPSで静的配信します。PCをサーバーにしないため、アクセス負担はGitHub Pages側に移ります。
- LAN内の `http://PCのローカルIP:8000/` でページ表示できる可能性はありますが、Service Workerやホーム画面追加はHTTPS要件により期待どおり動かない可能性があります。

GitHub Pages化しても、回答履歴は端末・ブラウザごとの `localStorage` に保存されます。そのため、スマホとPCの学習履歴はまだ同期されません。端末間同期は、将来のFirebase / Supabaseなどのクラウド保存フェーズで対応します。

GitHub Pages向けの現在のPWAパス確認:

- `manifest.webmanifest` の `start_url` は `./index.html`、`scope` は `./` です。リポジトリ配下のサブディレクトリURLでも、公開ルートを基準に動く相対指定です。
- `service-worker.js` はリポジトリ直下に置く前提です。`index.html` から `./service-worker.js` で登録するため、GitHub Pages上では `https://ユーザー名.github.io/リポジトリ名/service-worker.js` として登録され、スコープはリポジトリ配下になります。
- `service-worker.js` の `CACHE_ASSETS` は `./index.html`、`./styles.css`、`./app.js`、`./storage.js`、`./data/questions.js`、`./data/theory-cards.js`、`./manifest.webmanifest`、`./icons/icon-192.png`、`./icons/icon-512.png` を含みます。
- 今回はREADMEのみの追記のため、`CACHE_NAME` は `boki-training-pwa-v2` のまま変更していません。

GitHub Pages公開後のPWA確認チェックリスト:

- 公開URLでページが表示される
- Manifest が正常に読める
- `manifest.webmanifest` が200で取得できる
- `service-worker.js` が200で取得できる
- `data/questions.js` が200で取得できる
- `data/theory-cards.js` が200で取得できる
- `styles.css` / `app.js` / `storage.js` が200で取得できる
- Service Worker が registered / activated になる
- Cache Storage に `boki-training-pwa-v2` が作成される
- `icons/icon-192.png` と `icons/icon-512.png` が404にならない
- Console error が0件である
- Network Offline または機内モード相当で再読み込みしても表示できる
- スマホでホーム画面追加できる

GitHub Pages公開後の切り分け:

- 404の場合: Pagesの公開元ブランチ、Folder `/ (root)`、公開URL、反映待ち時間を確認します。
- CSS/JSが読めない場合: `styles.css` / `app.js` / `storage.js` のpush漏れ、相対パス、Networkタブを確認します。
- Manifestが読めない場合: `manifest.webmanifest` のpush漏れ、URL直打ち、Applicationタブを確認します。
- Service Workerが登録されない場合: `service-worker.js` の404、HTTPS配信、登録スコープ、Console errorを確認します。
- iconsが表示されない場合: `icons/icon-192.png` / `icons/icon-512.png` のpush漏れ、manifest内のパス、Networkタブを確認します。
- Offlineで動かない場合: Service Workerのactivate状態、Cache Storageの `boki-training-pwa-v2`、CACHE_NAME更新漏れを確認します。
- ページは出るが問題が表示されない場合: `data/questions.js` のpush漏れ、JSエラー、読み込み順不備をNetwork / Consoleで確認します。
- 保存されない場合: ApplicationタブのLocal Storage、ブラウザのプライベートモード、ストレージ制限を確認します。
- スマホとPCで履歴が違う場合: 現状は `localStorage` 保存で端末間同期なしです。同期は将来のクラウド保存フェーズで対応します。

2026-05-13 GitHub Pages公開準備メモ: GitHub Pagesで公開する場合の手順、`localhost` とHTTPS公開URLの違い、サブディレクトリ配信時の `manifest.webmanifest` / `service-worker.js` / `CACHE_ASSETS` の確認結果をREADMEに追記しました。今回はREADMEのみを変更し、UI、問題データ、採点ロジック、保存キー、PWA実装ファイルは変更していません。

2026-05-13 GitHub Pages公開前の最終整備: README内のPWA次ステップを、GitHub Pages公開・スマホ実機PWA確認、公開URLでのManifest / Service Worker / icons / Offline確認へ更新しました。GitHubにコードを置き、GitHub Pagesが静的ファイルをHTTPS配信する流れを明記しました。GitHub Pages化後も回答履歴は端末・ブラウザごとの `localStorage` に保存され、スマホとPCの履歴同期はまだ未対応です。端末間同期は将来のFirebase / Supabaseなどのクラウド保存フェーズで対応します。今回はREADMEのみを変更し、`CACHE_NAME` は `boki-training-pwa-v2` のままです。

## 2026-05-13 PWA公開後確認結果

公開URL: https://hiro649.github.io/boki-training-pwa/

### 確認済み

- PC DevToolsで Manifest / Service Worker / Cache Storage を確認
- Service Worker scope が https://hiro649.github.io/boki-training-pwa/ 配下であることを確認
- Cache Storage に boki-training-pwa-v2 が作成されていることを確認
- Cache Storage に主要ファイルが保存されていることを確認
- Console error 0件
- Network Offline で再読み込み可能
- スマホ実機でホーム画面追加を確認
- スマホ実機でホーム画面からの起動を確認
- スマホ実機でオフライン表示を確認

### 未対応・改善候補

- 必要に応じて、スマホ画面での入力欄・ボタン・解説スクロールの操作性を継続確認
- 今後、問題データやUIを更新した場合は CACHE_NAME を更新する
- 端末間の学習履歴同期は未対応。将来的に Firebase / Supabase 等で検討
