# リポジトリ構造定義書 (Repository Structure Document)

## プロジェクト構造

```
task-cli/
├── src/                        # ソースコード
│   ├── cli/                    # CLIレイヤー（コマンドパース・表示）
│   │   ├── index.ts            # エントリーポイント（Commander.js 登録）
│   │   ├── commands/           # サブコマンド実装
│   │   │   ├── add.ts
│   │   │   ├── list.ts
│   │   │   ├── show.ts
│   │   │   ├── start.ts
│   │   │   ├── done.ts
│   │   │   ├── delete.ts
│   │   │   └── search.ts
│   │   └── formatters/         # 表示フォーマット（テーブル・カラー）
│   │       ├── TaskFormatter.ts
│   │       └── ErrorFormatter.ts
│   ├── services/               # サービスレイヤー（ビジネスロジック）
│   │   ├── TaskService.ts      # タスクCRUD・ステータス管理
│   │   ├── GitService.ts       # Gitブランチ連携
│   │   └── GitHubService.ts    # GitHub API連携
│   ├── storage/                # データレイヤー（永続化）
│   │   └── FileStorage.ts      # JSONファイルの読み書き・バックアップ
│   └── types/                  # 型定義（共有）
│       ├── Task.ts             # Task・StatusChange・TaskStatus 等
│       └── Config.ts           # Config・GitHubConfig 等
├── tests/                      # テストコード
│   ├── unit/                   # ユニットテスト
│   │   ├── services/
│   │   │   ├── TaskService.test.ts
│   │   │   └── GitService.test.ts
│   │   └── storage/
│   │       └── FileStorage.test.ts
│   ├── integration/            # 統合テスト
│   │   └── task-lifecycle.test.ts
│   └── e2e/                    # E2Eテスト（CLI実行）
│       └── cli-commands.test.ts
├── docs/                       # プロジェクトドキュメント
│   ├── ideas/                  # アイデアメモ・壁打ち成果物
│   │   └── initial-requirements.md
│   ├── product-requirements.md
│   ├── functional-design.md
│   ├── architecture.md
│   ├── repository-structure.md （本ドキュメント）
│   ├── development-guidelines.md
│   └── glossary.md
├── .steering/                  # 作業単位のドキュメント（履歴保持）
│   └── [YYYYMMDD]-[task-name]/
│       ├── requirements.md
│       ├── design.md
│       └── tasklist.md
├── .claude/                    # Claude Code設定
│   ├── skills/                 # スキル定義
│   └── MEMORY.md               # メモリインデックス
├── package.json
├── package-lock.json
├── tsconfig.json
├── vitest.config.ts
├── .eslintrc.json
├── .prettierrc
├── .gitignore
└── README.md
```

---

## ディレクトリ詳細

### `src/cli/` （CLIレイヤー）

**役割**: ユーザーからの入力を受け取り、サービスレイヤーへ委譲し、結果を表示する

**配置ファイル**:
- `index.ts`: Commander.js を使ったルートコマンド定義と全サブコマンドの登録
- `commands/[subcommand].ts`: 各サブコマンド（add / list / show / start / done / delete / search）の実装
- `formatters/TaskFormatter.ts`: タスクのテーブル表示・カラー出力ロジック
- `formatters/ErrorFormatter.ts`: エラーメッセージのフォーマット

**命名規則**:
- コマンドファイル: 動詞のkebab-case（例: `add.ts`、`list.ts`）
- フォーマッタークラス: PascalCase + `Formatter` 接尾辞

**依存関係**:
- 依存可能: `src/services/`、`src/types/`
- 依存禁止: `src/storage/`（データレイヤーへの直接アクセス禁止）

**例**:
```
src/cli/
├── index.ts
├── commands/
│   ├── add.ts
│   ├── list.ts
│   ├── show.ts
│   ├── start.ts
│   ├── done.ts
│   ├── delete.ts
│   └── search.ts
└── formatters/
    ├── TaskFormatter.ts
    └── ErrorFormatter.ts
```

---

### `src/services/` （サービスレイヤー）

**役割**: ビジネスロジックを実装する。CLIからのリクエストを受け取り、データレイヤーと外部APIを操作する

**配置ファイル**:
- `TaskService.ts`: タスクのCRUD操作、ステータス変更（履歴自動記録）、フィルタリング・ソート・検索
- `GitService.ts`: Gitリポジトリ確認、ブランチ名生成・作成・切替
- `GitHubService.ts`: GitHub Issues取得・インポート、PR作成

**命名規則**:
- クラスファイル: PascalCase + `Service` 接尾辞

**依存関係**:
- 依存可能: `src/storage/`、`src/types/`、外部ライブラリ（simple-git、@octokit/rest）
- 依存禁止: `src/cli/`（上位レイヤーへの依存禁止）

**例**:
```
src/services/
├── TaskService.ts
├── GitService.ts
└── GitHubService.ts
```

---

### `src/storage/` （データレイヤー）

**役割**: タスクデータと設定をJSONファイルに永続化する。バックアップの作成・復元も担う

**配置ファイル**:
- `FileStorage.ts`: `.task/tasks.json` / `.task/config.json` の読み書き、バックアップ管理、ディレクトリ初期化

**命名規則**:
- クラスファイル: PascalCase + `Storage` 接尾辞

**依存関係**:
- 依存可能: `src/types/`、Node.js 標準ライブラリ（`fs`、`path`）
- 依存禁止: `src/cli/`、`src/services/`（上位レイヤーへの依存禁止）

**例**:
```
src/storage/
└── FileStorage.ts
```

---

### `src/types/` （型定義）

**役割**: 複数のレイヤーで共有するTypeScript型定義を集約する

**配置ファイル**:
- `Task.ts`: `Task`、`TaskStatus`、`TaskPriority`、`StatusChange`、`CreateTaskInput`、`UpdateTaskInput`、`ListOptions`
- `Config.ts`: `Config`、`GitHubConfig`

**命名規則**:
- ファイル名はエンティティ名のPascalCase

**依存関係**:
- 依存可能: なし（他のレイヤーへの依存禁止）
- すべてのレイヤーからimport可能

---

### `tests/` （テストコード）

#### `tests/unit/`

**役割**: 個々のクラス・関数の振る舞いを検証するユニットテスト

**構造**: `src/` と同じディレクトリ階層でテストファイルを配置

```
tests/unit/
├── services/
│   ├── TaskService.test.ts
│   └── GitService.test.ts    # simple-git をモック
└── storage/
    └── FileStorage.test.ts   # 一時ディレクトリを使用
```

**命名規則**: `[テスト対象クラス名].test.ts`

---

#### `tests/integration/`

**役割**: 複数のコンポーネントを組み合わせた統合テスト

```
tests/integration/
└── task-lifecycle.test.ts    # add → start → done の一連フロー
```

**命名規則**: `[機能シナリオ名].test.ts`（kebab-case）

---

#### `tests/e2e/`

**役割**: CLIコマンドを実際に実行し、stdout / stderrを検証するE2Eテスト

```
tests/e2e/
└── cli-commands.test.ts    # child_process.exec でCLIを実行
```

**テスト分離**: `.task-test/` ディレクトリを一時ストレージとして使用。テスト完了後に削除する

---

### `docs/` （ドキュメント）

**配置ドキュメント**:
- `ideas/`: 壁打ち・ブレスト成果物（自由形式）
- `product-requirements.md`: PRD
- `functional-design.md`: 機能設計書
- `architecture.md`: アーキテクチャ設計書
- `repository-structure.md`: 本ドキュメント
- `development-guidelines.md`: 開発ガイドライン
- `glossary.md`: 用語集

---

### `.steering/` （作業単位のドキュメント）

**役割**: 特定の開発作業における「今回何をするか」を定義。作業ごとに新規作成し、履歴として保持する

**構造**:
```
.steering/
└── 20250115-add-user-auth/
    ├── requirements.md   # 今回の要求内容
    ├── design.md         # 実装アプローチ
    └── tasklist.md       # タスクリストと進捗
```

**命名規則**: `YYYYMMDD-[タスク名kebab-case]`（例: `20250115-add-user-auth`）

---

## ファイル配置規則

### ソースファイル

| ファイル種別 | 配置先 | 命名規則 | 例 |
|------------|--------|---------|-----|
| CLIコマンド | `src/cli/commands/` | 動詞のkebab-case | `add.ts`、`list.ts` |
| 表示フォーマッター | `src/cli/formatters/` | PascalCase + Formatter | `TaskFormatter.ts` |
| サービスクラス | `src/services/` | PascalCase + Service | `TaskService.ts` |
| ストレージクラス | `src/storage/` | PascalCase + Storage | `FileStorage.ts` |
| 型定義 | `src/types/` | PascalCase（エンティティ名） | `Task.ts`、`Config.ts` |
| エントリーポイント | `src/cli/` | `index.ts` | `index.ts` |

### テストファイル

| テスト種別 | 配置先 | 命名規則 | 例 |
|-----------|--------|---------|-----|
| ユニットテスト | `tests/unit/[レイヤー]/` | `[クラス名].test.ts` | `TaskService.test.ts` |
| 統合テスト | `tests/integration/` | `[シナリオ名].test.ts` | `task-lifecycle.test.ts` |
| E2Eテスト | `tests/e2e/` | `[シナリオ名].test.ts` | `cli-commands.test.ts` |

### 設定ファイル（プロジェクトルート）

| ファイル種別 | 配置先 | ファイル名 |
|------------|--------|---------|
| TypeScript設定 | ルート | `tsconfig.json` |
| vitest設定 | ルート | `vitest.config.ts` |
| ESLint設定 | ルート | `.eslintrc.json` |
| Prettier設定 | ルート | `.prettierrc` |
| npm設定 | ルート | `package.json` |

---

## 命名規則

### ディレクトリ名

- **レイヤーディレクトリ**: 複数形・kebab-case（例: `services/`、`commands/`、`formatters/`）
- **機能サブディレクトリ（将来）**: 単数形・kebab-case（例: `task-management/`）

### ファイル名

- **クラスファイル**: PascalCase + 役割接尾辞（`Service`、`Storage`、`Formatter`）
- **コマンドファイル**: 動詞・kebab-case（`add.ts`、`list.ts`、`show.ts`）
- **型定義ファイル**: エンティティ名のPascalCase（`Task.ts`、`Config.ts`）

### クラス・変数

- **クラス名**: PascalCase
- **メソッド・変数名**: camelCase
- **定数**: UPPER_SNAKE_CASE（例: `DEFAULT_STORAGE_DIR = '.task'`）
- **型・インターフェース名**: PascalCase

---

## 依存関係のルール

### レイヤー間の依存（一方向のみ許可）

```
src/cli/（CLIレイヤー）
    ↓ OK
src/services/（サービスレイヤー）
    ↓ OK
src/storage/（データレイヤー）

src/types/ ← すべてのレイヤーから参照可能
```

**禁止される依存**:
- `src/storage/` → `src/services/` ❌
- `src/storage/` → `src/cli/` ❌
- `src/services/` → `src/cli/` ❌

### 循環依存の禁止

サービス間の循環依存が発生した場合は `src/types/` に共通インターフェースを抽出して解決する。

---

## スケーリング戦略

### 機能追加時の配置方針

| 規模 | 方針 | 例 |
|------|------|-----|
| 小規模（コマンド追加） | 既存 `commands/` にファイル追加 | `reopen.ts` を追加 |
| 中規模（サービス追加） | 既存 `services/` にファイル追加 | `ArchiveService.ts` を追加 |
| 大規模（チーム機能等） | `services/` 内にサブディレクトリを作成 | `services/team/` を作成 |

### ファイルサイズの目安

- **300行以下**: 推奨範囲
- **300〜500行**: リファクタリングを検討
- **500行以上**: 責務ごとにファイルを分割する

---

## 除外設定

### `.gitignore`

```
node_modules/
dist/
.task/           # ランタイムデータ（ユーザーごとに異なる）
*.log
.DS_Store
coverage/
```

**注意**: `.task/` をGit管理に含めてチームで共有する場合は `.gitignore` から除外するが、`GITHUB_TOKEN` 等の機密情報が含まれないことを確認すること

### `.prettierignore` / `.eslintignore`

```
dist/
node_modules/
coverage/
.steering/
```
