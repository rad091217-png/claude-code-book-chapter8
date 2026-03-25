#!/usr/bin/env node

/**
 * TaskCLI - Gitと一体化した開発者向けタスク管理CLIツール
 */

import { Command } from 'commander';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { registerAddCommand } from './commands/add.js';
import { registerListCommand } from './commands/list.js';
import { registerShowCommand } from './commands/show.js';
import { registerStartCommand } from './commands/start.js';
import { registerDoneCommand } from './commands/done.js';
import { registerDeleteCommand } from './commands/delete.js';
import { ErrorFormatter } from './formatters/ErrorFormatter.js';

// パッケージ情報の取得
const __dirname = dirname(fileURLToPath(import.meta.url));
const packageJsonPath = join(__dirname, '../../package.json');

let packageInfo: { name: string; version: string; description: string };
try {
  const packageContent = readFileSync(packageJsonPath, 'utf-8');
  packageInfo = JSON.parse(packageContent);
} catch {
  // フォールバック
  packageInfo = {
    name: 'task',
    version: '0.1.0',
    description: 'TaskCLI - Git-integrated task management CLI tool',
  };
}

/**
 * メインプログラムの初期化
 */
function createProgram(): Command {
  const program = new Command();

  // プログラム基本設定
  program
    .name('task')
    .description(packageInfo.description)
    .version(packageInfo.version, '-v, --version', 'バージョンを表示');

  // サブコマンドの登録
  registerAddCommand(program);
  registerListCommand(program);
  registerShowCommand(program);
  registerStartCommand(program);
  registerDoneCommand(program);
  registerDeleteCommand(program);

  // ヘルプメッセージのカスタマイズ
  program.addHelpText(
    'after',
    `

使用例:
  task add "ユーザー認証機能の実装"     新しいタスクを作成
  task list                          全タスクの一覧表示
  task list --status in_progress     進行中のタスクのみ表示
  task start 1                       タスク #1 を開始（ブランチ作成）
  task done 1                        タスク #1 を完了
  task show 1                        タスク #1 の詳細表示
  task delete 1                      タスク #1 を削除

詳細なコマンドヘルプ:
  task <command> --help              各コマンドの詳細ヘルプ

Git連携機能:
  • task start でブランチを自動作成
  • Gitリポジトリがない環境でもタスク管理のみ利用可能
  • タスクとブランチが自動的に紐付け

データ保存場所: .task/tasks.json
`
  );

  // グローバルエラーハンドリング
  program.exitOverride((err) => {
    if (err.code === 'commander.version') {
      console.log(packageInfo.version);
      process.exit(0);
    }

    if (err.code === 'commander.help') {
      process.exit(0);
    }

    if (err.code === 'commander.unknownOption') {
      console.error(
        ErrorFormatter.formatError(
          new Error(`不明なオプションです: ${err.message}`)
        )
      );
      process.exit(1);
    }

    if (err.code === 'commander.missingArgument') {
      console.error(
        ErrorFormatter.formatError(
          new Error(`必須の引数が不足しています: ${err.message}`)
        )
      );
      process.exit(1);
    }

    // その他のCommander.jsエラー
    console.error(ErrorFormatter.formatError(err));
    process.exit(1);
  });

  return program;
}

/**
 * プログラムの実行
 */
async function main() {
  const program = createProgram();

  try {
    await program.parseAsync(process.argv);
  } catch (error) {
    // 予期しないエラーのハンドリング
    console.error(ErrorFormatter.formatError(error as Error));
    process.exit(1);
  }
}

// 未処理のPromise拒否をキャッチ
process.on('unhandledRejection', (reason, promise) => {
  console.error('未処理のPromise拒否が発生しました:', reason);
  console.error('Promise:', promise);
  process.exit(1);
});

// 未処理の例外をキャッチ
process.on('uncaughtException', (error) => {
  console.error(ErrorFormatter.formatError(error));
  process.exit(1);
});

// メイン関数の実行
main();
