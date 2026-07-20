import { _decorator, Color, Component, Label, Node } from 'cc';
import { GameRouter } from '../GameRouter';
import { GameTheme } from '../GameTheme';
import { UIInteract } from '../UIInteract';
import { UIFactory } from '../UIFactory';

const { ccclass } = _decorator;

interface RoomInfo {
    name: string;
    desc: string;
    tag: string;
    accent: Color;
    accentStroke: Color;
}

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

        UIFactory.createRichBackground(root, size.width, size.height);
        this.buildTopBar(root, size.width);
        this.buildHero(root);
        this.buildVsAiEntry(root, size.width);
        this.buildRoomList(root, size.width);
        this.buildBottomTabs(root, size.width);
        UIFactory.applyLayer(root);
        const vsAi = root.getChildByName('VsAiCard');
        if (vsAi) {
            UIInteract.popIn(vsAi, 0.12, 0.92);
        }
    }

    private buildTopBar(parent: Node, width: number): void {
        const barW = width - 48;
        const bar = UIFactory.createGlassPanel(parent, barW, 96, GameTheme.radius.lg, 564);
        bar.name = 'TopBar';

        const avatar = UIFactory.createNode('Avatar', 72, 72, bar);
        avatar.setPosition(-barW * 0.36, 0, 0);
        UIFactory.drawRoundRect(avatar, 72, 72, 36, GameTheme.colors.felt, GameTheme.colors.gold, 2.5);
        const ring = UIFactory.createNode('Ring', 84, 84, avatar);
        UIFactory.drawRoundRect(ring, 84, 84, 42, new Color(0, 0, 0, 0), GameTheme.colors.goldLight, 2);
        UIFactory.createLabel(avatar, '友', 32, GameTheme.colors.goldLight, 0, true);

        const nick = UIFactory.createNode('Nick', 220, 44, bar);
        nick.setPosition(-barW * 0.14, 16, 0);
        const nickLabel = nick.addComponent(Label);
        nickLabel.string = '乡里玩家';
        UIFactory.applyLabelStyle(nickLabel, 30, GameTheme.colors.textPrimary, true, Label.HorizontalAlign.LEFT);

        const sub = UIFactory.createNode('Sub', 220, 32, bar);
        sub.setPosition(-barW * 0.14, -18, 0);
        const subLabel = sub.addComponent(Label);
        subLabel.string = '欢迎回来';
        UIFactory.applyLabelStyle(subLabel, 22, GameTheme.colors.textMuted, false, Label.HorizontalAlign.LEFT);

        UIFactory.createPillBadge(
            bar,
            '金币 8,888',
            176,
            46,
            new Color(0, 0, 0, 90),
            GameTheme.colors.gold,
            barW * 0.28,
            0,
        );
    }

    private buildHero(parent: Node): void {
        const hero = UIFactory.createNode('Hero', 620, 252, parent);
        hero.setPosition(0, 398, 0);

        UIFactory.createPillBadge(
            hero,
            '渠县本土扑克',
            156,
            36,
            new Color(0, 0, 0, 82),
            GameTheme.colors.goldLight,
            0,
            112,
        );

        const titleGlow = UIFactory.createNode('TitleGlow', 500, 80, hero);
        titleGlow.setPosition(0, 58, 0);
        UIFactory.drawDropShadow(titleGlow, 500, 80, 40, -3, 60);
        UIFactory.drawRoundRect(titleGlow, 500, 80, 40, new Color(0, 0, 0, 70), GameTheme.colors.panelStrokeDim, 1);

        UIFactory.createLabel(hero, GameTheme.appName, 60, GameTheme.colors.goldLight, 58, true);
        UIFactory.createLabel(hero, GameTheme.appSlogan, 24, GameTheme.colors.textSecondary, 6);

        const ruleBar = UIFactory.createGlassPanel(hero, 576, 60, GameTheme.radius.md, -78, GameTheme.colors.panelSoft);
        UIFactory.createLabel(
            ruleBar,
            '渠县本土 · 四人局 · 每人13张 · 无大小王',
            21,
            GameTheme.colors.textMuted,
            0,
        );
    }

    private buildVsAiEntry(parent: Node, width: number): void {
        const cardW = width - 48;
        const card = UIFactory.createFeaturedCard(parent, cardW, 232, 186);
        card.name = 'VsAiCard';

        UIFactory.createPillBadge(
            card,
            '推荐模式',
            118,
            34,
            GameTheme.colors.primary,
            GameTheme.colors.textPrimary,
            -cardW * 0.32,
            82,
        );

        UIFactory.createPillBadge(
            card,
            '本地练牌',
            104,
            34,
            new Color(0, 0, 0, 86),
            GameTheme.colors.goldLight,
            cardW * 0.28,
            82,
        );

        UIFactory.createLabel(card, '人机场', 44, GameTheme.colors.goldLight, 62, true);
        UIFactory.createLabel(card, '你和 3 台电脑同桌，节奏稳定、适合练手', 23, GameTheme.colors.textSecondary, 18);
        UIFactory.createLabel(card, '本地练牌 · 正式规则与结算已启用', 20, GameTheme.colors.textMuted, -18);

        UIFactory.createPrimaryButton(
            card,
            '进入人机场',
            320,
            78,
            () => GameRouter.goTableVsAi(),
            -82,
        );
    }

    private buildRoomList(parent: Node, width: number): void {
        const rooms: RoomInfo[] = [
            {
                name: '同乡场',
                desc: '快速匹配 · 空位 AI 补齐',
                tag: '匹配',
                accent: new Color(42, 98, 158, 255),
                accentStroke: new Color(120, 180, 230, 255),
            },
            {
                name: '朋友场',
                desc: '创建房间 · 熟人同桌',
                tag: '组局',
                accent: new Color(128, 78, 42, 255),
                accentStroke: new Color(220, 170, 100, 255),
            },
        ];

        const panel = UIFactory.createGlassPanel(parent, width - 40, 288, GameTheme.radius.xl, -114, GameTheme.colors.panelSoft);
        panel.name = 'RoomPanel';
        UIFactory.createLabel(panel, '更多场次', 26, GameTheme.colors.goldLight, 112, true);
        UIFactory.createLabel(panel, '联网场次需启动 server（ws://127.0.0.1:9090）', 18, GameTheme.colors.textMuted, 82);

        rooms.forEach((room, index) => {
            const itemW = width - 80;
            const itemH = 96;
            const onEnter =
                room.name === '同乡场'
                    ? () => GameRouter.goOnlineQuickMatch()
                    : () => GameRouter.goOnlineCreateRoom();
            const item = UIFactory.createTappableRow(panel, itemW, itemH, onEnter, room.name);
            item.setPosition(0, 24 - index * 106, 0);

            UIFactory.drawRoundRect(
                item,
                itemW,
                itemH,
                GameTheme.radius.lg,
                GameTheme.colors.panelLight,
                GameTheme.colors.panelStrokeDim,
                1.5,
            );

            const stripe = UIFactory.createNode('Stripe', 8, itemH - 28, item);
            stripe.setPosition(-itemW * 0.5 + 24, 0, 0);
            UIFactory.drawRoundRect(stripe, 8, itemH - 28, 4, room.accentStroke, undefined);

            const icon = UIFactory.createNode('Icon', 52, 52, item);
            icon.setPosition(-itemW * 0.38, 0, 0);
            UIFactory.drawRoundRect(icon, 52, 52, 26, room.accent, room.accentStroke, 2);
            UIFactory.createLabel(icon, room.name.charAt(0), 26, GameTheme.colors.textPrimary, 0, true);

            const title = UIFactory.createNode('Title', 220, 40, item);
            title.setPosition(-itemW * 0.14, 14, 0);
            const titleLabel = title.addComponent(Label);
            titleLabel.string = room.name;
            UIFactory.applyLabelStyle(titleLabel, 30, GameTheme.colors.textPrimary, true, Label.HorizontalAlign.LEFT);

            const desc = UIFactory.createNode('Desc', 300, 32, item);
            desc.setPosition(-itemW * 0.08, -18, 0);
            const descLabel = desc.addComponent(Label);
            descLabel.string = room.desc;
            UIFactory.applyLabelStyle(descLabel, 20, GameTheme.colors.textSecondary, false, Label.HorizontalAlign.LEFT);

            UIFactory.createPillBadge(
                item,
                room.tag,
                72,
                30,
                room.accent,
                GameTheme.colors.textPrimary,
                itemW * 0.22,
                22,
            );

            const entry = UIFactory.createSecondaryButton(item, '进入', 118, 48, onEnter, 0);
            entry.setPosition(itemW * 0.3, 0, 0);
            UIInteract.popIn(item, index * 0.06, 0.94);
        });
    }

    private buildBottomTabs(parent: Node, width: number): void {
        const dock = UIFactory.createBottomDock(parent, width, 108, -576);
        dock.name = 'Tabs';

        const labels = ['大厅', '战绩', '设置'];
        labels.forEach((text, i) => {
            const tab = UIFactory.createNode(text, width / 3, 88, dock);
            tab.setPosition((i - 1) * (width / 3), 6, 0);
            const active = i === 0;
            if (active) {
                const activeBg = UIFactory.createNode('ActiveBg', width / 3 - 36, 56, tab);
                UIFactory.drawRoundRect(
                    activeBg,
                    width / 3 - 36,
                    56,
                    28,
                    GameTheme.colors.panelLight,
                    GameTheme.colors.panelStroke,
                    1.5,
                );
                const dot = UIFactory.createNode('Dot', 26, 4, tab);
                dot.setPosition(0, 18, 0);
                UIFactory.drawRoundRect(dot, 26, 4, 2, GameTheme.colors.gold, undefined);
            }
            UIFactory.createLabel(
                tab,
                text,
                24,
                active ? GameTheme.colors.gold : GameTheme.colors.textMuted,
                -6,
                active,
            );
        });
    }
}
