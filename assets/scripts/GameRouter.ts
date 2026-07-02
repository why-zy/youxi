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
}
