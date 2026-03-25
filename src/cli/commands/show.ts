/**
 * task show コマンドの実装
 */

import { Command } from 'commander';
import { TaskService } from '../../services/TaskService.js';
import { TaskFormatter } from '../formatters/TaskFormatter.js';
import { ErrorFormatter } from '../formatters/ErrorFormatter.js';
import { DEFAULT_CONFIG } from '../../types/Config.js';

/**
 * タスク詳細表示コマンドを登録する
 */
export function registerShowCommand(program: Command): void {
  program
    .command('show')
    .description('指定されたタスクの詳細を表示します')
    .argument('<id>', 'タスクID')
    .action(async (idString: string) => {
      try {
        await handleShowCommand(idString);
      } catch (error) {
        console.error(ErrorFormatter.formatError(error as Error));
        process.exit(1);
      }
    });
}

/**
 * タスク詳細表示コマンドを処理する
 */
async function handleShowCommand(idString: string): Promise<void> {
  const taskService = new TaskService(DEFAULT_CONFIG);

  // タスクIDの変換とバリデーション
  const id = parseTaskId(idString);

  const task = await taskService.getTask(id);

  console.log(TaskFormatter.formatTaskDetail(task));
}

/**
 * 文字列をタスクIDに変換する
 */
function parseTaskId(idString: string): number {
  const id = parseInt(idString, 10);

  if (isNaN(id)) {
    throw new Error(`タスクIDは数値である必要があります: ${idString}`);
  }

  if (id <= 0) {
    throw new Error(`タスクIDは正の整数である必要があります: ${id}`);
  }

  return id;
}
