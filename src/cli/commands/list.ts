/**
 * task list コマンドの実装
 */

import { Command } from 'commander';
import { TaskService } from '../../services/TaskService.js';
import { TaskFormatter } from '../formatters/TaskFormatter.js';
import { ErrorFormatter } from '../formatters/ErrorFormatter.js';
import { DEFAULT_CONFIG } from '../../types/Config.js';
import type { TaskStatus, ListOptions } from '../../types/Task.js';

/**
 * タスク一覧表示コマンドを登録する
 */
export function registerListCommand(program: Command): void {
  program
    .command('list')
    .description('タスク一覧を表示します')
    .option(
      '-s, --status <status>',
      'ステータスでフィルタリング (open, in_progress, completed, archived)'
    )
    .option('-a, --all', '全件表示（デフォルト50件制限を解除）')
    .action(async (options: { status?: string; all?: boolean }) => {
      try {
        await handleListCommand(options);
      } catch (error) {
        console.error(ErrorFormatter.formatError(error as Error));
        process.exit(1);
      }
    });
}

/**
 * タスク一覧表示コマンドを処理する
 */
async function handleListCommand(options: {
  status?: string;
  all?: boolean;
}): Promise<void> {
  const taskService = new TaskService(DEFAULT_CONFIG);

  // ステータスバリデーション
  let status: TaskStatus | undefined;
  if (options.status) {
    if (!isValidTaskStatus(options.status)) {
      console.error(
        ErrorFormatter.formatError(
          new Error(
            `無効なステータスです: ${options.status}\n有効な値: open, in_progress, completed, archived`
          )
        )
      );
      process.exit(1);
    }
    status = options.status as TaskStatus;
  }

  const listOptions: ListOptions = {
    status,
    all: options.all,
  };

  const tasks = await taskService.getAllTasks(listOptions);

  // 表示件数の情報メッセージ
  if (!options.all && tasks.length >= 50) {
    console.log(
      ErrorFormatter.formatInfo(
        '最新50件を表示しています。全件表示するには --all オプションを使用してください。'
      )
    );
    console.log('');
  }

  console.log(TaskFormatter.formatTaskList(tasks));

  // フィルタリング情報の表示
  if (status) {
    console.log('');
    console.log(
      ErrorFormatter.formatInfo(`フィルター: ${formatStatusForDisplay(status)}`)
    );
  }
}

/**
 * TaskStatus として有効かチェックする
 */
function isValidTaskStatus(value: string): value is TaskStatus {
  return ['open', 'in_progress', 'completed', 'archived'].includes(value);
}

/**
 * ステータスを表示用にフォーマットする
 */
function formatStatusForDisplay(status: TaskStatus): string {
  switch (status) {
    case 'open':
      return 'Open';
    case 'in_progress':
      return 'In Progress';
    case 'completed':
      return 'Completed';
    case 'archived':
      return 'Archived';
    default:
      return status;
  }
}
