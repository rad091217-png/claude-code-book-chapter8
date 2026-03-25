/**
 * 設定関連の型定義
 */

/**
 * アプリケーション設定
 */
export interface Config {
  /** ストレージディレクトリ（デフォルト: .task） */
  storageDir: string;

  /** タスクリストのデフォルト表示件数（デフォルト: 50） */
  defaultListLimit: number;

  /** GitHub設定（Post-MVP機能） */
  github?: GitHubConfig;
}

/**
 * GitHub関連設定（Post-MVP機能）
 */
export interface GitHubConfig {
  /** リポジトリオーナー */
  owner: string;

  /** リポジトリ名 */
  repo: string;

  /** Personal Access Token（環境変数から取得） */
  token?: string;

  /** Issues同期設定 */
  syncEnabled: boolean;
}

/**
 * デフォルト設定値
 */
export const DEFAULT_CONFIG: Config = {
  storageDir: '.task',
  defaultListLimit: 50,
};
