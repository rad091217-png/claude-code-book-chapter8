/**
 * エラーメッセージのフォーマッター
 */

import chalk from 'chalk';
import {
  TaskNotFoundError,
  ValidationError,
  GitOperationError,
  StorageError,
} from '../../types/errors.js';

/**
 * エラーフォーマッタークラス
 * エラーメッセージをユーザーフレンドリーな形式で表示する
 */
export class ErrorFormatter {
  /**
   * エラーをフォーマットして表示する
   */
  static formatError(error: Error): string {
    if (error instanceof TaskNotFoundError) {
      return this.formatTaskNotFoundError(error);
    }

    if (error instanceof ValidationError) {
      return this.formatValidationError(error);
    }

    if (error instanceof GitOperationError) {
      return this.formatGitOperationError(error);
    }

    if (error instanceof StorageError) {
      return this.formatStorageError(error);
    }

    // 予期しないエラー
    return this.formatUnknownError(error);
  }

  /**
   * タスク未発見エラーをフォーマットする
   */
  private static formatTaskNotFoundError(error: TaskNotFoundError): string {
    return [
      chalk.red.bold('エラー: タスクが見つかりません'),
      '',
      chalk.red(`タスク #${error.taskId} は存在しません。`),
      '',
      chalk.dim('解決方法:'),
      chalk.dim('• タスク一覧を確認してください: ') + chalk.blue('task list'),
      chalk.dim('• 正しいタスクIDを指定してください'),
    ].join('\n');
  }

  /**
   * バリデーションエラーをフォーマットする
   */
  private static formatValidationError(error: ValidationError): string {
    const lines = [chalk.red.bold('入力エラー'), '', chalk.red(error.message)];

    // フィールド固有のヘルプメッセージ
    if (error.field === 'title') {
      lines.push('');
      lines.push(chalk.dim('タイトルの要件:'));
      lines.push(chalk.dim('• 空文字ではないこと'));
      lines.push(chalk.dim('• 200文字以内であること'));
    } else if (error.field === 'id') {
      lines.push('');
      lines.push(chalk.dim('タスクIDの要件:'));
      lines.push(chalk.dim('• 正の整数であること'));
      lines.push(chalk.dim('例: 1, 2, 3'));
    }

    return lines.join('\n');
  }

  /**
   * Git操作エラーをフォーマットする
   */
  private static formatGitOperationError(error: GitOperationError): string {
    const lines = [
      chalk.yellow.bold('Git操作エラー'),
      '',
      chalk.yellow(error.message),
    ];

    // よくあるGitエラーのヘルプ
    if (error.message.includes('リポジトリが見つかりません')) {
      lines.push('');
      lines.push(chalk.dim('解決方法:'));
      lines.push(chalk.dim('• Gitリポジトリ内で実行してください'));
      lines.push(
        chalk.dim('• ') +
          chalk.blue('git init') +
          chalk.dim(' でリポジトリを初期化')
      );
      lines.push('');
      lines.push(chalk.dim('注意: Git連携なしでもタスク管理は使用できます'));
    } else if (error.message.includes('既に存在します')) {
      lines.push('');
      lines.push(chalk.dim('解決方法:'));
      lines.push(
        chalk.dim('• 既存のブランチをチェックアウト: ') +
          chalk.blue('git checkout <ブランチ名>')
      );
      lines.push(
        chalk.dim('• または既存のブランチを削除: ') +
          chalk.blue('git branch -d <ブランチ名>')
      );
    }

    return lines.join('\n');
  }

  /**
   * ストレージエラーをフォーマットする
   */
  private static formatStorageError(error: StorageError): string {
    const lines = [
      chalk.red.bold('ファイル操作エラー'),
      '',
      chalk.red(error.message),
    ];

    if (error.message.includes('ディレクトリの作成')) {
      lines.push('');
      lines.push(chalk.dim('解決方法:'));
      lines.push(chalk.dim('• ディスク容量を確認してください'));
      lines.push(chalk.dim('• 書き込み権限があることを確認してください'));
    } else if (error.message.includes('バックアップ')) {
      lines.push('');
      lines.push(chalk.dim('対処済み:'));
      lines.push(chalk.dim('• 可能な場合はバックアップから復元されました'));
    }

    return lines.join('\n');
  }

  /**
   * 予期しないエラーをフォーマットする
   */
  private static formatUnknownError(error: Error): string {
    return [
      chalk.red.bold('予期しないエラーが発生しました'),
      '',
      chalk.red(error.message),
      '',
      chalk.dim('エラーは .task/error.log に記録されました。'),
      chalk.dim('問題が続く場合は開発者にご連絡ください。'),
    ].join('\n');
  }

  /**
   * 警告メッセージをフォーマットする
   */
  static formatWarning(message: string, suggestion?: string): string {
    const lines = [chalk.yellow.bold('⚠️ 警告'), '', chalk.yellow(message)];

    if (suggestion) {
      lines.push('');
      lines.push(chalk.dim('推奨:'));
      lines.push(chalk.dim(suggestion));
    }

    return lines.join('\n');
  }

  /**
   * 成功メッセージをフォーマットする
   */
  static formatSuccess(message: string): string {
    return chalk.green.bold('✓ ') + chalk.green(message);
  }

  /**
   * 情報メッセージをフォーマットする
   */
  static formatInfo(message: string): string {
    return chalk.blue('ℹ ') + chalk.blue(message);
  }

  /**
   * 確認プロンプトをフォーマットする
   */
  static formatConfirmPrompt(message: string): string {
    return chalk.yellow('? ') + chalk.white(message) + chalk.gray(' (y/N): ');
  }
}
