import { _decorator, Color, Component, Label, Node, UITransform } from 'cc';
import { GameTheme } from '../GameTheme';
import { UIInteract } from '../UIInteract';
import { UIFactory } from '../UIFactory';
import type { PlayingCard } from '../game/PlayingCard';
import type { CardRank, CardSuit } from '../game/QuXianPengYouRules';

const { ccclass, property } = _decorator;

export type { CardRank, CardSuit };

export interface CardData {
    rank: CardRank;
    suit?: CardSuit;
}

@ccclass('CardView')
export class CardView extends Component {
    @property
    cardWidth = 100;

    @property
    cardHeight = 140;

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

        UIFactory.drawDropShadow(
            this.node,
            this.cardWidth + 10,
            this.cardHeight + 12,
            14,
            -8,
            GameTheme.elevation.md.alpha,
        );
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
            this.cardWidth + 16,
            this.cardHeight + 16,
            GameTheme.card.selectGlow,
            GameTheme.brand.gold,
            'SelectRing',
            16,
        );
        this.selectionRing.setSiblingIndex(0);
        const glow = UIFactory.createNode('SelectGlow', this.cardWidth + 6, this.cardHeight + 6, this.node);
        glow.setSiblingIndex(0);
        UIFactory.drawRoundRect(
            glow,
            this.cardWidth + 6,
            this.cardHeight + 6,
            15,
            new Color(255, 220, 140, 36),
            GameTheme.brand.gold,
            2,
        );
    }

    private drawBack(): void {
        if (!this.faceNode) {
            return;
        }
        UIFactory.drawRoundRect(
            this.faceNode,
            this.cardWidth,
            this.cardHeight,
            15,
            GameTheme.card.back,
            GameTheme.brand.goldDark,
            2,
        );
        const inner = UIFactory.createNode('BackInner', this.cardWidth - 14, this.cardHeight - 14, this.faceNode);
        UIFactory.drawRoundRect(
            inner,
            this.cardWidth - 14,
            this.cardHeight - 14,
            12,
            GameTheme.card.backHi,
            new Color(255, 232, 186, 52),
            1.2,
        );
        const badge = UIFactory.createNode('Badge', 56, 56, this.faceNode);
        UIFactory.drawRoundRect(badge, 56, 56, 28, GameTheme.brand.goldDark, GameTheme.brand.gold, 2);
        UIFactory.createLabel(badge, '友', 26, GameTheme.brand.goldLight, 0, true);
        UIFactory.createLabel(
            this.faceNode,
            '朋友',
            GameTheme.typography.caption,
            GameTheme.brand.goldLight,
            -46,
            true,
        );
    }

    private drawFace(data: CardData): void {
        if (!this.faceNode) {
            return;
        }
        UIFactory.drawRoundRect(
            this.faceNode,
            this.cardWidth,
            this.cardHeight,
            15,
            GameTheme.card.face,
            GameTheme.card.faceStroke,
            1.5,
        );
        const innerShadow = UIFactory.createNode(
            'InnerShadow',
            this.cardWidth - 12,
            this.cardHeight - 12,
            this.faceNode,
        );
        UIFactory.drawRoundRect(
            innerShadow,
            this.cardWidth - 12,
            this.cardHeight - 12,
            12,
            new Color(0, 0, 0, 0),
            new Color(172, 156, 136, 64),
            1,
        );
        const hi = UIFactory.createNode('FaceHi', this.cardWidth - 16, 18, this.faceNode);
        hi.setPosition(0, this.cardHeight * 0.5 - 16, 0);
        UIFactory.drawRoundRect(hi, this.cardWidth - 16, 18, 8, new Color(255, 255, 255, 48), undefined, 0);

        const isRed = data.suit === '♥' || data.suit === '♦';
        const color = isRed ? GameTheme.card.red : GameTheme.card.black;
        const rankFontSize = data.rank === '10' ? 24 : 30;

        const rankNode = UIFactory.createNode('Rank', 48, 36, this.faceNode);
        rankNode.setPosition(-this.cardWidth * 0.3, this.cardHeight * 0.3, 0);
        const rankLabel = rankNode.addComponent(Label);
        rankLabel.string = data.rank;
        UIFactory.applyLabelStyle(rankLabel, rankFontSize, color, true, Label.HorizontalAlign.LEFT);

        if (data.suit) {
            const suitSmall = UIFactory.createNode('SuitSmall', 32, 26, this.faceNode);
            suitSmall.setPosition(-this.cardWidth * 0.3, this.cardHeight * 0.08, 0);
            const suitSmallLabel = suitSmall.addComponent(Label);
            suitSmallLabel.string = data.suit;
            UIFactory.applyLabelStyle(suitSmallLabel, 22, color, false, Label.HorizontalAlign.LEFT);

            const bottomRank = UIFactory.createNode('BottomRank', 48, 36, this.faceNode);
            bottomRank.setPosition(this.cardWidth * 0.3, -this.cardHeight * 0.28, 0);
            bottomRank.setRotationFromEuler(0, 0, 180);
            const bottomRankLabel = bottomRank.addComponent(Label);
            bottomRankLabel.string = data.rank;
            UIFactory.applyLabelStyle(bottomRankLabel, rankFontSize - 2, color, true, Label.HorizontalAlign.LEFT);

            const center = UIFactory.createNode('Center', this.cardWidth, 68, this.faceNode);
            center.setPosition(0, 0, 0);
            const centerLabel = center.addComponent(Label);
            centerLabel.string = data.suit;
            UIFactory.applyLabelStyle(centerLabel, 56, new Color(color.r, color.g, color.b, 210));
        }
    }

    static create(
        parent: Node,
        card: PlayingCard,
        faceUp = true,
        onToggle?: (id: string) => void,
    ): CardView {
        const node = UIFactory.createNode(`Card_${card.id}`, 100, 140, parent);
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
