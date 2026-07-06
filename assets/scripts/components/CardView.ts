import { _decorator, Color, Component, Graphics, Label, Node, UITransform } from 'cc';
import { GameTheme } from '../GameTheme';
import { UIInteract } from '../UIInteract';
import { UIFactory } from '../UIFactory';
import type { PlayingCard } from '../game/PlayingCard';

const { ccclass, property } = _decorator;

export type CardSuit = '♠' | '♥' | '♣' | '♦';
export type CardRank = '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A' | '2';

export interface CardData {
    rank: CardRank;
    suit?: CardSuit;
}

@ccclass('CardView')
export class CardView extends Component {
    @property
    cardWidth = 96;

    @property
    cardHeight = 136;

    cardId = '';
    selected = false;
    onToggle: ((id: string) => void) | null = null;
    private faceNode: Node | null = null;
    private selectionRing: Node | null = null;
    private baseY = 0;

    setCard(data: CardData, faceUp = true): void {
        this.node.removeAllChildren();
        this.faceNode = null;
        this.selectionRing = null;

        const transform = this.node.getComponent(UITransform) ?? this.node.addComponent(UITransform);
        transform.setContentSize(this.cardWidth, this.cardHeight);
        transform.setAnchorPoint(0.5, 0.5);

        UIFactory.drawDropShadow(this.node, this.cardWidth + 8, this.cardHeight + 8, 12, -10, 96);

        this.faceNode = UIFactory.createNode('Face', this.cardWidth, this.cardHeight, this.node);

        if (!faceUp) {
            this.drawBack();
        } else {
            this.drawFace(data);
        }
        this.refreshSelection();
    }

    bindPlayingCard(card: PlayingCard, faceUp = true): void {
        this.cardId = card.id;
        this.setCard({ rank: card.rank, suit: card.suit }, faceUp);
    }

    setBaseY(y: number): void {
        this.baseY = y;
    }

    setSelected(value: boolean): void {
        if (this.selected === value) {
            return;
        }
        this.selected = value;
        this.refreshSelection();
        UIInteract.liftCard(this.node, value, this.baseY);
    }

    private refreshSelection(): void {
        if (this.selectionRing) {
            this.selectionRing.destroy();
            this.selectionRing = null;
        }
        if (!this.selected) {
            return;
        }
        this.selectionRing = UIFactory.createColorBlock(
            this.node,
            this.cardWidth + 18,
            this.cardHeight + 18,
            GameTheme.colors.cardSelectGlow,
            GameTheme.colors.gold,
            'SelectRing',
            14,
        );
        this.selectionRing.setSiblingIndex(0);
        const glow = UIFactory.createNode('SelectGlow', this.cardWidth + 8, this.cardHeight + 8, this.node);
        glow.setSiblingIndex(0);
        UIFactory.drawRoundRect(glow, this.cardWidth + 8, this.cardHeight + 8, 14, new Color(255, 220, 140, 32), undefined, 0);
    }

    private drawBack(): void {
        if (!this.faceNode) {
            return;
        }
        UIFactory.drawRoundRect(
            this.faceNode,
            this.cardWidth,
            this.cardHeight,
            14,
            GameTheme.colors.cardBack,
            GameTheme.colors.goldDark,
            2.5,
        );
        const inner = UIFactory.createNode('BackInner', this.cardWidth - 12, this.cardHeight - 12, this.faceNode);
        UIFactory.drawRoundRect(
            inner,
            this.cardWidth - 12,
            this.cardHeight - 12,
            11,
            GameTheme.colors.cardBackHi,
            new Color(255, 232, 186, 48),
            1.2,
        );
        const pattern = UIFactory.createNode('Pattern', this.cardWidth, this.cardHeight, this.faceNode);
        const g = pattern.addComponent(Graphics);
        g.strokeColor = new Color(255, 232, 186, 38);
        g.lineWidth = 1.2;
        const w = this.cardWidth * 0.28;
        const h = this.cardHeight * 0.28;
        g.roundRect(-w, -h, w * 2, h * 2, 8);
        g.stroke();
        g.moveTo(-w, 0);
        g.lineTo(w, 0);
        g.moveTo(0, -h);
        g.lineTo(0, h);
        g.stroke();
        UIFactory.createLabel(this.faceNode, '朋友', 30, GameTheme.colors.goldLight, 0, true);
    }

    private drawFace(data: CardData): void {
        if (!this.faceNode) {
            return;
        }
        UIFactory.drawRoundRect(
            this.faceNode,
            this.cardWidth,
            this.cardHeight,
            14,
            GameTheme.colors.cardFace,
            GameTheme.colors.cardFaceStroke,
            1.5,
        );
        const inner = UIFactory.createNode('FaceInner', this.cardWidth - 12, this.cardHeight - 12, this.faceNode);
        UIFactory.drawRoundRect(
            inner,
            this.cardWidth - 12,
            this.cardHeight - 12,
            11,
            new Color(0, 0, 0, 0),
            new Color(172, 156, 136, 72),
            1,
        );
        const hi = UIFactory.createNode('FaceHi', this.cardWidth - 14, 16, this.faceNode);
        hi.setPosition(0, this.cardHeight * 0.5 - 14, 0);
        UIFactory.drawRoundRect(hi, this.cardWidth - 14, 16, 7, GameTheme.colors.shineStrong, undefined, 0);

        const isRed = data.suit === '♥' || data.suit === '♦';
        const color = isRed ? GameTheme.colors.red : GameTheme.colors.black;
        const rankFontSize = data.rank === '10' ? 22 : 28;

        const rankNode = UIFactory.createNode('Rank', 44, 34, this.faceNode);
        rankNode.setPosition(-this.cardWidth * 0.3, this.cardHeight * 0.3, 0);
        const rankLabel = rankNode.addComponent(Label);
        rankLabel.string = data.rank;
        UIFactory.applyLabelStyle(rankLabel, rankFontSize, color, true, Label.HorizontalAlign.LEFT);

        if (data.suit) {
            const suitSmall = UIFactory.createNode('SuitSmall', 30, 24, this.faceNode);
            suitSmall.setPosition(-this.cardWidth * 0.3, this.cardHeight * 0.1, 0);
            const suitSmallLabel = suitSmall.addComponent(Label);
            suitSmallLabel.string = data.suit;
            UIFactory.applyLabelStyle(suitSmallLabel, 20, color, false, Label.HorizontalAlign.LEFT);

            const bottomRank = UIFactory.createNode('BottomRank', 44, 34, this.faceNode);
            bottomRank.setPosition(this.cardWidth * 0.3, -this.cardHeight * 0.28, 0);
            bottomRank.setRotationFromEuler(0, 0, 180);
            const bottomRankLabel = bottomRank.addComponent(Label);
            bottomRankLabel.string = data.rank;
            UIFactory.applyLabelStyle(bottomRankLabel, rankFontSize - 2, color, true, Label.HorizontalAlign.LEFT);

            const center = UIFactory.createNode('Center', this.cardWidth, 60, this.faceNode);
            center.setPosition(0, 2, 0);
            const centerLabel = center.addComponent(Label);
            centerLabel.string = data.suit;
            UIFactory.applyLabelStyle(centerLabel, 52, new Color(color.r, color.g, color.b, 200));
        }
    }

    static create(
        parent: Node,
        card: PlayingCard,
        faceUp = true,
        onToggle?: (id: string) => void,
    ): CardView {
        const node = UIFactory.createNode(`Card_${card.id}`, 96, 136, parent);
        const view = node.addComponent(CardView);
        view.onToggle = onToggle ?? null;
        view.bindPlayingCard(card, faceUp);
        node.on(Node.EventType.TOUCH_END, () => {
            view.onToggle?.(view.cardId);
        });
        UIFactory.addPressFeedback(node);
        return view;
    }
}
