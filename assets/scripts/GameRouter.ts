import { Director, director, find, game } from 'cc';
import { PengYouGame } from '../PengYouGame';
import { GameContext } from './game/GameContext';

function runNextFrame(fn: () => void): void {
    if (typeof game.frameOnce === 'function') {
        game.frameOnce(fn);
        return;
    }
    director.once(Director.EVENT_END_FRAME, fn);
}

function getPengYouGame(): PengYouGame | null {
    const node = find('Canvas/PengYouGame') ?? find('PengYouGame');
    return node?.getComponent(PengYouGame) ?? null;
}

export class GameRouter {
    static goLobby(): void {
        runNextFrame(() => {
            const boot = getPengYouGame();
            if (boot) {
                boot.openLobby();
                return;
            }
            director.loadScene('Lobby');
        });
    }

    /** 人机场：同场景切换，避免 loadScene 导致 Model.updateUBOs 崩溃 */
    static goTableVsAi(): void {
        GameContext.enterVsAi();
        runNextFrame(() => {
            const boot = getPengYouGame();
            if (boot) {
                boot.openTable();
                return;
            }
            director.loadScene('Table');
        });
    }

    static goTable(): void {
        GameContext.enterNormal();
        runNextFrame(() => {
            const boot = getPengYouGame();
            if (boot) {
                boot.openTable();
                return;
            }
            director.loadScene('Table');
        });
    }

    /** 同乡场：快速匹配联网房（空位 AI 补齐） */
    static goOnlineQuickMatch(): void {
        GameContext.enterOnlineQuickMatch();
        runNextFrame(() => {
            const boot = getPengYouGame();
            if (boot) {
                boot.openTable();
                return;
            }
            director.loadScene('Table');
        });
    }

    /** 朋友场：创建房间并进桌 */
    static goOnlineCreateRoom(): void {
        const code = Math.random().toString(36).slice(2, 8).toUpperCase();
        GameContext.enterOnlineRoom(code);
        runNextFrame(() => {
            const boot = getPengYouGame();
            if (boot) {
                boot.openTable();
                return;
            }
            director.loadScene('Table');
        });
    }

    /** 朋友场：加入已有房间 */
    static goOnlineJoinRoom(code: string): void {
        GameContext.enterOnlineRoom(code.trim().toUpperCase());
        runNextFrame(() => {
            const boot = getPengYouGame();
            if (boot) {
                boot.openTable();
                return;
            }
            director.loadScene('Table');
        });
    }
}
