/**
 * タスク管理のビジネスロジック
 */

import type {
  Task,
  TaskStatus,
  CreateTaskInput,
  UpdateTaskInput,
  ListOptions,
  StatusChange,
} from '../types/Task.js';
import type { Config } from '../types/Config.js';
import { FileStorage } from '../storage/FileStorage.js';
import { TaskNotFoundError, ValidationError } from '../types/errors.js';

/**
 * タスクサービスクラス
 * タスクのCRUD操作とビジネスロジックを管理する
 */
export class TaskService {
  private storage: FileStorage;

  constructor(config: Config) {
    this.storage = new FileStorage(config);
  }

  /**
   * 新しいタスクを作成する
   */
  async createTask(input: CreateTaskInput): Promise<Task> {
    // バリデーション
    this.validateTaskInput(input);

    const tasks = await this.storage.loadTasks();

    // ID自動採番（既存の最大IDに+1）
    const maxId = tasks.length > 0 ? Math.max(...tasks.map((t) => t.id)) : 0;
    const newId = maxId + 1;

    const now = new Date();
    const newTask: Task = {
      id: newId,
      title: input.title,
      description: input.description,
      status: 'open',
      createdAt: now,
      updatedAt: now,
      statusHistory: [],
    };

    tasks.push(newTask);
    await this.storage.saveTasks(tasks);

    return newTask;
  }

  /**
   * IDによってタスクを取得する
   */
  async getTask(id: number): Promise<Task> {
    this.validateTaskId(id);

    const tasks = await this.storage.loadTasks();
    const task = tasks.find((t) => t.id === id);

    if (!task) {
      throw new TaskNotFoundError(id);
    }

    return task;
  }

  /**
   * 全タスクを取得する
   */
  async getAllTasks(options: ListOptions = {}): Promise<Task[]> {
    let tasks = await this.storage.loadTasks();

    // ステータスフィルター
    if (options.status) {
      tasks = tasks.filter((task) => task.status === options.status);
    }

    // ソート（更新日時降順）
    tasks.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    // 件数制限
    if (!options.all) {
      const limit = options.limit ?? 50;
      tasks = tasks.slice(0, limit);
    }

    return tasks;
  }

  /**
   * タスクを更新する
   */
  async updateTask(id: number, input: UpdateTaskInput): Promise<Task> {
    this.validateTaskId(id);

    const tasks = await this.storage.loadTasks();
    const taskIndex = tasks.findIndex((t) => t.id === id);

    if (taskIndex === -1) {
      throw new TaskNotFoundError(id);
    }

    const task = tasks[taskIndex];
    const now = new Date();

    // 更新内容を適用
    if (input.title !== undefined) {
      this.validateTaskTitle(input.title);
      task.title = input.title;
    }

    if (input.description !== undefined) {
      task.description = input.description;
    }

    if (input.status !== undefined) {
      // ステータス変更の履歴を記録
      const statusChange: StatusChange = {
        from: task.status,
        to: input.status,
        changedAt: now,
      };
      task.statusHistory.push(statusChange);
      task.status = input.status;
    }

    if (input.branchName !== undefined) {
      task.branchName = input.branchName;
    }

    task.updatedAt = now;
    tasks[taskIndex] = task;

    await this.storage.saveTasks(tasks);
    return task;
  }

  /**
   * タスクを削除する
   */
  async deleteTask(id: number): Promise<void> {
    this.validateTaskId(id);

    const tasks = await this.storage.loadTasks();
    const taskIndex = tasks.findIndex((t) => t.id === id);

    if (taskIndex === -1) {
      throw new TaskNotFoundError(id);
    }

    tasks.splice(taskIndex, 1);
    await this.storage.saveTasks(tasks);
  }

  /**
   * タスクのステータスを変更する
   */
  async changeStatus(id: number, newStatus: TaskStatus): Promise<Task> {
    return this.updateTask(id, { status: newStatus });
  }

  /**
   * ステータスでタスクをフィルタリングする
   */
  async filterByStatus(status: TaskStatus): Promise<Task[]> {
    return this.getAllTasks({ status });
  }

  /**
   * タスクにブランチ名を設定する
   */
  async setBranchName(id: number, branchName: string): Promise<Task> {
    return this.updateTask(id, { branchName });
  }

  // バリデーションメソッド

  /**
   * タスクID のバリデーション
   */
  private validateTaskId(id: number): void {
    if (!Number.isInteger(id) || id <= 0) {
      throw new ValidationError(
        'タスクIDは正の整数である必要があります',
        'id',
        id
      );
    }
  }

  /**
   * タスク作成入力のバリデーション
   */
  private validateTaskInput(input: CreateTaskInput): void {
    this.validateTaskTitle(input.title);

    if (input.description !== undefined) {
      if (typeof input.description !== 'string') {
        throw new ValidationError(
          'タスク説明は文字列である必要があります',
          'description',
          input.description
        );
      }
    }
  }

  /**
   * タスクタイトルのバリデーション
   */
  private validateTaskTitle(title: string): void {
    if (typeof title !== 'string') {
      throw new ValidationError(
        'タスクタイトルは文字列である必要があります',
        'title',
        title
      );
    }

    if (title.trim().length === 0) {
      throw new ValidationError(
        'タスクタイトルは空にできません',
        'title',
        title
      );
    }

    if (title.length > 200) {
      throw new ValidationError(
        'タスクタイトルは200文字以内である必要があります',
        'title',
        title
      );
    }
  }
}
