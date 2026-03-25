/**
 * タスク管理システムの型定義
 */

/**
 * タスクのステータス
 */
export type TaskStatus = 'open' | 'in_progress' | 'completed' | 'archived';

/**
 * タスクの優先度（MVP後に追加予定）
 */
export type TaskPriority = 'high' | 'medium' | 'low';

/**
 * タスクエンティティ
 */
export interface Task {
  /** タスクID（自動採番） */
  id: number;

  /** タスクタイトル */
  title: string;

  /** タスク説明（オプショナル） */
  description?: string;

  /** タスクステータス */
  status: TaskStatus;

  /** 関連ブランチ名（Git連携時に設定） */
  branchName?: string;

  /** 作成日時 */
  createdAt: Date;

  /** 更新日時 */
  updatedAt: Date;

  /** ステータス変更履歴 */
  statusHistory: StatusChange[];
}

/**
 * ステータス変更履歴
 */
export interface StatusChange {
  /** 変更前ステータス */
  from: TaskStatus;

  /** 変更後ステータス */
  to: TaskStatus;

  /** 変更日時 */
  changedAt: Date;
}

/**
 * タスク作成時の入力データ
 */
export interface CreateTaskInput {
  /** タスクタイトル */
  title: string;

  /** タスク説明（オプショナル） */
  description?: string;
}

/**
 * タスク更新時の入力データ
 */
export interface UpdateTaskInput {
  /** タスクタイトル */
  title?: string;

  /** タスク説明 */
  description?: string;

  /** タスクステータス */
  status?: TaskStatus;

  /** 関連ブランチ名 */
  branchName?: string;
}

/**
 * タスクリスト取得時のオプション
 */
export interface ListOptions {
  /** ステータスフィルター */
  status?: TaskStatus;

  /** 全件表示フラグ（デフォルト50件制限を解除） */
  all?: boolean;

  /** 表示件数制限（デフォルト: 50） */
  limit?: number;
}
