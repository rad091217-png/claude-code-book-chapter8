# プロジェクト用語集 (Glossary)

## 概要

このドキュメントは、TaskCLI プロジェクト内で使用される用語の定義を管理します。
コードの命名・ドキュメント・チーム会話で一貫した用語を使用するためのユビキタス言語として機能します。

**更新日**: 2026-03-24

---

## ドメイン用語

### タスク (Task)

**定義**: ユーザーが完了すべき作業の単位。TaskCLI が管理する中心的なエンティティ。

**説明**: タスクはID・タイトル・ステータス・優先度・期限・関連ブランチを持つ。
ステータスの変更履歴（StatusHistory）を自動記録し、追跡可能な状態を保つ。

**関連用語**:
- [タスクステータス](#タスクステータス-task-status): タスクの進行状態
- [タスクID](#タスクid-task-id): タスクを識別する番号
- [タスクライフサイクル](#タスクライフサイクル-task-lifecycle): タスクの開始から完了まで

**使用例**:
- `task add "ユーザー認証機能の実装"` でタスクを作成する
- `task list` でタスクの一覧を確認する

**データモデル**: `src/types/Task.ts`

**英語表記**: Task

---

### タスクID (Task ID)

**定義**: 各タスクに付与される一意の整数識別子。1 から始まる自動採番。

**説明**: タスクを削除しても番号は再利用しない。欠番が生じることで、
削除済みタスクへの誤った参照を防止する。

**関連用語**: [タスク](#タスク-task)

**使用例**:
- `task show 1` でID=1のタスクを表示する
- `task start 3` でID=3のタスクを開始する

**英語表記**: Task ID

---

### タスクステータス (Task Status)

**定義**: タスクの進行状態を示す4段階の列挙型。

**取りうる値**:

| ステータス | 意味 | 初期設定 | 遷移方法 |
|----------|------|---------|---------|
| `open` | 未着手・受付済み | タスク作成時の初期値 | `task start <id>` |
| `in_progress` | 作業中 | `task start` で設定 | `task done <id>` |
| `completed` | 完了 | `task done` で設定 | - |
| `archived` | アーカイブ（非表示） | 手動設定 | - |

**状態遷移図**:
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

**実装**: `src/types/Task.ts` の `TaskStatus` 型

**英語表記**: Task Status

---

### タスク優先度 (Task Priority)

**定義**: タスクの重要度・緊急度を示す3段階の指標。

**取りうる値**:

| 優先度 | 意味 | 表示色 | 使用場面 |
|--------|------|--------|---------|
| `high` | 高優先度 | 赤 | 期限が迫っている、他をブロックしている |
| `medium` | 中優先度（デフォルト） | 黄 | 通常の作業 |
| `low` | 低優先度 | 青 | 時間があれば対応 |

**使用例**:
```bash
task add "緊急バグ修正" --priority high --due 2025-01-20
task list --sort priority
```

**実装**: `src/types/Task.ts` の `TaskPriority` 型

**英語表記**: Task Priority

---

### タスクライフサイクル (Task Lifecycle)

**定義**: タスクの作成から完了・アーカイブまでの一連のフロー。

**説明**: TaskCLI が提供する標準的なライフサイクル:

```
task add → task start → (コーディング) → task done → (PR作成・マージ)
 ↓             ↓                            ↓
open       in_progress                  completed
          + ブランチ自動作成           (+ PR自動作成オプション)
```

**関連用語**: [タスクステータス](#タスクステータス-task-status)

**英語表記**: Task Lifecycle

---

### ステータス変更履歴 (Status History)

**定義**: タスクのステータスが変更された記録のリスト。変更日時・変更前・変更後を保持する。

**説明**: ステータスが変わるたびに自動的に追記される。削除はされない。
タスクがいつ誰によって開始・完了されたかの追跡に使用する。

**データモデル**: `src/types/Task.ts` の `StatusChange` インターフェース

**英語表記**: Status History

---

### Gitブランチ連携 (Git Branch Integration)

**定義**: `task start <id>` 実行時にGitブランチを自動作成・切替し、タスクとブランチを1対1で紐付ける機能。

**ブランチ名フォーマット**: `feature/task-{id}-{slug}`

**slug生成ルール**:
- タスクタイトルを小文字化
- スペースをハイフンに変換
- 英数字とハイフン以外を除去
- 最大40文字に切り詰め

**使用例**:
```bash
task start 1
# → feature/task-1-user-authentication ブランチを作成してチェックアウト
```

**関連用語**: [タスクステータス](#タスクステータス-task-status)

**英語表記**: Git Branch Integration

---

## 技術用語

### Commander.js

**定義**: Node.js 向けのCLIコマンドパース・ルーティングライブラリ。

**本プロジェクトでの用途**: `src/cli/index.ts` でサブコマンド（add / list / start / done 等）を定義・管理するために使用。

**バージョン**: ^11.0.0

**選定理由**: 学習コストが低く、機能が十分。npmダウンロード数トップクラスで実績あり。

**設定ファイル**: `src/cli/index.ts`

---

### simple-git

**定義**: Node.js からGit操作を行うためのラッパーライブラリ。

**本プロジェクトでの用途**: `GitService` 内でブランチ作成・切替、現在のブランチ名取得に使用。

**バージョン**: ^3.22.0

**実装箇所**: `src/services/GitService.ts`

---

### vitest

**定義**: Viteベースの高速なJavaScript/TypeScriptテストフレームワーク。

**本プロジェクトでの用途**: ユニットテスト・統合テスト・E2Eテストの実行。カバレッジ計測。

**バージョン**: ^1.0.0

**設定ファイル**: `vitest.config.ts`

---

### FileStorage

**定義**: タスクデータ（`.task/tasks.json`）と設定（`.task/config.json`）を JSON ファイルに読み書きするデータレイヤーのクラス。

**本プロジェクトでの用途**: TaskService から呼び出され、タスクデータの永続化・バックアップ・復元を担う。

**実装箇所**: `src/storage/FileStorage.ts`

**関連用語**: [タスクデータファイル](#タスクデータファイル-task-data-file)

---

### タスクデータファイル (Task Data File)

**定義**: タスクデータを保存するJSONファイル。プロジェクトルートの `.task/tasks.json` に配置される。

**関連ファイル**:
- `.task/tasks.json`: タスクデータ（メイン）
- `.task/tasks.json.bak`: 直前の自動バックアップ
- `.task/config.json`: GitHub設定等

**ビジネスルール**: 書き込み前に必ずバックアップを作成する

**英語表記**: Task Data File

---

## 略語・頭字語

### CLI

**正式名称**: Command Line Interface

**意味**: コマンドラインから操作するインターフェース

**本プロジェクトでの使用**: TaskCLI のメインインターフェース。ユーザーは `task add "タスク"` のようなコマンドでタスクを操作する。

**実装**: `src/cli/` ディレクトリ

---

### PRD

**正式名称**: Product Requirements Document

**意味**: プロダクト要求定義書。プロダクトが解決する課題・ターゲットユーザー・機能要件・成功指標を定義するドキュメント。

**本プロジェクトでの使用**: `docs/product-requirements.md`

---

### MVP

**正式名称**: Minimum Viable Product

**意味**: 最小限の機能を持つ実用的なプロダクト。TaskCLI では P0 優先度の機能がMVPに相当する。

**本プロジェクトでのMVP機能**: タスクCRUD・ステータス管理・Gitブランチ連携・JSONデータ永続化

---

### PR

**正式名称**: Pull Request

**意味**: GitHubでの変更マージリクエスト。TaskCLI では `task done --auto-pr` で自動作成できる。

---

### P0 / P1 / P2

**意味**: 機能の優先度分類

| 記号 | 意味 |
|------|------|
| P0 | 必須（MVPに含める。これがないと成立しない） |
| P1 | 重要（MVP後すぐに追加すべき機能） |
| P2 | できれば（将来的に追加を検討） |

**本プロジェクトでの使用**: `docs/product-requirements.md` の機能要件セクション

---

## アーキテクチャ用語

### レイヤードアーキテクチャ (Layered Architecture)

**定義**: システムを役割ごとに複数の層に分割し、上位層から下位層への一方向依存のみ許可する設計パターン。

**本プロジェクトでの適用**:

```
src/cli/（CLIレイヤー）
    ↓
src/services/（サービスレイヤー）
    ↓
src/storage/（データレイヤー）

src/types/ ← すべてのレイヤーから参照可能
```

**依存ルール**:
- ✅ `cli/` → `services/`
- ✅ `services/` → `storage/`
- ❌ `cli/` → `storage/`（直接アクセス禁止）
- ❌ `services/` → `cli/`（逆方向禁止）

**参考ドキュメント**: `docs/architecture.md`

---

### スペック駆動開発 (Spec-Driven Development)

**定義**: ドキュメント（スペック）を先に整備してから実装を行う開発アプローチ。本プロジェクトが採用している開発プロセス。

**フロー**:
1. `docs/` に永続ドキュメント（PRD・機能設計書等）を作成
2. `.steering/` に作業単位のドキュメントを作成
3. `tasklist.md` に従って実装・進捗を更新
4. テストと動作確認

**関連用語**: [ステアリングファイル](#ステアリングファイル-steering-file)

---

### ステアリングファイル (Steering File)

**定義**: 特定の開発作業における「今回何をするか」を定義する作業単位のドキュメント群。`.steering/` ディレクトリに配置される。

**構造**:
```
.steering/
└── 20250115-add-user-auth/
    ├── requirements.md   # 今回の要求内容
    ├── design.md         # 実装アプローチ
    └── tasklist.md       # タスクリストと進捗
```

**命名規則**: `YYYYMMDD-[タスク名kebab-case]`（例: `20250115-add-user-auth`）

**永続ドキュメントとの違い**: `docs/` の永続ドキュメントは「何を作るか」のスペックを定義し、変更が少ない。ステアリングファイルは「今回何をするか」の作業計画で、作業ごとに新規作成する。

---

## ステータス・状態

### タスクステータス遷移表

| 現在のステータス | 実行コマンド | 次のステータス | 副作用 |
|---------------|------------|-------------|--------|
| `open` | `task start <id>` | `in_progress` | Gitブランチを自動作成 |
| `in_progress` | `task done <id>` | `completed` | PR自動作成（オプション） |
| `completed` | `task reopen <id>`（P1） | `open` | - |
| `open` / `in_progress` / `completed` | `task archive <id>`（P1） | `archived` | `task list` から非表示 |

---

## エラー・例外

### TaskNotFoundError

**クラス名**: `TaskNotFoundError`

**継承元**: `Error`

**発生条件**: 指定されたIDのタスクが `.task/tasks.json` に存在しない場合

**エラーメッセージフォーマット**: `タスク #${taskId} が見つかりません`

**対処方法**:
- ユーザー: `task list` で正しいIDを確認する
- 開発者: タスクが削除済みでないかを確認する

**ログレベル**: なし（ユーザーへのエラーメッセージとして表示）

**実装箇所**: `src/types/Task.ts`（将来的に `src/errors/` に分離）

---

### ValidationError

**クラス名**: `ValidationError`

**継承元**: `Error`

**発生条件**: ユーザー入力がビジネスルールに違反した場合（タイトル文字数超過・無効な優先度値・不正な日付形式など）

**エラーメッセージフォーマット**: `[具体的な問題と解決策]`

**対処方法**:
- ユーザー: エラーメッセージに従って入力を修正する
- 開発者: CLIレイヤーのバリデーションロジックを確認する

**ログレベル**: なし（ユーザー入力起因のため、ログ不要）

---

### GitOperationError

**クラス名**: `GitOperationError`

**継承元**: `Error`

**発生条件**: Gitコマンドの実行に失敗した場合（ブランチ作成失敗・リポジトリなし環境など）

**対処方法**:
- ユーザー: エラーメッセージを確認し、Gitの状態を確認する
- 開発者: `GitService` の操作前に `isGitRepository()` を呼んでいるか確認する

**ビジネスルール**: Git操作が失敗した場合でも、タスクのステータス変更はロールバックしない。警告を表示してタスク操作のみ継続する。

---

## 索引

### あ行
- [アーキテクチャ（レイヤードアーキテクチャ）](#レイヤードアーキテクチャ-layered-architecture) - アーキテクチャ用語

### か行
- [ガイドライン（開発ガイドライン）](#開発ガイドライン) - docs/development-guidelines.md 参照

### さ行
- [ステアリングファイル](#ステアリングファイル-steering-file) - アーキテクチャ用語
- [ステータス変更履歴](#ステータス変更履歴-status-history) - ドメイン用語
- [スペック駆動開発](#スペック駆動開発-spec-driven-development) - アーキテクチャ用語

### た行
- [タスク](#タスク-task) - ドメイン用語
- [タスクID](#タスクid-task-id) - ドメイン用語
- [タスクステータス](#タスクステータス-task-status) - ドメイン用語
- [タスクデータファイル](#タスクデータファイル-task-data-file) - 技術用語
- [タスク優先度](#タスク優先度-task-priority) - ドメイン用語
- [タスクライフサイクル](#タスクライフサイクル-task-lifecycle) - ドメイン用語

### は行
- [ブランチ連携（Gitブランチ連携）](#gitブランチ連携-git-branch-integration) - ドメイン用語

### A-Z
- [CLI](#cli) - 略語
- [FileStorage](#filestorage) - 技術用語
- [GitOperationError](#gitoperationerror) - エラー
- [MVP](#mvp) - 略語
- [P0 / P1 / P2](#p0--p1--p2) - 略語
- [PR](#pr) - 略語
- [PRD](#prd) - 略語
- [TaskNotFoundError](#tasknotfounderror) - エラー
- [ValidationError](#validationerror) - エラー
- [vitest](#vitest) - 技術用語
