# ChatGPTでマネメモを使う

マネメモをChatGPTのカスタムMCPサーバーとして接続すると、チャットから収支の集計、明細、月次・週次予算、有効な目標、既存の振り返りを参照できます。予算案を登録するときは、マネメモの予算画面で内容を確認できます。

## 管理者の初回設定

1. Supabaseに `20261211_manememo_mcp_reader.sql` を適用します。通常のマネメモのログインはそのまま利用できます。MCP用トークンには必要なテーブルの読み取りだけを許可します。
2. ChatGPTのWeb版で「プラグイン」→「＋」→「カスタムMCPサーバーを追加」を開き、OAuth接続で案内されるコールバックURLを控えます。
3. Supabaseの「Authentication」→「OAuth Server」を有効にし、認可パスを `/oauth/consent`、Site URLをマネメモの本番オリジンに設定します。ChatGPT専用のOAuthクライアントを手動で登録し、手順2のコールバックURLを許可します。動的クライアント登録はオフにします。
4. Supabaseの「Authentication」→「Auth Hooks」で、このマイグレーションの `public.manememo_mcp_token_hook` を「Custom Access Token Hook」に設定します。既存のフックを使用中の環境では、そのフックに同等の処理を組み込んでください。OAuthでのMCP接続には、手順3で作ったクライアントとマネメモの所有者アカウントを使います。
5. SupabaseのSQL Editorで、以下の値を本番環境の値に置き換えて実行します。クライアントIDは手順3で作ったUUID、所有者IDはSupabase Authの既存ユーザーのUUIDです。

```sql
insert into manememo_private.mcp_settings (oauth_client_id, owner_id, resource_url)
values ('<OAuthクライアントのUUID>', '<マネメモ所有者のUUID>', 'https://your-app.example/api/mcp')
on conflict (singleton) do update
set oauth_client_id = excluded.oauth_client_id,
    owner_id = excluded.owner_id,
    resource_url = excluded.resource_url;
```

6. マネメモのホスティングに以下の実行環境変数を設定し、デプロイします。URLにはホスティングの恒久URLを使用します。

| 環境変数 | 値 |
|---|---|
| `MANEMEMO_MCP_URL` | 手順5と同じMCP URL |
| `MANEMEMO_MCP_OWNER_ID` | 手順5と同じ所有者ID |
| `MANEMEMO_MCP_CLIENT_ID` | 手順5と同じOAuthクライアントID |
| `MANEMEMO_MCP_CALLBACK_URL` | 手順2で控えたChatGPTのコールバックURL |

7. ChatGPTの手順2の画面でMCP URLを入力し、認証方式にOAuthを選択します。手順3のクライアントIDとシークレットをChatGPTに設定します。マネメモのアカウントでログインし、「読み取りを許可する」を押して接続します。

[ChatGPTの接続手順](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) · [SupabaseのOAuth設定](https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication)

## 使い方

ChatGPTで作成したプラグインを `@` から選び、対象期間と依頼を書きます。

- 「マネメモで先月と今月の支出を比較して。増えたカテゴリの明細も見せて」
- 「マネメモの直近3ヶ月の実績、設定済み予算、貯蓄目標、先月の振り返りを使って来月の予算案を作って」

接続を止める場合は、マネメモのMCP環境変数を外して再デプロイし、SupabaseでChatGPT用のOAuthクライアントのアクセスを取り消します。
