# 2026-12-28 作業ログ

## 今日やったこと

- Node のバージョンを 24 に固定した（`.node-version` を追加、`mise.toml` を `lts` から `24` に変更）
- 型チェック・lint・ビルドを行う CI（`.github/workflows/ci.yml`）を追加した
- osarai / bonsai-lapse / my-gourmet-map にも同じ構成を入れ、pnpm 10.28.2 と Node 24 に揃えた

## 直面した課題

- `tsc --noEmit` が `hast` の型を見つけられず失敗した。`src/lib` で import しているのに `package.json` に書かれていなかったため、`@types/hast` を devDependencies に追加して解決
- OG 画像用フォントを cdn.jsdelivr.net から取るため、この環境では `pnpm build` を最後まで確認できない。ビルドは PR の CI で確認する

## 感情的な変化

- 型エラーが今まで誰にも気づかれず残っていたのを見て、CI を入れる意味を実感した

## 技術的な学び

- `astro build` は型チェックをしない。CI では `astro sync` で `astro:content` の型を生成してから `tsc` を実行する必要がある

## 次回への引き継ぎ

- `pnpm format:check` は `Header.tsx` と `rehype-mermaid.ts` で失敗するので CI に入れていない。整形したら追加できる
- Cloudflare の自動デプロイは CI の結果を待たない。main へ直接 push すると CI が落ちてもデプロイされる
