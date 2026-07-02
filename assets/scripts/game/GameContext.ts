/** 进入牌桌前的模式（大厅选场时设置） */
export type TableMode = 'vsAi' | 'normal';

/**
 * 全局对局上下文（单机调试 / 人机场）
 * 进 Table 场景前由 GameRouter 写入。
 */
export class GameContext {
    /** 当前是否为「人机场」：1 人 + 3 电脑 */
    static tableMode: TableMode = 'vsAi';

    /** 人机场下是否显示调试条 */
    static debugPanel = true;

    /** AI 出牌间隔（秒），调试可调 */
    static aiThinkSeconds = 0.55;

    /** 调试：是否在座位上展示电脑手牌 */
    static showAiHands = false;

    static get isVsAi(): boolean {
        return GameContext.tableMode === 'vsAi';
    }

    static enterVsAi(): void {
        GameContext.tableMode = 'vsAi';
        GameContext.debugPanel = true;
    }

    static enterNormal(): void {
        GameContext.tableMode = 'normal';
        GameContext.debugPanel = false;
    }
}
