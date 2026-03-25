/**
 * task start コマンドの実装
 */

import { Command } from 'commander';
import { TaskService } from '../../services/TaskService.js';
import { GitService } from '../../services/GitService.js';
import { TaskFormatter } from '../formatters/TaskFormatter.js';
import { ErrorFormatter } from '../formatters/ErrorFormatter.js';
import { DEFAULT_CONFIG } from '../../types/Config.js';
import { GitOperationError } from '../../types/errors.js';

/**
 * タスク開始コマンドを登録する
 */
export function registerStartCommand(program: Command): void {
  program
    .command('start')
    .description('タスクを開始し、関連するブランチを作成します')
    .argument('<id>', 'タスクID')
    .action(async (idString: string) => {
      try {
        await handleStartCommand(idString);
      } catch (error) {
        console.error(ErrorFormatter.formatError(error as Error));
        process.exit(1);
      }
    });
}

/**
 * タスク開始コマンドを処理する
 */
async function handleStartCommand(idString: string): Promise<void> {
  const taskService = new TaskService(DEFAULT_CONFIG);
  const gitService = new GitService();

  // タスクIDの変換とバリデーション
  const id = parseTaskId(idString);

  // タスクの取得
  const task = await taskService.getTask(id);

  // タスクが既に開始済みかチェック
  if (task.status !== 'open') {
    console.log(
      ErrorFormatter.formatWarning(
        `タスク #${id} は既に "${task.status}" ステータスです。`,
        'openステータスのタスクのみ開始できます。'
      )
    );
    return;
  }

  let branchName: string | undefined;
  let gitOperationSuccess = false;

  // Git操作の実行（失敗してもタスクのステータス変更は継続）
  try {
    if (await gitService.isGitRepository()) {
      branchName = gitService.generateBranchName(id, task.title);
      await gitService.createAndCheckoutBranch(branchName);
      gitOperationSuccess = true;
    } else {
      console.log(
        ErrorFormatter.formatInfo(
          'Gitリポジトリが見つかりません。タスクのステータスのみ更新します。'
        )
      );
    }
  } catch (error) {
    if (error instanceof GitOperationError) {
      console.log(
        ErrorFormatter.formatWarning(
          `ブランチ操作が失敗しました: ${error.message}`,
          'タスクのステータスのみ更新します。'
        )
      );
    } else {
      // 予期しないエラーの場合は再スロー
      throw error;
    }
  }

  // タスクのステータス更新（ブランチ名も設定）
  const updatedTask = await taskService.updateTask(id, {
    status: 'in_progress',
    branchName: branchName,
  });

  // 結果の表示
  if (gitOperationSuccess && branchName) {
    console.log(TaskFormatter.formatBranchCreated(updatedTask, branchName));
  } else {
    console.log(TaskFormatter.formatStatusChanged(updatedTask, 'open'));
  }

  // 次のアクションの提案
  console.log('');
  console.log(
    ErrorFormatter.formatInfo(
      'タスクが開始されました。作業が完了したら次のコマンドを実行してください:'
    )
  );
  console.log(ErrorFormatter.formatInfo(`task done ${id}`));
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
