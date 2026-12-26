# 匿名リンク交換 — 公開用スターター

この版は、別々の端末から同じルームを使えるよう Supabase をバックエンドにした公開用プロジェクトです。管理者はログイン認証され、サーバー側で管理者権限を確認して全ルームを閲覧します。

## 公開に必要なもの
- Supabase プロジェクト（データベース・認証）
- 静的サイトを公開できるホスティング（例：Vercel / Netlify）
- 管理者用メールアドレス

## 1. Supabase の準備
1. Supabase で新しいプロジェクトを作成。
2. SQL Editor で `supabase/schema.sql` の内容をすべて実行。
3. Authentication の Email/Password を有効にし、管理者ユーザーを1人作成。
4. Project Settings → API から Project URL と anon/public key を確認。
5. `src/config.js` の `YOUR_SUPABASE_URL` と `YOUR_SUPABASE_ANON_KEY` を置き換える。`service_role` key は絶対にフロント側へ置かない。
6. Supabase の Authentication → Users で管理者ユーザーの UID を確認し、SQL Editor で次を実行（UUIDを置き換える）。
   `insert into public.site_admins(user_id) values ('管理者ユーザーのUID');`

## 2. ローカルで確認
Node.js 20 以上を用意し、このフォルダで実行：
```bash
npm install
npm run dev
```
表示されたローカルURLをブラウザで開く。

## 3. インターネットに公開
1. このフォルダを GitHub リポジトリへ登録。
2. Vercel または Netlify でそのリポジトリを読み込む。
3. Build command: `npm run build`
4. Output directory: `dist`
5. デプロイ後に発行されるURLが公開URL。

## セキュリティ・運用上の注意
- 管理者の全ルーム閲覧は `admin_get_all_rooms()` 内で `auth.uid()` と `site_admins` を照合します。画面を隠すだけの仕組みではありません。
- `service_role` key は絶対にブラウザへ置かないでください。
- 6文字コードは推測・総当たりされる可能性があります。実際に一般公開する前に、試行回数制限、作成頻度制限、迷惑投稿対策、監視・通報機能を追加してください。
- 現状はリンクを投稿した人の身元を取得せず、リンクの安全性も判定しません。未知のリンクは開く前に注意してください。
- これは公開用の土台です。公開前に、保護者や信頼できる大人と一緒に設定・テストすることをおすすめします。
