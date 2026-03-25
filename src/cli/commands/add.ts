/**
 * task add コマンドの実装
 */

import { Command } from 'commander';
import { TaskService } from '../../services/TaskService.js';
import { TaskFormatter } from '../formatters/TaskFormatter.js';
import { ErrorFormatter } from '../formatters/ErrorFormatter.js';
import { DEFAULT_CONFIG } from '../../types/Config.js';
import type { CreateTaskInput } from '../../types/Task.js';

/**
 * タスク追加コマンドを登録する
 */
export function registerAddCommand(program: Command): void {
  program
    .command('add')
    .description('新しいタスクを追加します')
    .argument('<title>', 'タスクのタイトル')
    .option('-d, --description <description>', 'タスクの説明')
    .action(async (title: string, options: { description?: string }) => {
      try {
        await handleAddCommand(title, options);
      } catch (error) {
        console.error(ErrorFormatter.formatError(error as Error));
        process.exit(1);
      }
    });
}

/**
 * タスク追加コマンドを処理する
 */
async function handleAddCommand(
  title: string,
  options: { description?: string }
): Promise<void> {
  const taskService = new TaskService(DEFAULT_CONFIG);

  const input: CreateTaskInput = {
    title: title.trim(),
    description: options.description?.trim(),
  };

  // 空の説明文は undefined にする
  if (input.description === '') {
    input.description = undefined;
  }

  const task = await taskService.createTask(input);

  console.log(TaskFormatter.formatTaskCreated(task));
}
