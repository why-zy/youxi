import type { CardRank } from './QuXianPengYouRules';
import {
    BANZI_FLUSH_CROSS,
    BombLevel,
    compareRank,
    compareSuit,
    RANK_ORDER,
} from './QuXianPengYouRules';
import type { PlayingCard } from './PlayingCard';

export type NormalPlayType = 'single' | 'pair';

export interface PlayHand {
    cards: PlayingCard[];
    normalType?: NormalPlayType;
    rank?: CardRank;
    bombLevel?: BombLevel;
    /** 同花张数（二级炸弹） */
    flushLength?: number;
    /** 同花最大牌花色（同张数同点次级比较） */
    flushSuit?: PlayingCard['suit'];
    /** 板子包含的对子数 */
    banZiPairCount?: number;
    /** 扯成的三张，仅炸弹可压 */
    cheLocked?: boolean;
}

function rankCounts(cards: PlayingCard[]): Map<CardRank, number> {
    const m = new Map<CardRank, number>();
    for (const c of cards) {
        m.set(c.rank, (m.get(c.rank) ?? 0) + 1);
    }
    return m;
}

function isConsecutiveRanks(ranks: CardRank[]): boolean {
    if (ranks.length < 2) {
        return true;
    }
    const order = ranks.map((r) => RANK_ORDER.indexOf(r)).sort((a, b) => a - b);
    for (let i = 1; i < order.length; i++) {
        if (order[i] !== order[i - 1] + 1) {
            return false;
        }
    }
    return true;
}

function isSameSuit(cards: PlayingCard[]): boolean {
    const s = cards[0].suit;
    return cards.every((c) => c.suit === s);
}

function isFlush(cards: PlayingCard[]): boolean {
    if (cards.length < 3) {
        return false;
    }
    if (!isSameSuit(cards)) {
        return false;
    }
    const ranks = cards.map((c) => c.rank);
    return isConsecutiveRanks(ranks);
}

/** 板子：若干连续点数的对子，如 33+44+55 */
function parseBanZi(cards: PlayingCard[]): PlayHand | null {
    if (cards.length < 6 || cards.length % 2 !== 0) {
        return null;
    }
    const counts = rankCounts(cards);
    const ranks = [...counts.keys()].sort((a, b) => compareRank(a, b));
    if (ranks.some((r) => counts.get(r) !== 2)) {
        return null;
    }
    if (!isConsecutiveRanks(ranks)) {
        return null;
    }
    return {
        cards,
        bombLevel: BombLevel.BanZi,
        banZiPairCount: ranks.length,
        rank: ranks[ranks.length - 1],
    };
}

export function analyzePlay(cards: PlayingCard[], cheLocked = false): PlayHand | null {
    if (cards.length === 0) {
        return null;
    }

    const sorted = [...cards].sort((a, b) => {
        const dr = compareRank(a.rank, b.rank);
        return dr !== 0 ? dr : compareSuit(a.suit, b.suit);
    });
    const counts = rankCounts(sorted);
    const ranks = [...counts.keys()];

    if (cards.length === 1) {
        return { cards: sorted, normalType: 'single', rank: sorted[0].rank };
    }

    if (cards.length === 2 && ranks.length === 1) {
        return { cards: sorted, normalType: 'pair', rank: ranks[0] };
    }

    if (cards.length === 3 && ranks.length === 1) {
        return {
            cards: sorted,
            bombLevel: BombLevel.Triple,
            rank: ranks[0],
            cheLocked,
        };
    }

    if (cards.length === 4 && ranks.length === 1) {
        return { cards: sorted, bombLevel: BombLevel.Quad, rank: ranks[0] };
    }

    if (isFlush(sorted)) {
        const top = sorted[sorted.length - 1];
        return {
            cards: sorted,
            bombLevel: BombLevel.Flush,
            flushLength: sorted.length,
            rank: top.rank,
            flushSuit: top.suit,
        };
    }

    const banZi = parseBanZi(sorted);
    if (banZi) {
        return banZi;
    }

    return null;
}

export function comparePlay(a: PlayHand, b: PlayHand): number {
    const bombA = a.bombLevel ?? 0;
    const bombB = b.bombLevel ?? 0;

    if (bombA && bombB) {
        if (bombA !== bombB) {
            return bombB - bombA;
        }
        if (bombA === BombLevel.Flush && bombB === BombLevel.Flush) {
            const lenDiff = (b.flushLength ?? 0) - (a.flushLength ?? 0);
            if (lenDiff !== 0) {
                return lenDiff;
            }
            if (a.rank && b.rank) {
                const rd = compareRank(b.rank, a.rank);
                if (rd !== 0) {
                    return rd;
                }
            }
            if (a.flushSuit && b.flushSuit) {
                return compareSuit(b.flushSuit, a.flushSuit);
            }
            return 0;
        }
        if (bombA === BombLevel.BanZi && bombB === BombLevel.BanZi) {
            const pairDiff = (b.banZiPairCount ?? 0) - (a.banZiPairCount ?? 0);
            if (pairDiff !== 0) {
                return pairDiff;
            }
        }
        if (a.rank && b.rank) {
            return compareRank(b.rank, a.rank);
        }
        return 0;
    }

    if (bombA && !bombB) {
        return -1;
    }
    if (!bombA && bombB) {
        return 1;
    }

    if (a.normalType && b.normalType && a.normalType === b.normalType && a.rank && b.rank) {
        return compareRank(b.rank, a.rank);
    }

    return 0;
}

export function canBeatPlay(last: PlayHand | null, next: PlayHand): boolean {
    if (!last) {
        return true;
    }
    if (last.cheLocked) {
        return (next.bombLevel ?? 0) > 0;
    }

    if (last.bombLevel && next.bombLevel) {
        if (
            last.bombLevel === BombLevel.Flush &&
            last.flushLength === BANZI_FLUSH_CROSS.banZiBeatsFlushLength &&
            next.bombLevel === BombLevel.BanZi
        ) {
            return true;
        }
        if (
            last.bombLevel === BombLevel.BanZi &&
            next.bombLevel === BombLevel.Flush &&
            (next.flushLength ?? 0) >= BANZI_FLUSH_CROSS.flushBeatsBanZiMinLength
        ) {
            return true;
        }
        if (last.bombLevel === BombLevel.BanZi && next.bombLevel === BombLevel.Flush) {
            return false;
        }
        if (
            last.bombLevel === BombLevel.Flush &&
            next.bombLevel === BombLevel.BanZi &&
            (last.flushLength ?? 0) >= BANZI_FLUSH_CROSS.flushBeatsBanZiMinLength
        ) {
            return false;
        }
        return comparePlay(last, next) > 0;
    }

    if (last.bombLevel && !next.bombLevel) {
        return false;
    }
    if (!last.bombLevel && next.bombLevel) {
        return true;
    }

    return comparePlay(last, next) > 0;
}
