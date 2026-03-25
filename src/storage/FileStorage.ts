/**
 * ファイルベースのデータ永続化レイヤー
 */

import { promises as fs } from 'fs';
import { join } from 'path';
import type { Task } from '../types/Task.js';
import type { Config } from '../types/Config.js';
import { StorageError } from '../types/errors.js';

/**
 * ファイルストレージクラス
 * タスクデータをJSONファイルで永続化する
 */
export class FileStorage {
  private tasksPath: string;
  private backupPath: string;
  private configPath: string;
  private errorLogPath: string;

  constructor(private config: Config) {
    this.tasksPath = join(config.storageDir, 'tasks.json');
    this.backupPath = join(config.storageDir, 'tasks.json.bak');
    this.configPath = join(config.storageDir, 'config.json');
    this.errorLogPath = join(config.storageDir, 'error.log');
  }

  /**
   * .taskディレクトリを初期化する
   */
  async ensureStorageDirectory(): Promise<void> {
    try {
      await fs.access(this.config.storageDir);
    } catch {
      // ディレクトリが存在しない場合は作成
      try {
        await fs.mkdir(this.config.storageDir, { recursive: true });
      } catch (error) {
        throw new StorageError(
          `ストレージディレクトリの作成に失敗しました: ${this.config.storageDir}`,
          error as Error
        );
      }
    }
  }

  /**
   * 全タスクを読み込む
   */
  async loadTasks(): Promise<Task[]> {
    await this.ensureStorageDirectory();

    try {
      const data = await fs.readFile(this.tasksPath, 'utf-8');
      const tasks = JSON.parse(data);

      // Date型の復元
      return tasks.map((task: Record<string, unknown>) => ({
        ...task,
        createdAt: new Date(task.createdAt as string),
        updatedAt: new Date(task.updatedAt as string),
        statusHistory: (task.statusHistory as Record<string, unknown>[]).map(
          (change) => ({
            ...change,
            changedAt: new Date(change.changedAt as string),
          })
        ),
      }));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        // ファイルが存在しない場合は空配列を返す
        return [];
      }

      // ファイルが破損している場合はバックアップから復元を試みる
      try {
        await this.logError(
          `tasks.json読み込みエラー、バックアップから復元を試行: ${error}`
        );
        return await this.restoreFromBackup();
      } catch {
        throw new StorageError(
          'タスクデータの読み込みに失敗しました',
          error as Error
        );
      }
    }
  }

  /**
   * 全タスクを保存する
   */
  async saveTasks(tasks: Task[]): Promise<void> {
    await this.ensureStorageDirectory();

    // 書き込み前にバックアップを作成
    await this.createBackup();

    try {
      const data = JSON.stringify(tasks, null, 2);
      await fs.writeFile(this.tasksPath, data, 'utf-8');
    } catch (error) {
      throw new StorageError(
        'タスクデータの保存に失敗しました',
        error as Error
      );
    }
  }

  /**
   * バックアップを作成する
   */
  private async createBackup(): Promise<void> {
    try {
      // 既存ファイルが存在する場合のみバックアップを作成
      await fs.access(this.tasksPath);
      await fs.copyFile(this.tasksPath, this.backupPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        // ファイルが存在しない場合以外のエラーはログに記録
        await this.logError(`バックアップ作成エラー: ${error}`);
      }
    }
  }

  /**
   * バックアップから復元する
   */
  private async restoreFromBackup(): Promise<Task[]> {
    try {
      const data = await fs.readFile(this.backupPath, 'utf-8');
      const tasks = JSON.parse(data);

      // 復元したデータを正規ファイルにコピー
      await fs.copyFile(this.backupPath, this.tasksPath);

      await this.logError('バックアップからの復元が成功しました');

      // Date型の復元
      return tasks.map((task: Record<string, unknown>) => ({
        ...task,
        createdAt: new Date(task.createdAt as string),
        updatedAt: new Date(task.updatedAt as string),
        statusHistory: (task.statusHistory as Record<string, unknown>[]).map(
          (change) => ({
            ...change,
            changedAt: new Date(change.changedAt as string),
          })
        ),
      }));
    } catch (error) {
      throw new StorageError(
        'バックアップからの復元に失敗しました',
        error as Error
      );
    }
  }

  /**
   * 設定を読み込む
   */
  async loadConfig(): Promise<Config | null> {
    try {
      const data = await fs.readFile(this.configPath, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return null; // 設定ファイルが存在しない
      }
      throw new StorageError(
        '設定ファイルの読み込みに失敗しました',
        error as Error
      );
    }
  }

  /**
   * 設定を保存する
   */
  async saveConfig(config: Config): Promise<void> {
    await this.ensureStorageDirectory();

    try {
      const data = JSON.stringify(config, null, 2);
      await fs.writeFile(this.configPath, data, 'utf-8');
    } catch (error) {
      throw new StorageError(
        '設定ファイルの保存に失敗しました',
        error as Error
      );
    }
  }

  /**
   * エラーログを記録する
   */
  private async logError(message: string): Promise<void> {
    try {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] ${message}\n`;
      await fs.appendFile(this.errorLogPath, logMessage, 'utf-8');
    } catch {
      // エラーログの記録に失敗してもアプリケーションを停止させない
    }
  }

  /**
   * ストレージディレクトリのパスを取得する
   */
  getStorageDir(): string {
    return this.config.storageDir;
  }
}
