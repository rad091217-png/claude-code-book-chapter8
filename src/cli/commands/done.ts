/**
 * task done コマンドの実装
 */

import { Command } from 'commander';
import { createInterface } from 'readline';
import { TaskService } from '../../services/TaskService.js';
import { TaskFormatter } from '../formatters/TaskFormatter.js';
import { ErrorFormatter } from '../formatters/ErrorFormatter.js';
import { DEFAULT_CONFIG } from '../../types/Config.js';

/**
 * タスク完了コマンドを登録する
 */
export function registerDoneCommand(program: Command): void {
  program
    .command('done')
    .description('タスクを完了済みにマークします')
    .argument('<id>', 'タスクID')
    .option('-y, --yes', '確認プロンプトをスキップします')
    .action(async (idString: string, options: { yes?: boolean }) => {
      try {
        await handleDoneCommand(idString, options);
      } catch (error) {
        console.error(ErrorFormatter.formatError(error as Error));
        process.exit(1);
      }
    });
}

/**
 * タスク完了コマンドを処理する
 */
async function handleDoneCommand(
  idString: string,
  options: { yes?: boolean }
): Promise<void> {
  const taskService = new TaskService(DEFAULT_CONFIG);

  // タスクIDの変換とバリデーション
  const id = parseTaskId(idString);

  // タスクの取得
  const task = await taskService.getTask(id);

  // タスクが既に完了済みかチェック
  if (task.status === 'completed') {
    console.log(
      ErrorFormatter.formatInfo(`タスク #${id} は既に完了済みです。`)
    );
    return;
  }

  // アーカイブ済みタスクの場合は警告
  if (task.status === 'archived') {
    console.log(
      ErrorFormatter.formatWarning(
        `タスク #${id} はアーカイブ済みです。`,
        'アーカイブ済みタスクを完了済みにマークしますか？'
      )
    );

    if (!options.yes && !(await confirmAction('続行しますか？'))) {
      console.log('操作がキャンセルされました。');
      return;
    }
  }

  // openステータスの場合は警告を表示
  if (task.status === 'open') {
    console.log(
      ErrorFormatter.formatWarning(
        `タスク #${id} はまだ開始されていません（openステータス）。`,
        'task start コマンドでタスクを開始してから完了させることを推奨します。'
      )
    );

    if (
      !options.yes &&
      !(await confirmAction('このまま完了済みにマークしますか？'))
    ) {
      console.log('操作がキャンセルされました。');
      console.log('');
      console.log(
        ErrorFormatter.formatInfo(
          'タスクを開始するには次のコマンドを実行してください:'
        )
      );
      console.log(ErrorFormatter.formatInfo(`task start ${id}`));
      return;
    }
  }

  // タスクのステータス更新
  const previousStatus = task.status;
  const updatedTask = await taskService.changeStatus(id, 'completed');

  console.log(TaskFormatter.formatStatusChanged(updatedTask, previousStatus));

  // 次のアクションの提案
  if (updatedTask.branchName) {
    console.log('');
    console.log(
      ErrorFormatter.formatInfo(
        `作業ブランチ "${updatedTask.branchName}" がまだ存在する可能性があります。`
      )
    );
    console.log(
      ErrorFormatter.formatInfo(
        'プルリクエストの作成やマージ後、不要になったブランチの削除を検討してください。'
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
 * ユーザーに確認を求める
 */
function confirmAction(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    rl.question(ErrorFormatter.formatConfirmPrompt(message), (answer) => {
      rl.close();
      const normalizedAnswer = answer.toLowerCase().trim();
      resolve(normalizedAnswer === 'y' || normalizedAnswer === 'yes');
    });
  });
}
