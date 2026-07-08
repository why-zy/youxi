import { _decorator, Component, Label, Node } from 'cc';
import { CardView } from '../components/CardView';
import { GameRouter } from '../GameRouter';
import { GameTheme } from '../GameTheme';
import { UIInteract } from '../UIInteract';
import { UIFactory } from '../UIFactory';
import { GameContext } from '../game/GameContext';
import { GameSession, HUMAN_SEAT } from '../game/GameSession';
import type { PlayingCard } from '../game/PlayingCard';
import { pickAiPlay } from '../game/SimpleAI';

const { ccclass } = _decorator;

@ccclass('TableScene')
export class TableScene extends Component {
    private session = new GameSession();
    private selectedIds = new Set<string>();
    private handRoot: Node | null = null;
    private pileRoot: Node | null = null;
    private statusToast: { root: Node; label: Label } | null = null;
    private cheBtn: Node | null = null;
    private seatRoot: Node | null = null;
    private debugRoot: Node | null = null;
    private aiTimer = 0;
    private passBtn: Node | null = null;
    private hintBtn: Node | null = null;
    private playBtn: Node | null = null;
    private seatChips: Array<{
        root: Node;
        nameLabel: Label;
        countLabel: Label;
        turnRing: Node;
    }> = [];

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
        this.session.start();
        const size = UIFactory.getVisibleSize();
        const root = UIFactory.createNode('TableRoot', size.width, size.height, this.node);
        UIFactory.stretchFull(root);

        UIFactory.createCinematicBackground(root, size.width, size.height);
        this.buildHeader(root, size.width, size.height);
        this.buildTable(root, size.width);
        this.seatRoot = UIFactory.createNode('Seats', size.width, 560, root);
        this.seatRoot.setPosition(0, 80, 0);

        this.pileRoot = UIFactory.createNode('Pile', 420, 150, root);
        this.pileRoot.setPosition(0, 120, 0);

        this.handRoot = UIFactory.createNode('Hand', size.width - 40, 190, root);
        this.handRoot.setPosition(0, -size.height * 0.5 + 220, 0);
        this.buildActions(root, size.width, size.height);
        if (GameContext.isVsAi && GameContext.debugPanel) {
            this.buildDebugPanel(root, size.width, size.height);
        }
        UIFactory.applyLayer(root);
        this.scheduleOnce(() => this.refreshAllStaggered(), 0.08);
    }

    update(dt: number): void {
        if (this.session.phase !== 'playing' || this.session.currentSeat === HUMAN_SEAT) {
            return;
        }
        this.aiTimer += dt;
        if (this.aiTimer >= GameContext.aiThinkSeconds) {
            this.aiTimer = 0;
            this.session.tickAi();
            this.refreshAll();
        }
    }

    private buildHeader(parent: Node, width: number, height: number): void {
        const bar = UIFactory.createTopBar(parent, width, height / 2 - 48);
        const back = UIFactory.createGameButton(bar, '返回', 96, 48, 'secondary', () => GameRouter.goLobby(), 0);
        back.setPosition(-width / 2 + 72, 0, 0);

        this.statusToast = UIFactory.createStatusToast(bar, this.session.message || '准备开局', 0);
        this.statusToast.root.setPosition(40, 0, 0);
    }

    private buildDebugPanel(parent: Node, width: number, height: number): void {
        this.debugRoot = UIFactory.createSurface(parent, 'DebugPanel', width - 36, 88, height * 0.5 - 180, false);
        UIFactory.createLabel(this.debugRoot, '调试', GameTheme.typography.caption, GameTheme.brand.gold, 30, true);

        const mkBtn = (text: string, x: number, y: number, onTap: () => void): void => {
            const btn = UIFactory.createGameButton(this.debugRoot!, text, 120, 32, 'secondary', onTap, 0);
            btn.setPosition(x, y, 0);
        };

        mkBtn('新一局', -180, -8, () => this.onRestart());
        mkBtn('看牌', -60, -8, () => this.onToggleAiHands());
        mkBtn('加速', 60, -8, () => this.onToggleAiSpeed());
        mkBtn('轮到我', 180, -8, () => this.onForceMyTurn());
    }

    private onForceMyTurn(): void {
        this.session.currentSeat = HUMAN_SEAT;
        this.session.message = '调试：轮到你出牌';
        this.aiTimer = 0;
        this.refreshAll();
    }

    private onRestart(): void {
        this.selectedIds.clear();
        this.aiTimer = 0;
        this.session.restart();
        this.refreshAll();
    }

    private onToggleAiHands(): void {
        GameContext.showAiHands = !GameContext.showAiHands;
        this.refreshAll();
    }

    private onToggleAiSpeed(): void {
        GameContext.aiThinkSeconds = GameContext.aiThinkSeconds <= 0.35 ? 0.7 : 0.25;
        this.showStatus(`AI 间隔 ${GameContext.aiThinkSeconds.toFixed(2)} 秒`);
    }

    private buildTable(parent: Node, width: number): void {
        const tableW = width * 0.82;
        const tableH = 460;
        UIFactory.createWoodTable(parent, tableW, tableH, 60);
    }

    private buildSeats(parent: Node, width: number): void {
        this.seatChips = [];
        const positions = [
            { x: 0, y: 230 },
            { x: width * 0.34, y: 20 },
            { x: -width * 0.34, y: 20 },
            { x: 0, y: -200 },
        ];
        this.session.players.forEach((p, i) => {
            const chip = UIFactory.createSeatChip(parent, `Seat_${i}`, p.name, p.isHuman);
            chip.root.setPosition(positions[i].x, positions[i].y, 0);
            const tag = p.isHuman ? '我' : '电脑';
            chip.countLabel.string = `${tag} · ${p.hand.length} 张`;
            chip.turnRing.active = i === this.session.currentSeat;
            if (i === this.session.currentSeat) {
                UIInteract.startPulse(chip.turnRing, 1.02);
            }
            if (GameContext.showAiHands && !p.isHuman && p.hand.length > 0) {
                const preview = p.hand
                    .slice(0, 5)
                    .map((c) => `${c.suit}${c.rank}`)
                    .join(' ');
                chip.nameLabel.string = preview + (p.hand.length > 5 ? '…' : '');
            }
            this.seatChips.push(chip);
        });
    }

    private buildActions(parent: Node, width: number, height: number): void {
        const dock = UIFactory.createActionDock(parent, width, -height / 2 + 56);
        const gap = GameTheme.touch.gap;
        const btnW = 112;
        const btnH = 52;
        const startX = -((btnW + gap) * 1.5);

        this.passBtn = UIFactory.createGameButton(dock, '不出', btnW, btnH, 'secondary', () => this.onPass(), 0);
        this.passBtn.setPosition(startX, 0, 0);

        this.hintBtn = UIFactory.createGameButton(dock, '提示', btnW, btnH, 'secondary', () => this.onHint(), 0);
        this.hintBtn.setPosition(startX + btnW + gap, 0, 0);

        this.cheBtn = UIFactory.createGameButton(dock, '扯', 96, btnH, 'danger', () => this.onChe(), 0);
        this.cheBtn.setPosition(startX + (btnW + gap) * 2 + 8, 0, 0);

        this.playBtn = UIFactory.createGameButton(dock, '出牌', 148, 56, 'primary', () => this.onPlay(), 0);
        this.playBtn.setPosition(startX + (btnW + gap) * 3 + 24, 0, 0);
    }

    private onToggleCard(id: string): void {
        if (this.session.currentSeat !== HUMAN_SEAT || this.session.phase !== 'playing') {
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
        if (this.session.currentSeat !== HUMAN_SEAT) {
            return;
        }
        const cards = this.getSelectedCards();
        if (cards.length === 0) {
            return;
        }
        if (this.session.tryPlay(HUMAN_SEAT, cards)) {
            this.selectedIds.clear();
            this.refreshAll();
            this.runAiUntilHuman();
        } else {
            this.showStatus('牌型不合法或压不过上家');
            if (this.playBtn) {
                UIInteract.shake(this.playBtn);
            }
        }
    }

    private onPass(): void {
        if (this.session.currentSeat !== HUMAN_SEAT) {
            return;
        }
        if (this.session.tryPass(HUMAN_SEAT)) {
            this.selectedIds.clear();
            this.refreshAll();
            this.runAiUntilHuman();
        }
    }

    private onChe(): void {
        if (this.session.tryChe()) {
            this.selectedIds.clear();
            this.refreshAll();
            this.runAiUntilHuman();
        }
    }

    private runAiUntilHuman(): void {
        this.aiTimer = GameContext.aiThinkSeconds;
    }

    private onHint(): void {
        if (this.session.currentSeat !== HUMAN_SEAT) {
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

    private showStatus(text: string): void {
        if (!this.statusToast) {
            return;
        }
        UIInteract.showToast(this.statusToast.root, this.statusToast.label, text);
    }

    private refreshAll(): void {
        if (this.statusToast) {
            this.statusToast.label.string = this.session.message;
        }
        if (this.cheBtn) {
            this.cheBtn.active = this.session.canHumanChe();
        }
        this.refreshActionBar();
        this.refreshPile();
        this.refreshHand();
        this.rebuildSeats();
    }

    private refreshAllStaggered(): void {
        if (this.statusToast) {
            this.statusToast.label.string = this.session.message;
        }
        if (this.cheBtn) {
            this.cheBtn.active = this.session.canHumanChe();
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
        this.seatChips = [];
        const size = UIFactory.getVisibleSize();
        this.buildSeats(this.seatRoot, size.width);
    }

    private refreshActionBar(): void {
        const myTurn = this.session.currentSeat === HUMAN_SEAT && this.session.phase === 'playing';
        const canAct = (btn: Node | null): void => {
            if (btn) {
                UIFactory.setButtonEnabled(btn, myTurn);
            }
        };
        canAct(this.passBtn);
        canAct(this.hintBtn);
        canAct(this.playBtn);
        if (this.cheBtn) {
            const cheEnabled = myTurn && this.session.canHumanChe();
            this.cheBtn.active = cheEnabled;
            UIFactory.setButtonEnabled(this.cheBtn, cheEnabled);
        }
    }

    private refreshPile(): void {
        if (!this.pileRoot) {
            return;
        }
        this.pileRoot.removeAllChildren();
        const play = this.session.lastPlay;
        if (!play) {
            const hint = UIFactory.createNode('PileHint', 240, 48, this.pileRoot);
            UIFactory.drawRoundRect(
                hint,
                240,
                48,
                24,
                GameTheme.surface.overlay,
                GameTheme.surface.hairline,
                1,
            );
            UIFactory.createLabel(hint, '等待首家出牌', GameTheme.typography.body, GameTheme.onSurface.secondary);
            return;
        }
        const gap = 44;
        const startX = -((play.cards.length - 1) * gap) / 2;
        const cardNodes: Node[] = [];
        play.cards.forEach((c, i) => {
            const viewComp = CardView.create(this.pileRoot!, c, true);
            viewComp.node.setScale(0.8, 0.8, 1);
            viewComp.node.setPosition(startX + i * gap, 0, 0);
            cardNodes.push(viewComp.node);
        });
        UIInteract.staggerPopIn(cardNodes, 0);

        const desc = play.cheLocked
            ? '扯 · 仅炸弹可压'
            : play.bombLevel
              ? `炸弹 Lv${play.bombLevel}`
              : play.normalType === 'pair'
                ? '对子'
                : '单牌';
        const pill = UIFactory.createNode('TypePill', 120, 32, this.pileRoot);
        pill.setPosition(0, -82, 0);
        UIFactory.drawRoundRect(pill, 120, 32, 16, GameTheme.brand.primaryDark, GameTheme.brand.gold, 1.5);
        UIFactory.createLabel(pill, desc, GameTheme.typography.caption, GameTheme.brand.goldLight, 0, true);
    }

    private refreshHand(animateIn = false): void {
        if (!this.handRoot) {
            return;
        }
        this.handRoot.removeAllChildren();
        const hand = this.session.human.hand;
        const n = hand.length;
        const gap = Math.min(56, 640 / Math.max(n, 1));
        const maxFan = Math.min(40, n * 3);
        const startX = -((n - 1) * gap) / 2;
        const mid = n > 1 ? (n - 1) / 2 : 1;
        const cardNodes: Node[] = [];

        hand.forEach((card, i) => {
            const viewComp = CardView.create(this.handRoot!, card, true, (id) => this.onToggleCard(id));
            const selected = this.selectedIds.has(card.id);
            const offset = i - mid;
            const fanAngle = n > 1 ? (offset / mid) * maxFan * 0.5 : 0;
            const fanY = Math.abs(offset) * 2.2;
            const x = startX + i * gap;
            const restY = -fanY;

            viewComp.setBaseY(restY);
            viewComp.node.setPosition(x, restY, 0);
            viewComp.node.setRotationFromEuler(0, 0, fanAngle);
            viewComp.node.setScale(0.96, 0.96, 1);
            viewComp.setSelected(selected);
            cardNodes.push(viewComp.node);
        });

        if (animateIn) {
            UIInteract.staggerPopIn(cardNodes, 0.04);
        }
    }
}
