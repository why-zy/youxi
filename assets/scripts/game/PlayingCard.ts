import type { CardRank, CardSuit } from './QuXianPengYouRules';
import {
    CARDS_PER_PLAYER,
    PLAYER_COUNT,
    RANK_ORDER,
    STANDARD_DECK_SIZE,
} from './QuXianPengYouRules';

export type { CardRank, CardSuit };

export interface PlayingCard {
    id: string;
    rank: CardRank;
    suit: CardSuit;
}

const SUITS: CardSuit[] = ['♠', '♥', '♣', '♦'];

let cardSeq = 0;

/** 创建标准 52 张牌（一副、无大小王、无花牌） */
export function createStandardDeck(): PlayingCard[] {
    cardSeq = 0;
    const cards: PlayingCard[] = [];
    for (const suit of SUITS) {
        for (const rank of RANK_ORDER) {
            cards.push({ id: `c${cardSeq++}`, rank, suit });
        }
    }
    return cards;
}

/** @deprecated 请使用 createStandardDeck；仅保留参数兼容 */
export function createDeck(deckCount = 1): PlayingCard[] {
    if (deckCount !== 1) {
        console.warn('[PlayingCard] 渠县朋友仅使用一副 52 张牌，已忽略 deckCount');
    }
    return createStandardDeck();
}

export function shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

/** 洗牌并均分给各玩家，每人 {@link CARDS_PER_PLAYER} 张 */
export function dealHands(playerCount = PLAYER_COUNT): PlayingCard[][] {
    const deck = shuffle(createStandardDeck());
    if (deck.length !== STANDARD_DECK_SIZE) {
        throw new Error(`牌堆应为 ${STANDARD_DECK_SIZE} 张，实际 ${deck.length}`);
    }
    const hands: PlayingCard[][] = Array.from({ length: playerCount }, () => []);
    for (let i = 0; i < deck.length; i++) {
        hands[i % playerCount].push(deck[i]);
    }
    if (hands.some((h) => h.length !== CARDS_PER_PLAYER)) {
        throw new Error(`每人应 ${CARDS_PER_PLAYER} 张，实际分配异常`);
    }
    return hands;
}

export function cardToLabel(card: PlayingCard): string {
    return `${card.suit}${card.rank}`;
}
