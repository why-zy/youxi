import { _decorator, Color, Component, Graphics, Label, Node, UITransform } from 'cc';
import { GameTheme } from '../GameTheme';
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
    cardWidth = 92;

    @property
    cardHeight = 132;

    cardId = '';
    selected = false;
    onToggle: ((id: string) => void) | null = null;
    private faceNode: Node | null = null;
    private selectionRing: Node | null = null;

    setCard(data: CardData, faceUp = true): void {
        this.node.removeAllChildren();
        this.faceNode = null;
        this.selectionRing = null;

        const transform = this.node.getComponent(UITransform) ?? this.node.addComponent(UITransform);
        transform.setContentSize(this.cardWidth, this.cardHeight);
        transform.setAnchorPoint(0.5, 0.5);

        UIFactory.drawDropShadow(this.node, this.cardWidth + 6, this.cardHeight + 6, 10, -8, 82);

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

    setSelected(value: boolean): void {
        this.selected = value;
        this.refreshSelection();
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
            this.cardWidth + 14,
            this.cardHeight + 14,
            new Color(255, 214, 108, 54),
            GameTheme.colors.gold,
            'SelectRing',
            12,
        );
        this.selectionRing.setSiblingIndex(0);
    }

    private drawBack(): void {
        if (!this.faceNode) {
            return;
        }
        UIFactory.drawRoundRect(
            this.faceNode,
            this.cardWidth,
            this.cardHeight,
            12,
            GameTheme.colors.cardBack,
            GameTheme.colors.goldDark,
            2,
        );
        const inner = UIFactory.createNode('BackInner', this.cardWidth - 10, this.cardHeight - 10, this.faceNode);
        UIFactory.drawRoundRect(
            inner,
            this.cardWidth - 10,
            this.cardHeight - 10,
            9,
            new Color(0, 0, 0, 0),
            new Color(255, 232, 186, 52),
            1.2,
        );
        const pattern = UIFactory.createNode('Pattern', this.cardWidth, this.cardHeight, this.faceNode);
        const g = pattern.addComponent(Graphics);
        g.strokeColor = GameTheme.colors.cardBackHi;
        g.lineWidth = 1.5;
        const w = this.cardWidth * 0.32;
        const h = this.cardHeight * 0.32;
        g.moveTo(-w, -h);
        g.lineTo(w, h);
        g.moveTo(w, -h);
        g.lineTo(-w, h);
        g.roundRect(-this.cardWidth * 0.24, -this.cardHeight * 0.18, this.cardWidth * 0.48, this.cardHeight * 0.36, 8);
        g.stroke();
        UIFactory.createLabel(this.faceNode, '朋友', 28, GameTheme.colors.goldLight, 0, true);
    }

    private drawFace(data: CardData): void {
        if (!this.faceNode) {
            return;
        }
        UIFactory.drawRoundRect(
            this.faceNode,
            this.cardWidth,
            this.cardHeight,
            12,
            GameTheme.colors.cardFace,
            GameTheme.colors.cardFaceStroke,
            1.5,
        );
        const inner = UIFactory.createNode('FaceInner', this.cardWidth - 10, this.cardHeight - 10, this.faceNode);
        UIFactory.drawRoundRect(
            inner,
            this.cardWidth - 10,
            this.cardHeight - 10,
            9,
            new Color(0, 0, 0, 0),
            new Color(172, 156, 136, 82),
            1,
        );
        const hi = UIFactory.createNode('FaceHi', this.cardWidth - 10, 14, this.faceNode);
        hi.setPosition(0, this.cardHeight * 0.5 - 12, 0);
        UIFactory.drawRoundRect(hi, this.cardWidth - 10, 14, 6, GameTheme.colors.shine, undefined, 0);

        const isRed = data.suit === '♥' || data.suit === '♦';
        const color = isRed ? GameTheme.colors.red : GameTheme.colors.black;
        const rankFontSize = data.rank === '10' ? 24 : 30;

        const rankNode = UIFactory.createNode('Rank', 40, 32, this.faceNode);
        rankNode.setPosition(-this.cardWidth * 0.28, this.cardHeight * 0.31, 0);
        const rankLabel = rankNode.addComponent(Label);
        rankLabel.string = data.rank;
        UIFactory.applyLabelStyle(rankLabel, rankFontSize, color, true, Label.HorizontalAlign.LEFT);

        if (data.suit) {
            const suitSmall = UIFactory.createNode('SuitSmall', 30, 24, this.faceNode);
            suitSmall.setPosition(-this.cardWidth * 0.28, this.cardHeight * 0.12, 0);
            const suitSmallLabel = suitSmall.addComponent(Label);
            suitSmallLabel.string = data.suit;
            UIFactory.applyLabelStyle(suitSmallLabel, 22, color, false, Label.HorizontalAlign.LEFT);

            const bottomRank = UIFactory.createNode('BottomRank', 40, 32, this.faceNode);
            bottomRank.setPosition(this.cardWidth * 0.28, -this.cardHeight * 0.29, 0);
            const bottomRankLabel = bottomRank.addComponent(Label);
            bottomRankLabel.string = data.rank;
            UIFactory.applyLabelStyle(bottomRankLabel, rankFontSize - 2, color, true, Label.HorizontalAlign.RIGHT);

            const bottomSuit = UIFactory.createNode('BottomSuit', 30, 24, this.faceNode);
            bottomSuit.setPosition(this.cardWidth * 0.28, -this.cardHeight * 0.11, 0);
            const bottomSuitLabel = bottomSuit.addComponent(Label);
            bottomSuitLabel.string = data.suit;
            UIFactory.applyLabelStyle(bottomSuitLabel, 20, color, false, Label.HorizontalAlign.RIGHT);

            const center = UIFactory.createNode('Center', this.cardWidth, 56, this.faceNode);
            center.setPosition(0, 4, 0);
            const centerLabel = center.addComponent(Label);
            centerLabel.string = data.suit;
            UIFactory.applyLabelStyle(centerLabel, 50, new Color(color.r, color.g, color.b, 180));
        }
    }

    static create(
        parent: Node,
        card: PlayingCard,
        faceUp = true,
        onToggle?: (id: string) => void,
    ): CardView {
        const node = UIFactory.createNode(`Card_${card.id}`, 92, 132, parent);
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
