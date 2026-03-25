/**
 * Git操作のサービスクラス
 */

import { simpleGit, SimpleGit, GitError } from 'simple-git';
import { GitOperationError, ValidationError } from '../types/errors.js';

/**
 * Gitサービスクラス
 * Gitブランチの管理とリポジトリ操作を担当する
 */
export class GitService {
  private git: SimpleGit;

  constructor(workingDir: string = process.cwd()) {
    this.git = simpleGit(workingDir);
  }

  /**
   * Gitリポジトリが存在するかチェックする
   */
  async isGitRepository(): Promise<boolean> {
    try {
      await this.git.checkIsRepo();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * タスクIDとタイトルからブランチ名を生成する
   */
  generateBranchName(taskId: number, title: string): string {
    // タスクIDのバリデーション
    if (!Number.isInteger(taskId) || taskId <= 0) {
      throw new ValidationError(
        'タスクIDは正の整数である必要があります',
        'taskId',
        taskId
      );
    }

    // タイトルのサニタイゼーション
    const slug = this.sanitizeForBranchName(title);

    // ブランチ名の生成（feature/task-{id}-{slug} 形式）
    const branchName = `feature/task-${taskId}-${slug}`;

    // Git のブランチ名制限（255文字）をチェック
    if (branchName.length > 255) {
      // 長すぎる場合はslugを短縮
      const maxSlugLength = 255 - `feature/task-${taskId}-`.length;
      const truncatedSlug = slug.substring(0, maxSlugLength);
      return `feature/task-${taskId}-${truncatedSlug}`;
    }

    return branchName;
  }

  /**
   * ブランチを作成してチェックアウトする
   */
  async createAndCheckoutBranch(branchName: string): Promise<void> {
    try {
      // Gitリポジトリの存在確認
      if (!(await this.isGitRepository())) {
        throw new GitOperationError(
          'Gitリポジトリが見つかりません。この機能を使用するには、Gitリポジトリ内で実行してください。'
        );
      }

      // 既存ブランチの確認
      const branches = await this.git.branchLocal();
      if (branches.all.includes(branchName)) {
        throw new GitOperationError(
          `ブランチ '${branchName}' は既に存在します。`
        );
      }

      // ブランチ作成とチェックアウト
      await this.git.checkoutLocalBranch(branchName);
    } catch (error) {
      if (error instanceof GitOperationError) {
        throw error;
      }

      if (error instanceof GitError) {
        throw new GitOperationError(
          `ブランチの作成に失敗しました: ${error.message}`,
          error
        );
      }

      throw new GitOperationError(
        'ブランチ操作中に予期しないエラーが発生しました',
        error as Error
      );
    }
  }

  /**
   * 現在のブランチ名を取得する
   */
  async getCurrentBranch(): Promise<string | null> {
    try {
      if (!(await this.isGitRepository())) {
        return null;
      }

      const branchSummary = await this.git.branch();
      return branchSummary.current || null;
    } catch {
      // エラーが発生してもnullを返す（非Gitディレクトリでの実行時など）
      return null;
    }
  }

  /**
   * ワーキングディレクトリの状態を確認する
   */
  async getStatus(): Promise<{
    modified: string[];
    untracked: string[];
    staged: string[];
  }> {
    try {
      if (!(await this.isGitRepository())) {
        return { modified: [], untracked: [], staged: [] };
      }

      const status = await this.git.status();

      return {
        modified: status.modified,
        untracked: status.not_added,
        staged: status.staged,
      };
    } catch (error) {
      throw new GitOperationError(
        'Gitステータスの取得に失敗しました',
        error as Error
      );
    }
  }

  /**
   * 文字列をブランチ名用にサニタイゼーションする
   */
  private sanitizeForBranchName(text: string): string {
    return (
      text
        .toLowerCase()
        // 日本語文字を削除（ブランチ名に使用できない）
        .replace(/[^\x20-\x7E]/g, '')
        // 英数字とハイフン以外を削除
        .replace(/[^a-z0-9-]/g, '-')
        // 連続したハイフンを1つにまとめる
        .replace(/-+/g, '-')
        // 先頭と末尾のハイフンを削除
        .replace(/^-|-$/g, '') ||
      // 空文字列の場合はデフォルト値
      'no-title'
    );
  }
}
