/**
 * タスク表示のフォーマッター
 */

import chalk from 'chalk';
import Table from 'cli-table3';
import type { Task, TaskStatus } from '../../types/Task.js';

/**
 * タスクフォーマッタークラス
 * タスクの表示形式を整形する
 */
export class TaskFormatter {
  /**
   * タスクリストをテーブル形式で表示する
   */
  static formatTaskList(tasks: Task[]): string {
    if (tasks.length === 0) {
      return chalk.yellow('タスクが見つかりませんでした。');
    }

    const table = new Table({
      head: [
        chalk.bold('ID'),
        chalk.bold('ステータス'),
        chalk.bold('タイトル'),
        chalk.bold('ブランチ'),
        chalk.bold('更新日'),
      ],
      colWidths: [6, 12, 40, 30, 12],
      wordWrap: true,
    });

    for (const task of tasks) {
      table.push([
        chalk.cyan(task.id.toString()),
        this.formatStatus(task.status),
        this.formatTitle(task.title, task.status),
        this.formatBranchName(task.branchName),
        this.formatDate(task.updatedAt),
      ]);
    }

    return table.toString();
  }

  /**
   * タスク詳細を表示する
   */
  static formatTaskDetail(task: Task): string {
    const lines: string[] = [];

    lines.push(chalk.bold.underline(`タスク #${task.id}`));
    lines.push('');

    // 基本情報
    lines.push(
      `${chalk.bold('タイトル:')} ${this.formatTitle(task.title, task.status)}`
    );
    lines.push(
      `${chalk.bold('ステータス:')} ${this.formatStatus(task.status)}`
    );

    if (task.description) {
      lines.push(`${chalk.bold('説明:')} ${task.description}`);
    }

    if (task.branchName) {
      lines.push(
        `${chalk.bold('ブランチ:')} ${this.formatBranchName(task.branchName)}`
      );
    }

    lines.push(
      `${chalk.bold('作成日:')} ${this.formatDateTime(task.createdAt)}`
    );
    lines.push(
      `${chalk.bold('更新日:')} ${this.formatDateTime(task.updatedAt)}`
    );

    // ステータス変更履歴
    if (task.statusHistory.length > 0) {
      lines.push('');
      lines.push(chalk.bold('ステータス変更履歴:'));

      for (const change of task.statusHistory) {
        const fromStatus = this.formatStatus(change.from);
        const toStatus = this.formatStatus(change.to);
        const date = this.formatDateTime(change.changedAt);
        lines.push(`  ${fromStatus} → ${toStatus} (${date})`);
      }
    }

    return lines.join('\n');
  }

  /**
   * タスク作成成功メッセージを表示する
   */
  static formatTaskCreated(task: Task): string {
    return [
      chalk.green.bold('✓ タスクが作成されました'),
      '',
      `ID: ${chalk.cyan(task.id.toString())}`,
      `タイトル: ${task.title}`,
      '',
      '次のコマンドでタスクを開始できます:',
      chalk.blue(`task start ${task.id}`),
    ].join('\n');
  }

  /**
   * タスク削除成功メッセージを表示する
   */
  static formatTaskDeleted(task: Task): string {
    return chalk.green(`✓ タスク #${task.id} "${task.title}" が削除されました`);
  }

  /**
   * タスクステータス変更メッセージを表示する
   */
  static formatStatusChanged(task: Task, previousStatus: TaskStatus): string {
    const fromStatus = this.formatStatus(previousStatus);
    const toStatus = this.formatStatus(task.status);

    return [
      chalk.green.bold('✓ タスクステータスが変更されました'),
      '',
      `タスク #${task.id}: ${task.title}`,
      `${fromStatus} → ${toStatus}`,
    ].join('\n');
  }

  /**
   * ブランチ作成成功メッセージを表示する
   */
  static formatBranchCreated(task: Task, branchName: string): string {
    return [
      chalk.green.bold('✓ ブランチが作成されてチェックアウトされました'),
      '',
      `タスク #${task.id}: ${task.title}`,
      `ブランチ: ${chalk.blue(branchName)}`,
      `ステータス: ${this.formatStatus(task.status)}`,
    ].join('\n');
  }

  // プライベートヘルパーメソッド

  /**
   * ステータスをカラー付きで表示する
   */
  private static formatStatus(status: TaskStatus): string {
    switch (status) {
      case 'open':
        return chalk.gray('Open');
      case 'in_progress':
        return chalk.blue('In Progress');
      case 'completed':
        return chalk.green('Completed');
      case 'archived':
        return chalk.dim('Archived');
      default:
        return status;
    }
  }

  /**
   * タイトルをステータスに応じてフォーマットする
   */
  private static formatTitle(title: string, status: TaskStatus): string {
    // タイトルが長すぎる場合は省略
    const maxLength = 35;
    const truncatedTitle =
      title.length > maxLength ? `${title.substring(0, maxLength)}...` : title;

    switch (status) {
      case 'completed':
        return chalk.dim(truncatedTitle);
      case 'in_progress':
        return chalk.white.bold(truncatedTitle);
      case 'archived':
        return chalk.dim.strikethrough(truncatedTitle);
      default:
        return truncatedTitle;
    }
  }

  /**
   * ブランチ名をフォーマットする
   */
  private static formatBranchName(branchName?: string): string {
    if (!branchName) {
      return chalk.dim('-');
    }
    return chalk.blue(branchName);
  }

  /**
   * 日付をフォーマットする（短縮版）
   */
  private static formatDate(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return chalk.green('今日');
    } else if (diffDays === 1) {
      return chalk.yellow('昨日');
    } else if (diffDays < 7) {
      return chalk.cyan(`${diffDays}日前`);
    } else {
      return chalk.dim(
        date.toLocaleDateString('ja-JP', {
          month: 'short',
          day: 'numeric',
        })
      );
    }
  }

  /**
   * 日時をフォーマットする（詳細版）
   */
  private static formatDateTime(date: Date): string {
    return date.toLocaleString('ja-JP', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
