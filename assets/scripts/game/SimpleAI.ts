import { analyzePlay, canBeatPlay, type PlayHand } from './PlayPattern';
import type { PlayingCard } from './PlayingCard';
import { compareRank, RANK_ORDER } from './QuXianPengYouRules';

function combinations<T>(arr: T[], size: number): T[][] {
    if (size === 0) {
        return [[]];
    }
    if (arr.length < size) {
        return [];
    }
    const [first, ...rest] = arr;
    const withFirst = combinations(rest, size - 1).map((c) => [first, ...c]);
    return [...withFirst, ...combinations(rest, size)];
}

function tryAdd(results: PlayHand[], combo: PlayingCard[], last: PlayHand | null, cheLocked: boolean): void {
    const play = analyzePlay(combo, cheLocked);
    if (play && canBeatPlay(last, play)) {
        results.push(play);
    }
}

/** 同花：按花色分组，取连续段枚举合法同花炸弹 */
function findFlushPlays(hand: PlayingCard[], last: PlayHand | null, cheLocked: boolean, results: PlayHand[]): void {
    const bySuit = new Map<string, PlayingCard[]>();
    for (const c of hand) {
        const list = bySuit.get(c.suit) ?? [];
        list.push(c);
        bySuit.set(c.suit, list);
    }
    for (const cards of bySuit.values()) {
        if (cards.length < 3) {
            continue;
        }
        const sorted = [...cards].sort((a, b) => compareRank(a.rank, b.rank));
        const idxs = sorted.map((c) => RANK_ORDER.indexOf(c.rank));
        for (let start = 0; start < sorted.length; start++) {
            for (let end = start + 2; end < sorted.length; end++) {
                let consecutive = true;
                for (let i = start + 1; i <= end; i++) {
                    if (idxs[i] !== idxs[i - 1] + 1) {
                        consecutive = false;
                        break;
                    }
                }
                if (!consecutive) {
                    break;
                }
                tryAdd(results, sorted.slice(start, end + 1), last, cheLocked);
            }
        }
    }
}

function findAllValidPlays(hand: PlayingCard[], last: PlayHand | null, cheLocked: boolean): PlayHand[] {
    const results: PlayHand[] = [];
    // 1/2 普通；3 三张；4 四张；6/8/10 板子（3~5 对）；同花另用 findFlushPlays 覆盖 3~13
    const sizes = [1, 2, 3, 4, 6, 8, 10];

    for (const size of sizes) {
        if (hand.length < size) {
            continue;
        }
        if (hand.length > 16 && size > 4) {
            continue;
        }
        const combos = combinations(hand, size);
        for (const combo of combos) {
            tryAdd(results, combo, last, cheLocked);
        }
    }

    findFlushPlays(hand, last, cheLocked, results);

    if (results.length === 0) {
        const sorted = [...hand].sort((a, b) => compareRank(a.rank, b.rank));
        for (const c of sorted) {
            tryAdd(results, [c], last, cheLocked);
        }
        for (let i = 0; i < sorted.length - 1; i++) {
            if (sorted[i].rank === sorted[i + 1].rank) {
                tryAdd(results, [sorted[i], sorted[i + 1]], last, cheLocked);
            }
        }
    }

    results.sort((a, b) => a.cards.length - b.cards.length);
    return results;
}

export function pickAiPlay(hand: PlayingCard[], last: PlayHand | null, cheLocked: boolean): PlayingCard[] | null {
    const plays = findAllValidPlays(hand, last, cheLocked);
    if (plays.length === 0) {
        return null;
    }

    if (!last) {
        const three = hand.find((c) => c.rank === '3');
        if (three) {
            return [three];
        }
        const sorted = [...hand].sort((a, b) => compareRank(a.rank, b.rank));
        return [sorted[0]];
    }

    return plays[0].cards;
}
