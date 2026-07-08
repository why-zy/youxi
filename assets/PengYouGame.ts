import { _decorator, Component, director, find, js, Node } from 'cc';
import { GameTheme } from './scripts/GameTheme';
import { LobbyScene } from './scripts/scenes/LobbyScene';
import { TableScene } from './scripts/scenes/TableScene';
import { UIFactory } from './scripts/UIFactory';

const { ccclass, executionOrder } = _decorator;

/**
 * 入口脚本：挂在 Canvas 下名为 PengYouGame 的节点。
 * 大厅与人机场在同一场景内切换（不 loadScene），避免预览渲染崩溃。
 */
@ccclass('PengYouGame')
@executionOrder(-100)
export class PengYouGame extends Component {
    onLoad(): void {
        UIFactory.applySceneBackground(this.node);
        this.paintCanvasFallback();
        this.scheduleOnce(() => this.bootstrap(), 0);
    }

    start(): void {
        this.bootstrap();
    }

    /** 进入人机场（同场景） */
    openTable(): void {
        const canvas = this.findCanvas();
        if (!canvas) {
            return;
        }
        const lobbyHost = canvas.getChildByName('LobbyHost');
        const tableHost = this.getOrCreateTableHost(canvas);

        this.destroyRoot(lobbyHost, 'LobbyRoot');
        if (lobbyHost) {
            lobbyHost.active = false;
        }

        this.destroyRoot(tableHost, 'TableRoot');
        tableHost.active = true;
        this.ensureUi(tableHost, TableScene, 'TableScene', 'TableRoot');
        this.clearBootBg();
    }

    /** 返回大厅（同场景） */
    openLobby(): void {
        const canvas = this.findCanvas();
        if (!canvas) {
            return;
        }
        const lobbyHost = canvas.getChildByName('LobbyHost');
        const tableHost = canvas.getChildByName('TableHost');

        this.destroyRoot(tableHost, 'TableRoot');
        if (tableHost) {
            tableHost.active = false;
        }

        if (!lobbyHost) {
            return;
        }
        lobbyHost.active = true;
        this.destroyRoot(lobbyHost, 'LobbyRoot');
        this.ensureUi(lobbyHost, LobbyScene, 'LobbyScene', 'LobbyRoot');
        this.clearBootBg();
    }

    private bootstrap(): void {
        const sceneName = director.getScene()?.name ?? 'Lobby';
        if (sceneName === 'Table') {
            const host = this.findHost('Table');
            if (host) {
                this.ensureUi(host, TableScene, 'TableScene', 'TableRoot');
            }
            this.clearBootBg();
            return;
        }

        const canvas = this.findCanvas();
        if (canvas) {
            const tableHost = this.getOrCreateTableHost(canvas);
            tableHost.active = false;
        }
        const lobbyHost = this.findHost('Lobby');
        if (lobbyHost) {
            lobbyHost.active = true;
            this.ensureUi(lobbyHost, LobbyScene, 'LobbyScene', 'LobbyRoot');
        }
        this.clearBootBg();
    }

    private getOrCreateTableHost(canvas: Node): Node {
        let host = canvas.getChildByName('TableHost');
        if (host) {
            return host;
        }
        const size = UIFactory.getVisibleSize();
        host = UIFactory.createNode('TableHost', size.width, size.height, canvas);
        UIFactory.setupSceneHost(host);
        host.active = false;
        return host;
    }

    private destroyRoot(host: Node | null, rootName: string): void {
        const root = host?.getChildByName(rootName);
        if (root) {
            root.removeFromParent();
            root.destroy();
        }
    }

    private clearBootBg(): void {
        this.findCanvas()?.getChildByName('BootBg')?.destroy();
    }

    private paintCanvasFallback(): void {
        const canvas = this.findCanvas();
        if (!canvas || canvas.getChildByName('BootBg')) {
            return;
        }
        const size = UIFactory.getVisibleSize();
        const bg = UIFactory.createNode('BootBg', size.width, size.height, canvas);
        bg.setSiblingIndex(0);
        UIFactory.createCinematicBackground(bg, size.width, size.height);
        UIFactory.createLabel(bg, GameTheme.appName, GameTheme.typography.display, GameTheme.brand.goldLight, 24, true);
        UIFactory.createLabel(bg, GameTheme.appSlogan, GameTheme.typography.body, GameTheme.onSurface.secondary, -32);
        UIFactory.createLabel(bg, '加载中…', GameTheme.typography.caption, GameTheme.onSurface.muted, -72);
    }

    private findCanvas(): Node | null {
        if (this.node.name === 'Canvas') {
            return this.node;
        }
        let p: Node | null = this.node.parent;
        while (p) {
            if (p.name === 'Canvas') {
                return p;
            }
            p = p.parent;
        }
        return find('Canvas');
    }

    private findHost(kind: 'Lobby' | 'Table'): Node | null {
        const hostName = kind === 'Table' ? 'TableHost' : 'LobbyHost';
        const canvas = this.findCanvas();
        return canvas?.getChildByName(hostName) ?? find(hostName);
    }

    private ensureUi(
        host: Node,
        Type: typeof LobbyScene | typeof TableScene,
        className: string,
        rootName: string,
    ): void {
        if (host.getChildByName(rootName)) {
            return;
        }

        let ui = host.getComponent(Type);
        if (!ui) {
            const Cls = js.getClassByName(className) as typeof LobbyScene | typeof TableScene | null;
            ui = Cls ? host.addComponent(Cls) : host.addComponent(Type);
        }

        try {
            ui.buildUi();
            console.log(`[PengYouGame] ${className} 界面已创建`);
        } catch (e) {
            console.error(`[PengYouGame] ${className} 创建界面失败:`, e);
        }
    }
}
