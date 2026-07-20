/** 进入牌桌前的模式（大厅选场时设置） */
export type TableMode = 'vsAi' | 'normal' | 'online';

/**
 * 全局对局上下文（单机练牌 / 联网房间）
 * 进 Table 场景前由 GameRouter 写入。
 */
export class GameContext {
    /** 当前模式 */
    static tableMode: TableMode = 'vsAi';

    /**
     * 是否显示调试条。
     * 正式路径默认关闭；仅当 URL/本地显式开启或调用 enableDebug() 时打开。
     */
    static debugPanel = false;

    /** AI 出牌间隔（秒） */
    static aiThinkSeconds = 0.55;

    /** 调试：是否在座位上展示电脑手牌 */
    static showAiHands = false;

    /** 本客户端座位（联网局由服务端分配） */
    static mySeat = 3;

    /** 联网：房间号（朋友场创建后写入） */
    static onlineRoomCode = '';

    /** 联网：是否快速匹配（同乡场） */
    static onlineQuickMatch = false;

    /** 联网服务地址 */
    static serverUrl = 'ws://127.0.0.1:9090';

    static get isVsAi(): boolean {
        return GameContext.tableMode === 'vsAi';
    }

    static get isOnline(): boolean {
        return GameContext.tableMode === 'online';
    }

    static enterVsAi(): void {
        GameContext.tableMode = 'vsAi';
        GameContext.debugPanel = false;
        GameContext.showAiHands = false;
        GameContext.onlineRoomCode = '';
        GameContext.onlineQuickMatch = false;
        GameContext.mySeat = 3;
    }

    static enterNormal(): void {
        GameContext.tableMode = 'normal';
        GameContext.debugPanel = false;
        GameContext.showAiHands = false;
        GameContext.onlineRoomCode = '';
        GameContext.onlineQuickMatch = false;
        GameContext.mySeat = 3;
    }

    static enterOnlineQuickMatch(): void {
        GameContext.tableMode = 'online';
        GameContext.debugPanel = false;
        GameContext.showAiHands = false;
        GameContext.onlineQuickMatch = true;
        GameContext.onlineRoomCode = '';
    }

    static enterOnlineRoom(code: string): void {
        GameContext.tableMode = 'online';
        GameContext.debugPanel = false;
        GameContext.showAiHands = false;
        GameContext.onlineQuickMatch = false;
        GameContext.onlineRoomCode = code;
    }

    /** 显式开启调试（开发用） */
    static enableDebug(): void {
        GameContext.debugPanel = true;
    }
}
