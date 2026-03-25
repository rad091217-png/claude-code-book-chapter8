# 機能設計書 (Functional Design Document)

## システム構成図

```mermaid
graph TB
    User[ユーザー]
    CLI[CLIレイヤー<br/>Commander.js]
    TaskService[TaskService<br/>タスクビジネスロジック]
    GitService[GitService<br/>Git連携]
    GitHubService[GitHubService<br/>GitHub API連携]
    Storage[FileStorage<br/>JSONファイル永続化]
    JSON[(.task/tasks.json)]
    Config[(.task/config.json)]

    User --> CLI
    CLI --> TaskService
    CLI --> GitService
    CLI --> GitHubService
    TaskService --> Storage
    GitService --> Storage
    Storage --> JSON
    Storage --> Config
```

---

## 技術スタック

| 分類 | 技術 | 選定理由 |
|------|------|----------|
| 言語 | TypeScript 5.x | 型安全性、IDE補完、大規模コードベースの保守性 |
| CLIフレームワーク | Commander.js | 学習コストが低い・機能十分・実績あり |
| Git操作 | simple-git | Node.jsからGitを操作する標準的なライブラリ |
| GitHub API | @octokit/rest | GitHubの公式Node.jsクライアント |
| ターミナル出力 | chalk + cli-table3 | カラー出力・テーブル表示 |
| ランタイム | Node.js v18+ | 安定版LTS、広く普及 |
| パッケージ管理 | npm | 標準的なNode.jsパッケージマネージャー |

---

## データモデル定義

### エンティティ: Task

```typescript
interface Task {
  id: number;                    // 自動採番の整数ID（1から始まる）
  title: string;                 // タスクタイトル（1-200文字）
  description?: string;          // 詳細説明（オプション、Markdown形式）
  status: TaskStatus;            // タスクのステータス
  priority: TaskPriority;        // 優先度
  dueDate?: string;              // 期限（ISO 8601形式: YYYY-MM-DD）
  branchName?: string;           // 関連Gitブランチ名
  gitHubIssueNumber?: number;    // 紐付いたGitHub Issue番号（オプション）
  createdAt: string;             // 作成日時（ISO 8601形式）
  updatedAt: string;             // 更新日時（ISO 8601形式）
  statusHistory: StatusChange[]; // ステータス変更履歴
}

type TaskStatus = 'open' | 'in_progress' | 'completed' | 'archived';
type TaskPriority = 'high' | 'medium' | 'low';

interface StatusChange {
  from: TaskStatus;
  to: TaskStatus;
  changedAt: string;  // ISO 8601形式
}
```

**制約**:
- `id` は1から始まる整数の連番（削除しても番号は再利用しない）
- `title` は1文字以上200文字以内
- `status` の初期値は `open`
- `priority` の初期値は `medium`
- `statusHistory` は変更のたびに追記される（削除しない）

---

### エンティティ: Config

```typescript
interface Config {
  version: string;          // 設定ファイルのバージョン（例: "1.0"）
  github?: GitHubConfig;    // GitHub連携設定（オプション）
  nextId: number;           // 次のタスクIDのカウンター
}

interface GitHubConfig {
  owner: string;   // GitHubユーザー名またはOrg名
  repo: string;    // リポジトリ名
  // トークンは環境変数 GITHUB_TOKEN から取得（設定ファイルには保存しない）
}
```

---

### ER図

```mermaid
erDiagram
    TASK ||--o{ STATUS_CHANGE : has
    TASK {
        int id PK
        string title
        string description
        string status
        string priority
        string dueDate
        string branchName
        int gitHubIssueNumber
        string createdAt
        string updatedAt
    }
    STATUS_CHANGE {
        string from
        string to
        string changedAt
    }
```

---

## コンポーネント設計

### CLIレイヤー（`src/cli/`）

**責務**:
- コマンドライン引数のパースとルーティング
- 入力値のバリデーション
- 結果のフォーマットと表示
- エラーメッセージの表示

**インターフェース**:
```typescript
// src/cli/index.ts - エントリーポイント
// Commander.jsで各サブコマンドを登録する

// 各コマンドファイル例
// src/cli/commands/add.ts
// src/cli/commands/list.ts
// src/cli/commands/start.ts
// src/cli/commands/done.ts
// src/cli/commands/delete.ts
// src/cli/commands/show.ts
// src/cli/commands/search.ts
```

**依存関係**: TaskService、GitService、GitHubService

---

### TaskService（`src/services/TaskService.ts`）

**責務**:
- タスクのCRUD操作
- ステータス変更と履歴記録
- フィルタリング・ソート・検索ロジック

**インターフェース**:
```typescript
class TaskService {
  constructor(private storage: FileStorage) {}

  // タスク作成
  createTask(data: CreateTaskInput): Task;

  // タスク一覧取得（フィルタリング・ソート対応）
  listTasks(options?: ListOptions): Task[];

  // タスク詳細取得
  getTask(id: number): Task;

  // タスク更新
  updateTask(id: number, data: UpdateTaskInput): Task;

  // ステータス変更（履歴自動記録）
  changeStatus(id: number, newStatus: TaskStatus): Task;

  // タスク削除
  deleteTask(id: number): void;

  // タイトル・説明文の全文検索
  searchTasks(keyword: string): Task[];
}

interface CreateTaskInput {
  title: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string;
}

interface UpdateTaskInput {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string;
  branchName?: string;
}

interface ListOptions {
  status?: TaskStatus;
  priority?: TaskPriority;
  sortBy?: 'priority' | 'created_at' | 'updated_at' | 'due_date';
  sortOrder?: 'asc' | 'desc';
}
```

**依存関係**: FileStorage

---

### GitService（`src/services/GitService.ts`）

**責務**:
- Gitリポジトリの存在確認
- タスクに対応するブランチの自動作成・切替
- ブランチ名の生成

**インターフェース**:
```typescript
class GitService {
  // Gitリポジトリが存在するか確認
  isGitRepository(): Promise<boolean>;

  // タスクIDとタイトルからブランチ名を生成
  generateBranchName(taskId: number, title: string): string;
  // 例: "feature/task-1-user-authentication"

  // ブランチを作成してチェックアウト
  createAndCheckoutBranch(branchName: string): Promise<void>;

  // 現在のブランチ名を取得
  getCurrentBranch(): Promise<string>;
}
```

**ブランチ名生成ルール**:
- フォーマット: `feature/task-{id}-{slug}`
- slug生成: タイトルを小文字化 → スペースをハイフンに変換 → 英数字とハイフン以外を除去 → 最大40文字
- 例: "ユーザー認証機能" → `feature/task-1-task` (非ASCII文字はスキップ)
- 例: "Add login endpoint" → `feature/task-2-add-login-endpoint`

**依存関係**: simple-git

---

### GitHubService（`src/services/GitHubService.ts`）

**責務**:
- GitHub Issues とのタスク同期
- PRの自動作成
- 認証トークン管理

**インターフェース**:
```typescript
class GitHubService {
  constructor(private config: GitHubConfig) {}

  // GitHub Issues を全件取得
  fetchIssues(): Promise<GitHubIssue[]>;

  // Issueをローカルタスクとして変換
  importIssue(issue: GitHubIssue): CreateTaskInput;

  // PRを作成
  createPullRequest(options: CreatePROptions): Promise<string>;  // PR URL
}

interface CreatePROptions {
  title: string;      // 例: "[#1] ユーザー認証機能の実装"
  body: string;
  head: string;       // feature branch
  base: string;       // 例: "main"
}
```

**依存関係**: @octokit/rest、Config

---

### FileStorage（`src/storage/FileStorage.ts`）

**責務**:
- タスクデータのJSONファイルへの読み書き
- バックアップの作成と復元
- データディレクトリの初期化

**インターフェース**:
```typescript
class FileStorage {
  constructor(private baseDir: string = '.task') {}

  // ストレージを初期化（ディレクトリ・ファイル作成）
  initialize(): void;

  // タスクデータを読み込む
  loadTasks(): Task[];

  // タスクデータを保存（書き込み前にバックアップ作成）
  saveTasks(tasks: Task[]): void;

  // 設定を読み込む
  loadConfig(): Config;

  // 設定を保存
  saveConfig(config: Config): void;

  // バックアップから復元
  restoreFromBackup(): void;
}
```

**依存関係**: Node.js fs/path モジュール

---

## ユースケース図

### UC1: タスクの作成（`task add`）

```mermaid
sequenceDiagram
    participant User
    participant CLI
    participant TaskService
    participant FileStorage

    User->>CLI: task add "ユーザー認証機能の実装" --priority high
    CLI->>CLI: 入力バリデーション（タイトル1-200文字）
    CLI->>TaskService: createTask({title, priority})
    TaskService->>FileStorage: loadTasks()
    FileStorage-->>TaskService: tasks[]
    TaskService->>TaskService: IDを採番、タスクオブジェクト生成
    TaskService->>FileStorage: saveTasks(tasks)（書き込み前にバックアップ）
    FileStorage-->>TaskService: 保存完了
    TaskService-->>CLI: 作成されたTask
    CLI-->>User: ✅ タスクを作成しました (ID: 1)
```

---

### UC2: タスク開始とブランチ作成（`task start`）

```mermaid
sequenceDiagram
    participant User
    participant CLI
    participant TaskService
    participant GitService
    participant FileStorage

    User->>CLI: task start 1
    CLI->>TaskService: getTask(1)
    TaskService->>FileStorage: loadTasks()
    FileStorage-->>TaskService: tasks[]
    TaskService-->>CLI: Task(id=1)
    CLI->>GitService: isGitRepository()
    alt Gitリポジトリあり
        GitService-->>CLI: true
        CLI->>GitService: generateBranchName(1, title)
        GitService-->>CLI: "feature/task-1-user-authentication"
        CLI->>GitService: createAndCheckoutBranch(branchName)
        GitService-->>CLI: 完了
        CLI->>TaskService: updateTask(1, {branchName})
        CLI->>TaskService: changeStatus(1, 'in_progress')
        TaskService->>FileStorage: saveTasks(tasks)
        FileStorage-->>TaskService: 保存完了
        CLI-->>User: ✅ ブランチ feature/task-1-user-authentication を作成しました\n   タスク #1 を作業中に変更しました
    else Gitリポジトリなし
        GitService-->>CLI: false
        CLI->>TaskService: changeStatus(1, 'in_progress')
        TaskService->>FileStorage: saveTasks(tasks)
        CLI-->>User: ⚠️ Gitリポジトリが見つかりません（ブランチ作成をスキップ）\n   タスク #1 を作業中に変更しました
    end
```

---

### UC3: タスク完了とPR作成（`task done`）

```mermaid
sequenceDiagram
    participant User
    participant CLI
    participant TaskService
    participant GitHubService
    participant FileStorage

    User->>CLI: task done 1 --auto-pr
    CLI->>TaskService: getTask(1)
    TaskService-->>CLI: Task(id=1, branchName=...)
    CLI->>CLI: 確認プロンプト表示
    User->>CLI: y（確認）
    CLI->>TaskService: changeStatus(1, 'completed')
    TaskService->>FileStorage: saveTasks(tasks)
    FileStorage-->>TaskService: 保存完了
    CLI->>GitHubService: createPullRequest({title, head, base})
    GitHubService-->>CLI: PR URL
    CLI-->>User: ✅ タスク #1 を完了しました\n   PR を作成しました: https://github.com/...
```

---

## タスクステータス遷移図

```mermaid
stateDiagram-v2
    [*] --> open: task add
    open --> in_progress: task start
    in_progress --> completed: task done
    completed --> open: task reopen（P1）
    open --> archived: task archive（P1）
    in_progress --> archived: task archive（P1）
    completed --> archived: task archive（P1）
    archived --> [*]
```

---

## UI設計（CLIターミナル表示）

### `task list` の表示形式

```
ID   ステータス     タイトル                         ブランチ                              期限
──────────────────────────────────────────────────────────────────────────────────────
1    🔵 作業中      ユーザー認証機能の実装           feature/task-1-user-authentication   2025-02-01
2    ⚪ 未着手      データエクスポート機能           -                                     -
3    ✅ 完了        初期セットアップ                 feature/task-3-initial-setup          -
```

### カラーコーディング

**ステータスの色分け**:
- `open`（未着手）: 白（デフォルト）
- `in_progress`（作業中）: 青
- `completed`（完了）: 緑
- `archived`（アーカイブ）: グレー

**優先度の色分け**:
- `high`（高）: 赤
- `medium`（中）: 黄
- `low`（低）: 青

**期限の強調表示**:
- 期限超過: 赤 + 太字
- 期限まで3日以内: 黄
- それ以外: デフォルト

### `task show <id>` の表示形式

```
タスク #1 - ユーザー認証機能の実装
─────────────────────────────────────────
ステータス  : 🔵 作業中 (in_progress)
優先度      : 🔴 高 (high)
ブランチ    : feature/task-1-user-authentication
期限        : 2025-02-01
作成日時    : 2025-01-10 09:00:00
更新日時    : 2025-01-12 14:30:00

説明:
  JWTベースの認証システムを実装する。
  ログイン・ログアウト・トークンリフレッシュに対応。

ステータス履歴:
  2025-01-10 09:00 open → in_progress
```

---

## ファイル構造

### データ保存場所

```
.task/
├── tasks.json       # タスクデータ（メイン）
├── tasks.json.bak   # 直前の自動バックアップ
├── config.json      # 設定データ
└── error.log        # エラーログ
```

### `tasks.json` のデータ形式

```json
{
  "version": "1.0",
  "nextId": 4,
  "tasks": [
    {
      "id": 1,
      "title": "ユーザー認証機能の実装",
      "description": "JWTベースの認証システムを実装する。",
      "status": "in_progress",
      "priority": "high",
      "dueDate": "2025-02-01",
      "branchName": "feature/task-1-user-authentication",
      "gitHubIssueNumber": null,
      "createdAt": "2025-01-10T09:00:00.000Z",
      "updatedAt": "2025-01-12T14:30:00.000Z",
      "statusHistory": [
        {
          "from": "open",
          "to": "in_progress",
          "changedAt": "2025-01-10T09:00:00.000Z"
        }
      ]
    }
  ]
}
```

### `config.json` のデータ形式

```json
{
  "version": "1.0",
  "nextId": 4,
  "github": {
    "owner": "myusername",
    "repo": "myproject"
  }
}
```

---

## パフォーマンス最適化

- **同期ファイルI/O**: タスク数1,000件未満では `fs.readFileSync` / `fs.writeFileSync` を使用し、非同期オーバーヘッドを排除して100ms以内の応答を実現
- **インメモリフィルタリング**: 全件ロード後にJavaScriptでフィルタリング・ソート（1,000件以内では十分な速度）
- **起動時間短縮**: 必要なモジュールのみimportし、未使用のGitHub API接続は遅延初期化

---

## セキュリティ考慮事項

- **GitHub Token**: `GITHUB_TOKEN` 環境変数から取得。`config.json` には保存しない。`task init` 実行時に `.gitignore` への `.task/` 追加を推奨メッセージで案内する
- **入力バリデーション**: タイトル・説明文はCLIレイヤーで文字数チェック。パスインジェクション対策としてブランチ名から特殊文字を除去する
- **ファイルパーミッション**: `config.json` 作成時に `chmod 600` を適用

---

## エラーハンドリング

### エラーの分類

| エラー種別 | 処理 | ユーザーへの表示例 |
|-----------|------|-----------------|
| 入力バリデーションエラー | 処理中断、usage表示 | `エラー: タイトルは1-200文字で入力してください` |
| タスクが見つからない | 処理中断 | `エラー: タスク #99 が見つかりません` |
| ファイル読み込みエラー | バックアップから復元を試みる | `警告: データファイルを読み込めません。バックアップから復元します` |
| Git操作エラー | タスク操作のみ実行（ブランチ操作スキップ） | `警告: ブランチの作成に失敗しました: [詳細]。タスクのステータスのみ更新しました` |
| GitHub API エラー | 処理中断、リトライ案内 | `エラー: GitHub APIに接続できません (401 Unauthorized)。GITHUB_TOKEN を確認してください` |
| タイムアウト | 処理中断 | `エラー: GitHub APIのタイムアウト（5秒）。ネットワーク接続を確認してください` |
| 予期しないエラー | `.task/error.log` に記録 + 処理中断 | `予期しないエラーが発生しました。詳細: .task/error.log` |

---

## テスト戦略

### ユニットテスト（`src/__tests__/unit/`）

- `TaskService` の各メソッド（CRUD・フィルタリング・検索）
- `GitService.generateBranchName()` のブランチ名生成ロジック
- `FileStorage` のバックアップ・復元ロジック
- ステータス遷移の正常系・異常系

### 統合テスト（`src/__tests__/integration/`）

- `task add` → `task start` → `task done` の一連のフロー
- `FileStorage` を使ったデータの永続化確認
- エラーケースのフロー確認（存在しないタスクIDへの操作）

### E2Eテスト（`src/__tests__/e2e/`）

- CLIコマンドを実際に実行してstdout/stderrを検証
- テスト用の一時ディレクトリ（`.task-test/`）を使用して本番データと分離
