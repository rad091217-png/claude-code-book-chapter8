/**
 * task delete コマンドの実装
 */

import { Command } from 'commander';
import { createInterface } from 'readline';
import { TaskService } from '../../services/TaskService.js';
import { TaskFormatter } from '../formatters/TaskFormatter.js';
import { ErrorFormatter } from '../formatters/ErrorFormatter.js';
import { DEFAULT_CONFIG } from '../../types/Config.js';

/**
 * タスク削除コマンドを登録する
 */
export function registerDeleteCommand(program: Command): void {
  program
    .command('delete')
    .description('指定されたタスクを削除します')
    .argument('<id>', 'タスクID')
    .option('-y, --yes', '確認プロンプトをスキップします')
    .action(async (idString: string, options: { yes?: boolean }) => {
      try {
        await handleDeleteCommand(idString, options);
      } catch (error) {
        console.error(ErrorFormatter.formatError(error as Error));
        process.exit(1);
      }
    });
}

/**
 * タスク削除コマンドを処理する
 */
async function handleDeleteCommand(
  idString: string,
  options: { yes?: boolean }
): Promise<void> {
  const taskService = new TaskService(DEFAULT_CONFIG);

  // タスクIDの変換とバリデーション
  const id = parseTaskId(idString);

  // タスクの取得
  const task = await taskService.getTask(id);

  // 削除確認
  console.log('削除対象のタスク:');
  console.log('');
  console.log(TaskFormatter.formatTaskDetail(task));
  console.log('');

  if (task.status === 'in_progress') {
    console.log(
      ErrorFormatter.formatWarning(
        'このタスクは現在進行中（in_progress）です。',
        '削除すると作業中のデータが失われる可能性があります。'
      )
    );
    console.log('');
  }

  if (task.branchName) {
    console.log(
      ErrorFormatter.formatWarning(
        `このタスクには関連ブランチ "${task.branchName}" があります。`,
        'タスク削除後もブランチは残ります。必要に応じて手動で削除してください。'
      )
    );
    console.log('');
  }

  if (!options.yes) {
    const confirmed = await confirmDelete(task.id, task.title);
    if (!confirmed) {
      console.log('削除がキャンセルされました。');
      return;
    }
  }

  // タスクを削除
  await taskService.deleteTask(id);

  console.log(TaskFormatter.formatTaskDeleted(task));

  // ブランチ削除の提案
  if (task.branchName) {
    console.log('');
    console.log(
      ErrorFormatter.formatInfo(
        '関連ブランチを削除する場合は次のコマンドを実行してください:'
      )
    );
    console.log(ErrorFormatter.formatInfo(`git branch -d ${task.branchName}`));
    console.log(
      ErrorFormatter.formatInfo(
        '（マージされていない変更がある場合は -D オプションを使用）'
      )
    );
  }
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

/**
 * タスク削除の確認を求める
 */
function confirmDelete(id: number, title: string): Promise<boolean> {
  return new Promise((resolve) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const message = `タスク #${id} "${title}" を削除してもよろしいですか？この操作は取り消せません。`;

    rl.question(ErrorFormatter.formatConfirmPrompt(message), (answer) => {
      rl.close();
      const normalizedAnswer = answer.toLowerCase().trim();
      resolve(normalizedAnswer === 'y' || normalizedAnswer === 'yes');
    });
  });
}
