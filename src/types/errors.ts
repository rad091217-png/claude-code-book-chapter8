/**
 * カスタムエラークラス定義
 */

/**
 * タスクが見つからない場合のエラー
 */
export class TaskNotFoundError extends Error {
  constructor(public taskId: number) {
    super(`タスク #${taskId} が見つかりません`);
    this.name = 'TaskNotFoundError';
  }
}

/**
 * バリデーションエラー
 */
export class ValidationError extends Error {
  constructor(
    message: string,
    public field: string,
    public value: unknown
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Git操作エラー
 */
export class GitOperationError extends Error {
  constructor(
    message: string,
    public cause?: Error
  ) {
    super(message);
    this.name = 'GitOperationError';
    if (cause) {
      this.stack = cause.stack;
    }
  }
}

/**
 * ストレージ操作エラー
 */
export class StorageError extends Error {
  constructor(
    message: string,
    public cause?: Error
  ) {
    super(message);
    this.name = 'StorageError';
    if (cause) {
      this.stack = cause.stack;
    }
  }
}
