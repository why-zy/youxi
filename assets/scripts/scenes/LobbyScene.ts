import { _decorator, Color, Component, Label, Node } from 'cc';
import { GameRouter } from '../GameRouter';
import { GameTheme } from '../GameTheme';
import { UIFactory } from '../UIFactory';

const { ccclass } = _decorator;

@ccclass('LobbyScene')
export class LobbyScene extends Component {
    onLoad(): void {
        this.buildUi();
    }

    start(): void {
        if (!this.node.getChildByName('LobbyRoot')) {
            this.buildUi();
        }
    }

    buildUi(): void {
        if (this.node.getChildByName('LobbyRoot')) {
            return;
        }
        try {
            this.doBuildUi();
        } catch (e) {
            console.error('[LobbyScene] buildUi 失败:', e);
        }
    }

    private doBuildUi(): void {
        UIFactory.setupSceneHost(this.node);
        const size = UIFactory.getVisibleSize();
        const root = UIFactory.createNode('LobbyRoot', size.width, size.height, this.node);
        UIFactory.stretchFull(root);

        UIFactory.createCinematicBackground(root, size.width, size.height);
        this.buildTopBar(root, size.width, size.height);
        this.buildHero(root, size.height);
        this.buildVsAiEntry(root, size.width, size.height);
        this.buildRoomList(root, size.width, size.height);
        this.buildBottomNav(root, size.width, size.height);
        UIFactory.applyLayer(root);

        const cards: Node[] = [];
        const vsAi = root.getChildByName('VsAiCard');
        if (vsAi) {
            cards.push(vsAi);
        }
        const roomPanel = root.getChildByName('RoomPanel');
        roomPanel?.children.forEach((c) => {
            if (c.name.startsWith('Room_')) {
                cards.push(c);
            }
        });
        UIFactory.staggerPopIn(cards, 0.08);
    }

    private buildTopBar(parent: Node, width: number, height: number): void {
        const bar = UIFactory.createTopBar(parent, width - GameTheme.spacing.md * 2, height / 2 - 56);
        UIFactory.createAvatarChip(bar, '友', -width / 2 + 56, 0);

        const nick = UIFactory.createLabel(
            bar,
            '乡里玩家',
            GameTheme.typography.subtitle,
            GameTheme.onSurface.primary,
            0,
            true,
            Label.HorizontalAlign.LEFT,
            180,
        );
        nick.node.setPosition(-width / 2 + 130, 8, 0);

        const sub = UIFactory.createLabel(
            bar,
            '欢迎回来',
            GameTheme.typography.caption,
            GameTheme.onSurface.muted,
            0,
            false,
            Label.HorizontalAlign.LEFT,
            180,
        );
        sub.node.setPosition(-width / 2 + 130, -14, 0);

        UIFactory.createCoinCapsule(bar, '8,888', width / 2 - 100, 0);
    }

    private buildHero(parent: Node, height: number): void {
        const heroY = height * 0.5 - 220;
        const hero = UIFactory.createNode('Hero', 620, 200, parent);
        hero.setPosition(0, heroY, 0);

        UIFactory.createPillBadge(
            hero,
            '渠县本土扑克',
            156,
            34,
            new Color(0, 0, 0, 90),
            GameTheme.brand.goldLight,
            0,
            72,
        );

        UIFactory.createLabel(
            hero,
            GameTheme.appName,
            GameTheme.typography.display,
            GameTheme.brand.goldLight,
            18,
            true,
        );
        UIFactory.createLabel(hero, GameTheme.appSlogan, GameTheme.typography.body, GameTheme.onSurface.secondary, -28);

        const ruleBar = UIFactory.createSurface(hero, 'RuleBar', 576, 52, -78);
        UIFactory.createLabel(
            ruleBar,
            '四人局 · 每人 13 张 · 无大小王',
            GameTheme.typography.caption,
            GameTheme.onSurface.muted,
            0,
            false,
            Label.HorizontalAlign.CENTER,
            540,
        );
    }

    private buildVsAiEntry(parent: Node, width: number, height: number): void {
        const cardW = width - GameTheme.spacing.lg * 2;
        const card = UIFactory.createModeCard(
            parent,
            '人机场',
            '你和 3 台电脑同桌，节奏稳定、适合练手',
            cardW,
            200,
            height * 0.5 - 420,
            true,
        );
        card.name = 'VsAiCard';

        UIFactory.createPillBadge(
            card,
            '推荐',
            88,
            30,
            GameTheme.brand.primary,
            GameTheme.onSurface.primary,
            -cardW * 0.34,
            72,
        );

        UIFactory.createGameButton(
            card,
            '进入人机场',
            cardW - 48,
            52,
            'primary',
            () => GameRouter.goTableVsAi(),
            -72,
        );
    }

    private buildRoomList(parent: Node, width: number, height: number): void {
        const panel = UIFactory.createSurface(parent, 'RoomPanel', width - 40, 260, height * 0.5 - 640);
        UIFactory.createLabel(panel, '更多场次', GameTheme.typography.subtitle, GameTheme.brand.gold, 100, true);

        const rooms = [
            { name: '同乡场', desc: '快速匹配 · 空位 AI 补齐', tag: '匹配', enter: () => GameRouter.goOnlineQuickMatch() },
            { name: '朋友场', desc: '创建房间 · 熟人同桌', tag: '组局', enter: () => GameRouter.goOnlineCreateRoom() },
        ];

        rooms.forEach((room, index) => {
            const item = UIFactory.createModeCard(
                panel,
                room.name,
                room.desc,
                width - 88,
                88,
                36 - index * 100,
                false,
                room.enter,
            );
            item.name = `Room_${index}`;
            UIFactory.createPillBadge(
                item,
                room.tag,
                72,
                28,
                GameTheme.surface.elevated,
                GameTheme.onSurface.secondary,
                (width - 88) * 0.28,
                20,
            );
        });
    }

    private buildBottomNav(parent: Node, width: number, height: number): void {
        UIFactory.createBottomNav(
            parent,
            width,
            -height / 2 + 48,
            [
                { id: 'lobby', label: '大厅' },
                { id: 'records', label: '战绩' },
                { id: 'settings', label: '设置' },
            ],
            'lobby',
            () => undefined,
        );
    }
}
