import { _decorator, Color, Component, Label, Node } from 'cc';
import { CardView } from '../components/CardView';
import { GameRouter } from '../GameRouter';
import { GameTheme } from '../GameTheme';
import { UIInteract } from '../UIInteract';
import { UIFactory } from '../UIFactory';
import { GameContext } from '../game/GameContext';
import { GameSession, HUMAN_SEAT } from '../game/GameSession';
import type { PlayingCard } from '../game/PlayingCard';
import { pickAiPlay } from '../game/SimpleAI';
import { NetClient } from '../net/NetClient';
import type { RoomStatePayload } from '../net/Protocol';
import type { CardRank, CardSuit } from '../game/QuXianPengYouRules';

const { ccclass } = _decorator;

@ccclass('TableScene')
export class TableScene extends Component {
    private session = new GameSession();
    private selectedIds = new Set<string>();
    private handRoot: Node | null = null;
    private pileRoot: Node | null = null;
    private msgLabel: Label | null = null;
    private cheBtn: Node | null = null;
    private seatRoot: Node | null = null;
    private debugRoot: Node | null = null;
    private titleLabel: Label | null = null;
    private aiTimer = 0;
    private settleRoot: Node | null = null;
    private tableRoot: Node | null = null;
    private passBtn: Node | null = null;
    private hintBtn: Node | null = null;
    private playBtn: Node | null = null;
    private net: NetClient | null = null;
    private onlineFallback = false;
    private onlineCanChe = false;

    onLoad(): void {
        this.buildUi();
    }

    start(): void {
        if (!this.node.getChildByName('TableRoot')) {
            this.buildUi();
        }
    }

    buildUi(): void {
        if (this.node.getChildByName('TableRoot')) {
            return;
        }
        try {
            this.doBuildUi();
        } catch (e) {
            console.error('[TableScene] buildUi 失败:', e);
        }
    }

    private doBuildUi(): void {
        UIFactory.setupSceneHost(this.node);
        this.session.start({ localSeat: GameContext.mySeat || HUMAN_SEAT });
        const size = UIFactory.getVisibleSize();
        const root = UIFactory.createNode('TableRoot', size.width, size.height, this.node);
        UIFactory.stretchFull(root);
        this.tableRoot = root;

        UIFactory.createCinematicBackground(root, size.width, size.height);
        this.buildHeader(root, size.width);
        this.buildTable(root, size.width);
        this.seatRoot = UIFactory.createNode('Seats', size.width, 580, root);
        this.seatRoot.setPosition(0, 92, 0);

        this.pileRoot = UIFactory.createNode('Pile', 400, 140, root);
        this.pileRoot.setPosition(0, 120, 0);

        this.handRoot = UIFactory.createNode('Hand', size.width - 48, 180, root);
        this.handRoot.setPosition(0, -390, 0);
        this.buildActions(root, size.width);
        if (GameContext.debugPanel) {
            this.buildDebugPanel(root, size.width);
        }
        UIFactory.applyLayer(root);
        this.scheduleOnce(() => this.refreshAllStaggered(), 0.08);
        if (GameContext.isOnline) {
            this.bootstrapOnline();
        }
    }

    private bootstrapOnline(): void {
        const client = new NetClient();
        this.net = client;
        client.onError = (msg) => {
            if (this.msgLabel) {
                this.msgLabel.string = msg;
            }
        };
        client.onState = (state) => this.applyOnlineState(state);
        client
            .connect()
            .then(() => {
                if (GameContext.onlineQuickMatch) {
                    client.quickMatch();
                } else if (GameContext.onlineRoomCode) {
                    client.createRoom('乡里玩家', GameContext.onlineRoomCode);
                    client.fillAiAndStart();
                } else {
                    client.quickMatch();
                }
            })
            .catch(() => {
                this.onlineFallback = true;
                this.net = null;
                GameContext.enterVsAi();
                this.session.start({ localSeat: HUMAN_SEAT });
                if (this.msgLabel) {
                    this.msgLabel.string = '联网失败，已回退本地人机场';
                }
                this.refreshAll();
            });
    }

    private applyOnlineState(state: RoomStatePayload): void {
        this.session.localSeat = state.mySeat;
        GameContext.mySeat = state.mySeat;
        this.session.currentSeat = state.currentSeat;
        this.session.message = state.message;
        this.session.phase = state.phase === 'ended' ? 'ended' : 'playing';
        this.session.settle = state.settle;
        this.session.winnerSeat = state.settle?.winnerSeat ?? -1;
        this.onlineCanChe = state.canChe;

        // 同步座位名与张数（手牌仅本座完整）
        state.seats.forEach((seat) => {
            const p = this.session.players[seat.seat];
            if (!p) {
                return;
            }
            p.name = seat.name;
            p.isHuman = seat.isHuman;
            p.finishPlace = seat.finishPlace;
            p.score = seat.score;
            if (seat.seat === state.mySeat) {
                p.hand = state.myHand.map((c) => ({
                    id: c.id,
                    rank: c.rank as CardRank,
                    suit: c.suit as CardSuit,
                }));
            } else {
                // 占位牌，仅保留张数
                p.hand = Array.from({ length: seat.cardCount }, (_, i) => ({
                    id: `hid_${seat.seat}_${i}`,
                    rank: '3' as CardRank,
                    suit: '♠' as CardSuit,
                }));
            }
        });

        if (state.lastPlay) {
            this.session.lastPlay = {
                cards: state.lastPlay.map((c) => ({
                    id: c.id,
                    rank: c.rank as CardRank,
                    suit: c.suit as CardSuit,
                })),
                normalType: state.lastPlay.length === 2 ? 'pair' : 'single',
            };
        } else {
            this.session.lastPlay = null;
        }

        this.refreshAll();
    }

    update(dt: number): void {
        if (this.session.phase !== 'playing' || this.session.currentSeat === this.session.localSeat) {
            return;
        }
        if (this.net && !this.onlineFallback) {
            return;
        }
        this.aiTimer += dt;
        if (this.aiTimer >= GameContext.aiThinkSeconds) {
            this.aiTimer = 0;
            this.session.tickAi();
            this.refreshAll();
        }
    }

    private buildHeader(parent: Node, width: number): void {
        const bar = UIFactory.createTopBar(parent, width, 568);
        bar.name = 'Header';

        const back = UIFactory.createGameButton(bar, '返回', 104, 48, 'secondary', () => GameRouter.goLobby());
        back.setPosition(-width * 0.35, 0, 0);

        const titleNode = UIFactory.createNode('TitleText', 380, 36, bar);
        titleNode.setPosition(0, 10, 0);
        this.titleLabel = titleNode.addComponent(Label);
        this.titleLabel.string = GameContext.isOnline
            ? `联网房 ${GameContext.onlineRoomCode || ''}`.trim()
            : GameContext.isVsAi
              ? '人机场'
              : GameTheme.appName;
        UIFactory.applyLabelStyle(this.titleLabel, 26, GameTheme.colors.goldLight, true);

        const toast = UIFactory.createStatusToast(
            parent,
            GameContext.isOnline
                ? '联网对局'
                : GameContext.isVsAi
                  ? '你 · 对 · 3 台电脑'
                  : '',
            510,
        );
        this.msgLabel = toast.label;

        if (GameContext.isVsAi || GameContext.isOnline) {
            UIFactory.createPillBadge(
                bar,
                GameContext.isOnline ? '联网' : '练牌桌',
                92,
                34,
                new Color(0, 0, 0, 86),
                GameTheme.colors.textPrimary,
                width * 0.33,
                0,
            );
        }
    }

    private buildDebugPanel(parent: Node, width: number): void {
        this.debugRoot = UIFactory.createSurface(parent, 'DebugPanel', width - 36, 112, 462);
        UIFactory.createLabel(this.debugRoot, '调试工具', 20, GameTheme.colors.gold, 44, true);

        const mkBtn = (text: string, x: number, y: number, onTap: () => void): void => {
            const btn = UIFactory.createGameButton(this.debugRoot!, text, 136, 36, 'secondary', onTap);
            btn.setPosition(x, y, 0);
        };

        mkBtn('新一局', -158, 8, () => this.onRestart());
        mkBtn('看电脑牌', 0, 8, () => this.onToggleAiHands());
        mkBtn('AI加速', 158, 8, () => this.onToggleAiSpeed());
        mkBtn('轮到我', -158, -36, () => this.onForceMyTurn());
        mkBtn('我先出', 0, -36, () => this.onForceLead());
    }

    private onForceMyTurn(): void {
        this.session.currentSeat = HUMAN_SEAT;
        this.session.message = '调试：轮到你出牌（可压上家或首家出）';
        this.aiTimer = 0;
        this.refreshAll();
    }

    private onForceLead(): void {
        this.session.currentSeat = HUMAN_SEAT;
        this.session.lastPlay = null;
        this.session.lastPlaySeat = -1;
        this.session.passStreak = 0;
        this.session.isFirstResponseOnTrick = false;
        this.session.message = '调试：请你首家出牌';
        this.aiTimer = 0;
        this.refreshAll();
    }

    private onRestart(): void {
        this.selectedIds.clear();
        this.aiTimer = 0;
        if (this.net && !this.onlineFallback) {
            this.net.restart();
            return;
        }
        this.session.restart();
        this.refreshAll();
    }

    private onToggleAiHands(): void {
        GameContext.showAiHands = !GameContext.showAiHands;
        this.refreshAll();
    }

    private onToggleAiSpeed(): void {
        GameContext.aiThinkSeconds = GameContext.aiThinkSeconds <= 0.35 ? 0.7 : 0.25;
        if (this.msgLabel) {
            this.msgLabel.string = `AI间隔 ${GameContext.aiThinkSeconds.toFixed(2)} 秒`;
        }
    }

    private buildTable(parent: Node, width: number): void {
        const { root } = UIFactory.createWoodTable(parent, width * 0.82, 460, 60);
        root.name = 'Table';
    }

    private buildSeats(parent: Node, width: number): void {
        const positions = [
            { x: 0, y: 230 },
            { x: width * 0.34, y: 20 },
            { x: -width * 0.34, y: 20 },
            { x: 0, y: -200 },
        ];
        this.session.players.forEach((p, i) => {
            const isSelf = i === this.session.localSeat;
            const displayName = isSelf ? '我' : p.name;
            const { root, nameLabel, countLabel, turnRing } = UIFactory.createSeatChip(
                parent,
                `Seat_${i}`,
                displayName,
                isSelf,
            );
            root.setPosition(positions[i].x, positions[i].y, 0);
            countLabel.string = `${p.hand.length} 张`;

            const active = i === this.session.currentSeat;
            turnRing.active = active;
            if (active) {
                UIInteract.startPulse(turnRing, 1.02);
            }

            if (GameContext.showAiHands && !p.isHuman && p.hand.length > 0) {
                const preview = p.hand
                    .slice(0, 6)
                    .map((c) => `${c.suit}${c.rank}`)
                    .join(' ');
                nameLabel.string = p.hand.length > 6 ? preview + '…' : preview;
                nameLabel.color = GameTheme.colors.gold;
            }
        });
    }

    private buildActions(parent: Node, width: number): void {
        const dock = UIFactory.createActionDock(parent, width, -548);
        dock.name = 'Actions';

        this.passBtn = UIFactory.createGameButton(dock, '不出', 116, 60, 'secondary', () => this.onPass());
        this.passBtn.setPosition(-228, 0, 0);

        this.hintBtn = UIFactory.createGameButton(dock, '提示', 116, 60, 'secondary', () => this.onHint());
        this.hintBtn.setPosition(-88, 0, 0);

        this.cheBtn = UIFactory.createGameButton(dock, '扯', 98, 60, 'danger', () => this.onChe());
        this.cheBtn.setPosition(52, 0, 0);

        this.playBtn = UIFactory.createGameButton(dock, '出牌', 168, 66, 'primary', () => this.onPlay());
        this.playBtn.setPosition(212, 0, 0);
    }

    private onToggleCard(id: string): void {
        if (this.session.currentSeat !== this.session.localSeat || this.session.phase !== 'playing') {
            return;
        }
        if (this.selectedIds.has(id)) {
            this.selectedIds.delete(id);
        } else {
            this.selectedIds.add(id);
        }
        this.refreshHand();
    }

    private onPlay(): void {
        if (this.session.currentSeat !== this.session.localSeat) {
            return;
        }
        const cards = this.getSelectedCards();
        if (cards.length === 0) {
            return;
        }
        if (this.net && !this.onlineFallback) {
            this.net.play(cards.map((c) => c.id));
            this.selectedIds.clear();
            return;
        }
        if (this.session.tryPlay(this.session.localSeat, cards)) {
            this.selectedIds.clear();
            this.refreshAll();
            this.runAiUntilHuman();
        } else if (this.msgLabel) {
            this.msgLabel.string = '牌型不合法或压不过上家';
            if (this.playBtn) {
                UIInteract.shake(this.playBtn);
            }
        }
    }

    private onPass(): void {
        if (this.session.currentSeat !== this.session.localSeat) {
            return;
        }
        if (this.net && !this.onlineFallback) {
            this.net.pass();
            this.selectedIds.clear();
            return;
        }
        if (this.session.tryPass(this.session.localSeat)) {
            this.selectedIds.clear();
            this.refreshAll();
            this.runAiUntilHuman();
        }
    }

    private onChe(): void {
        if (this.net && !this.onlineFallback) {
            this.net.che();
            this.selectedIds.clear();
            return;
        }
        if (this.session.tryChe()) {
            this.selectedIds.clear();
            this.refreshAll();
            this.runAiUntilHuman();
        }
    }

    /** 你出牌后连续推进电脑回合（仍受 AI 间隔限制，在 update 里执行） */
    private runAiUntilHuman(): void {
        this.aiTimer = GameContext.aiThinkSeconds;
    }

    private onHint(): void {
        if (this.session.currentSeat !== this.session.localSeat) {
            return;
        }
        const hand = this.session.human.hand;
        const play = pickAiPlay(hand, this.session.lastPlay, this.session.lastPlay?.cheLocked ?? false);
        this.selectedIds.clear();
        if (play) {
            play.forEach((c) => this.selectedIds.add(c.id));
        }
        this.refreshHand();
    }

    private getSelectedCards(): PlayingCard[] {
        return this.session.human.hand.filter((c) => this.selectedIds.has(c.id));
    }

    private isCheAvailable(): boolean {
        if (this.net && !this.onlineFallback) {
            return this.onlineCanChe;
        }
        return this.session.canHumanChe();
    }

    private refreshAll(): void {
        if (this.msgLabel) {
            this.msgLabel.string = this.session.message;
        }
        if (this.cheBtn) {
            this.cheBtn.active = this.isCheAvailable();
        }
        this.refreshActionBar();
        this.refreshPile();
        this.refreshHand();
        this.rebuildSeats();
        this.refreshSettle();
    }

    /** 首帧分步刷新，减轻一次性创建大量 Sprite 的压力 */
    private refreshAllStaggered(): void {
        if (this.msgLabel) {
            this.msgLabel.string = this.session.message;
        }
        if (this.cheBtn) {
            this.cheBtn.active = this.isCheAvailable();
        }
        this.refreshActionBar();
        this.rebuildSeats();
        this.scheduleOnce(() => this.refreshPile(), 0.05);
        this.scheduleOnce(() => this.refreshHand(true), 0.1);
    }

    private rebuildSeats(): void {
        if (!this.seatRoot) {
            return;
        }
        this.seatRoot.removeAllChildren();
        const size = UIFactory.getVisibleSize();
        this.buildSeats(this.seatRoot, size.width);
    }

    private refreshActionBar(): void {
        const myTurn = this.session.currentSeat === this.session.localSeat && this.session.phase === 'playing';
        const canAct = (btn: Node | null): void => {
            if (btn) {
                UIFactory.setButtonEnabled(btn, myTurn);
            }
        };
        canAct(this.passBtn);
        canAct(this.hintBtn);
        canAct(this.playBtn);
        if (this.cheBtn) {
            this.cheBtn.active = myTurn && this.isCheAvailable();
        }
    }

    private refreshPile(): void {
        if (!this.pileRoot) {
            return;
        }
        this.pileRoot.removeAllChildren();
        const play = this.session.lastPlay;
        if (!play) {
            const hint = UIFactory.createNode('PileHint', 232, 56, this.pileRoot);
            UIFactory.drawRoundRect(
                hint,
                232,
                56,
                28,
                GameTheme.colors.panelSoft,
                GameTheme.colors.panelStroke,
                1.5,
            );
            UIFactory.createLabel(hint, '等待首家出牌', 22, GameTheme.colors.textSecondary);
            return;
        }
        const gap = 42;
        const startX = -((play.cards.length - 1) * gap) / 2;
        play.cards.forEach((c, i) => {
            const viewComp = CardView.create(this.pileRoot!, c, true);
            viewComp.node.setScale(0.78, 0.78, 1);
            viewComp.node.setPosition(startX + i * gap, 0, 0);
            UIInteract.popIn(viewComp.node, i * 0.04);
        });
        const desc = play.cheLocked
            ? '扯 · 仅炸弹可压'
            : play.bombLevel
              ? `炸弹 Lv${play.bombLevel}`
              : play.normalType === 'pair'
                ? '对子'
                : '单牌';
        UIFactory.createLabel(this.pileRoot, desc, 20, GameTheme.colors.gold, -78, true);
    }

    private refreshHand(animateIn = false): void {
        if (!this.handRoot) {
            return;
        }
        this.handRoot.removeAllChildren();
        const hand = this.session.human.hand;
        const n = hand.length;
        const gap = Math.min(54, 620 / Math.max(n, 1));
        const maxFan = Math.min(42, n * 3.2);
        const startX = -((n - 1) * gap) / 2;
        const mid = n > 1 ? (n - 1) / 2 : 1;

        hand.forEach((card, i) => {
            const viewComp = CardView.create(this.handRoot!, card, true, (id) => this.onToggleCard(id));
            const selected = this.selectedIds.has(card.id);
            const baseY = 0;
            const offset = i - mid;
            const fanAngle = n > 1 ? (offset / mid) * maxFan * 0.5 : 0;
            const fanY = Math.abs(offset) * 2.5;
            const x = startX + i * gap;
            const restY = baseY - fanY;

            viewComp.setBaseY(restY);
            viewComp.node.setPosition(x, restY, 0);
            viewComp.node.setRotationFromEuler(0, 0, fanAngle);
            viewComp.node.setScale(0.94, 0.94, 1);
            viewComp.setSelected(selected);

            if (animateIn) {
                UIInteract.popIn(viewComp.node, i * 0.02, 0.9);
            }
        });
    }

    private refreshSettle(): void {
        if (this.session.phase !== 'ended' || !this.session.settle) {
            if (this.settleRoot) {
                this.settleRoot.destroy();
                this.settleRoot = null;
            }
            return;
        }
        if (this.settleRoot || !this.tableRoot) {
            return;
        }
        this.showSettlePanel(this.tableRoot);
    }

    private showSettlePanel(parent: Node): void {
        const settle = this.session.settle;
        if (!settle) {
            return;
        }
        const size = UIFactory.getVisibleSize();
        const root = UIFactory.createNode('SettlePanel', size.width, size.height, parent);
        this.settleRoot = root;
        UIFactory.drawRoundRect(root, size.width, size.height, 0, new Color(0, 0, 0, 160), undefined, 0);

        const panel = UIFactory.createGlassPanel(root, size.width - 72, 420, GameTheme.radius.xl, 40);
        UIFactory.createLabel(panel, '本局结算', 34, GameTheme.colors.goldLight, 160, true);
        const winner = settle.rankings.find((r) => r.place === 1);
        UIFactory.createLabel(
            panel,
            winner ? `${winner.name} 获胜` : '对局结束',
            26,
            GameTheme.colors.textPrimary,
            118,
            true,
        );

        settle.rankings.forEach((row, i) => {
            const line = `${row.place}. ${row.name}  ${row.score >= 0 ? '+' : ''}${row.score}分  剩${row.cardsLeft}张`;
            UIFactory.createLabel(panel, line, 22, GameTheme.colors.textSecondary, 70 - i * 36);
        });

        UIFactory.createGameButton(panel, '再来一局', 240, 60, 'primary', () => this.onRestartFromSettle()).setPosition(
            -130,
            -150,
            0,
        );
        UIFactory.createGameButton(panel, '回大厅', 200, 60, 'secondary', () => GameRouter.goLobby()).setPosition(
            140,
            -150,
            0,
        );
    }

    private onRestartFromSettle(): void {
        if (this.settleRoot) {
            this.settleRoot.destroy();
            this.settleRoot = null;
        }
        this.onRestart();
    }
}
