# 開発ガイドライン (Development Guidelines)

## コーディング規約

### 命名規則

#### 変数・関数

```typescript
// ✅ 良い例
const taskList = loadTasks();
const isGitRepository = await gitService.isGitRepository();
function generateBranchName(taskId: number, title: string): string { }

// ❌ 悪い例
const data = load();
const flag = await git.check();
function gen(id: number, t: string): string { }
```

**原則**:
- 変数・プロパティ: camelCase、名詞または名詞句
- 関数・メソッド: camelCase、動詞で始める
- 定数: UPPER_SNAKE_CASE（例: `DEFAULT_STORAGE_DIR = '.task'`）
- Boolean変数: `is`、`has`、`should`、`can` で始める

#### クラス・インターフェース

```typescript
// クラス: PascalCase + 役割接尾辞
class TaskService { }
class GitService { }
class FileStorage { }

// インターフェース・型エイリアス: PascalCase（I接頭辞なし）
interface Task { }
interface CreateTaskInput { }
type TaskStatus = 'open' | 'in_progress' | 'completed' | 'archived';
type TaskPriority = 'high' | 'medium' | 'low';
```

---

### コードフォーマット

- **インデント**: 2スペース（Prettierで自動整形）
- **行の長さ**: 最大100文字
- **セミコロン**: あり（TypeScript標準）
- **引用符**: シングルクォート（`'`）

フォーマットはPrettierが自動適用するため、手動整形は不要です。

---

### コメント規約

**公開メソッド・クラスにはTSDocを記述**:

```typescript
/**
 * タスクのステータスを変更し、履歴を記録する
 *
 * @param id - 変更対象のタスクID
 * @param newStatus - 変更後のステータス
 * @returns 更新されたタスク
 * @throws {NotFoundError} 指定されたIDのタスクが存在しない場合
 */
changeStatus(id: number, newStatus: TaskStatus): Task { }
```

**インラインコメントは「なぜ」を説明する**:

```typescript
// ✅ 良い例: 理由を説明
// 書き込み前にバックアップを作成し、中断時のデータ損失を防ぐ
this.backupTasks();
fs.writeFileSync(this.tasksPath, JSON.stringify(data, null, 2));

// ❌ 悪い例: 何をしているか（コードを見れば分かる）
// バックアップを作成する
this.backupTasks();
```

---

### エラーハンドリング

**プロジェクト固有のカスタムエラークラスを使用**:

```typescript
// src/types/errors.ts
class TaskNotFoundError extends Error {
  constructor(public taskId: number) {
    super(`タスク #${taskId} が見つかりません`);
    this.name = 'TaskNotFoundError';
  }
}

class ValidationError extends Error {
  constructor(
    message: string,
    public field: string,
    public value: unknown
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

class GitOperationError extends Error {
  constructor(message: string, public cause?: Error) {
    super(message);
    this.name = 'GitOperationError';
  }
}
```

**CLIレイヤーでエラーをキャッチし、ユーザーフレンドリーなメッセージに変換**:

```typescript
// src/cli/commands/start.ts
try {
  const task = taskService.getTask(id);
  await gitService.createAndCheckoutBranch(branchName);
} catch (error) {
  if (error instanceof TaskNotFoundError) {
    console.error(`エラー: タスク #${id} が見つかりません`);
    process.exit(1);
  }
  if (error instanceof GitOperationError) {
    // Git失敗でもタスク操作は完了させる
    console.warn(`警告: ブランチ作成に失敗しました。タスクのステータスのみ更新します`);
  } else {
    // 予期しないエラーはログに記録して上位へ
    logger.error(error);
    throw error;
  }
}
```

---

### 型定義のルール

**`any` の使用禁止**:

```typescript
// ❌ 悪い例
function parseData(data: any): any { }

// ✅ 良い例
function parseTaskData(data: unknown): Task {
  if (!isValidTaskData(data)) {
    throw new ValidationError('無効なタスクデータ', 'data', data);
  }
  return data as Task;
}
```

**オプショナルフィールドには `?` を使用**（`| undefined` より簡潔）:

```typescript
interface Task {
  id: number;
  title: string;
  description?: string;    // ✅ オプショナル
  dueDate?: string;        // ✅ オプショナル
}
```

---

## Git運用ルール

### ブランチ戦略（Git Flow）

```
main（本番環境・安定版）
└── develop（開発統合ブランチ）
    ├── feature/[機能名]  ← 新機能開発
    ├── fix/[修正内容]    ← バグ修正
    └── refactor/[対象]  ← リファクタリング
```

**運用ルール**:
- `main`: タグでバージョン管理。直接コミット禁止
- `develop`: CIが自動テストを実行。直接コミット禁止
- `feature/*` / `fix/*`: `develop` から分岐し、PRでマージ
- **マージ方針**: `feature` → `develop` は squash merge、`develop` → `main` は merge commit

**TaskCLI専用ブランチ（Git連携機能で自動作成）**:
- `feature/task-{id}-{slug}`: `task start <id>` で自動生成

---

### コミットメッセージ規約（Conventional Commits）

**フォーマット**:
```
<type>(<scope>): <subject>

<body>（任意）

<footer>（任意）
```

**Type一覧**:
| Type | 用途 |
|------|------|
| `feat` | 新機能 |
| `fix` | バグ修正 |
| `docs` | ドキュメントのみの変更 |
| `style` | コードの動作に影響しないフォーマット変更 |
| `refactor` | バグ修正でも機能追加でもないリファクタリング |
| `test` | テストの追加・修正 |
| `chore` | ビルドツール・依存関係の更新 |

**例**:
```
feat(task): Gitブランチ自動作成機能を追加

task start <id> コマンド実行時に feature/task-{id}-{slug} ブランチを
自動生成してチェックアウトするようにした。

- GitService.generateBranchName() を実装
- simple-git でブランチ作成・切替を自動化
- Gitリポジトリが存在しない場合はスキップする

Closes #5
```

---

### プルリクエストプロセス

**作成前のチェックリスト**:
- [ ] 全テストがパスしている（`npm test`）
- [ ] Lintエラーがない（`npm run lint`）
- [ ] 型チェックがパスしている（`npm run typecheck`）
- [ ] PR単位が適切（1機能 = 1PR、変更行数300行以内推奨）

**PRテンプレート**（`.github/pull_request_template.md`）:

```markdown
## 変更の種類
- [ ] 新機能 (feat)
- [ ] バグ修正 (fix)
- [ ] リファクタリング (refactor)
- [ ] ドキュメント (docs)
- [ ] その他 (chore)

## 変更内容
### 何を変更したか
[簡潔な説明]

### なぜ変更したか
[背景・理由]

### どのように変更したか
- [変更点1]
- [変更点2]

## テスト
- [ ] ユニットテスト追加
- [ ] 統合テスト追加
- [ ] 手動テスト実施

## 関連Issue
Closes #[番号]

## レビューポイント
[特に見てほしい点]
```

---

## テスト戦略

### テストピラミッド

```
       /\
      /E2E\       少 (CLIコマンドの主要フロー検証)
     /------\
    / 統合   \     中 (add→start→done のフロー検証)
   /----------\
  / ユニット   \   多 (サービス・ストレージの各メソッド)
 /--------------\
```

**目標比率**: ユニット 70% / 統合 20% / E2E 10%

---

### カバレッジ目標

| 対象 | 目標カバレッジ |
|------|-------------|
| `src/services/` | 90%以上（ビジネスロジック） |
| `src/storage/` | 80%以上 |
| `src/cli/` | 60%以上（表示ロジックは除外可） |
| 全体 | 80%以上 |

**`vitest.config.ts` の設定**:
```typescript
export default {
  test: {
    coverage: {
      thresholds: {
        global: { branches: 80, functions: 80, lines: 80 },
        './src/services/': { branches: 90, functions: 90, lines: 90 },
      }
    }
  }
}
```

---

### テストの書き方（Given-When-Then）

```typescript
describe('TaskService', () => {
  describe('changeStatus', () => {
    it('正常なIDでステータスを変更できる', () => {
      // Given: 準備
      const storage = new MockFileStorage([{ id: 1, status: 'open', ... }]);
      const service = new TaskService(storage);

      // When: 実行
      const result = service.changeStatus(1, 'in_progress');

      // Then: 検証
      expect(result.status).toBe('in_progress');
      expect(result.statusHistory).toHaveLength(1);
      expect(result.statusHistory[0].from).toBe('open');
      expect(result.statusHistory[0].to).toBe('in_progress');
    });

    it('存在しないIDの場合TaskNotFoundErrorをスローする', () => {
      // Given
      const storage = new MockFileStorage([]);
      const service = new TaskService(storage);

      // When/Then
      expect(() => service.changeStatus(99, 'in_progress'))
        .toThrow(TaskNotFoundError);
    });
  });
});
```

---

### モック・スタブの方針

- **FileStorage**: 一時ディレクトリを使用（`/tmp/task-test-{timestamp}/`）。モックより実装に近い挙動で検証
- **simple-git（GitService）**: `vi.mock('simple-git')` でモック化
- **@octokit/rest（GitHubService）**: `vi.mock('@octokit/rest')` でモック化
- **ビジネスロジック（TaskService）**: モックせず実際の実装を使用

---

## コードレビュー基準

### レビューポイント

**機能性**:
- [ ] PRDの要件・受け入れ条件を満たしているか
- [ ] エッジケースが考慮されているか（存在しないID、空文字列、Gitなし環境など）
- [ ] エラーハンドリングが実装されているか

**可読性**:
- [ ] 命名が `src/types/` の型定義と一致しているか
- [ ] 複雑なロジックにコメントがあるか

**保守性**:
- [ ] `src/cli/` がデータレイヤーを直接参照していないか（依存方向の確認）
- [ ] 重複コードがないか

**セキュリティ**:
- [ ] ブランチ名生成でサニタイゼーションが行われているか
- [ ] GitHub Tokenがコードにハードコードされていないか

---

### レビューコメントの書き方

**優先度を明示**:
```markdown
[必須] GitService がデータレイヤーへ直接アクセスしています。FileStorage への依存は TaskService を通してください。

[推奨] ブランチ名の最大長チェックが抜けています。Git のブランチ名は255文字制限があります。

[提案] このメソッドは TaskService と GitService の2クラスで同一ロジックがあります。src/types/ に共通関数を抽出できそうです。

[質問] この条件分岐で `archived` ステータスを除外している理由は何でしょうか？
```

---

## 開発環境セットアップ

### 必要なツール

| ツール | バージョン | 確認方法 |
|--------|-----------|---------|
| Node.js | v18以上（推奨: v24.11.0） | `node --version` |
| npm | v8以上 | `npm --version` |
| Git | v2.x以上 | `git --version` |

### セットアップ手順

```bash
# 1. リポジトリのクローン
git clone <URL>
cd task-cli

# 2. 依存関係のインストール
npm install

# 3. ビルド確認
npm run build

# 4. テスト実行
npm test

# 5. ローカルでのCLI動作確認
npm link    # グローバルに `task` コマンドを登録
task --help
```

### npm スクリプト一覧

```bash
npm run build       # TypeScriptコンパイル
npm run dev         # tsx で直接実行（開発時）
npm test            # vitestでテスト実行
npm run test:watch  # ウォッチモード
npm run test:coverage # カバレッジ計測
npm run lint        # ESLint実行
npm run lint:fix    # ESLint自動修正
npm run format      # Prettier実行
npm run typecheck   # tsc --noEmit（型チェックのみ）
```

---

## 自動化（CI/CD）

### GitHub Actions（`.github/workflows/ci.yml`）

```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test -- --coverage
      - run: npm run build
```

### Pre-commit フック（Husky + lint-staged）

```bash
# .husky/pre-commit
npm run lint-staged
npm run typecheck
```

```json
// package.json
"lint-staged": {
  "*.{ts}": ["eslint --fix", "prettier --write"]
}
```

---

## 実装チェックリスト

実装完了前に確認:

### コード品質
- [ ] 命名が `docs/glossary.md` のユビキタス言語と一致している
- [ ] 関数が単一の責務を持っている（20行以内を目標）
- [ ] マジックナンバーを定数に置き換えた
- [ ] `any` 型を使用していない

### アーキテクチャ
- [ ] レイヤー間の依存方向（CLI → Service → Storage）を守っている
- [ ] `src/cli/` が `src/storage/` を直接参照していない

### セキュリティ
- [ ] ユーザー入力がCLIレイヤーで検証されている
- [ ] ブランチ名にサニタイゼーションが適用されている
- [ ] GitHub Tokenがコードにハードコードされていない

### テスト
- [ ] ユニットテストが追加されている
- [ ] 正常系・異常系の両方がカバーされている
- [ ] `npm test` がパスしている

### ドキュメント
- [ ] 公開メソッドにTSDocコメントがある
- [ ] 複雑なロジックにインラインコメント（「なぜ」）がある
