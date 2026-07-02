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

function findAllValidPlays(hand: PlayingCard[], last: PlayHand | null, cheLocked: boolean): PlayHand[] {
    const results: PlayHand[] = [];
    const sizes = [1, 2, 3, 4, 6];

    for (const size of sizes) {
        if (hand.length < size) {
            continue;
        }
        const combos = hand.length > 14 && size > 2 ? [] : combinations(hand, size);
        for (const combo of combos) {
            tryAdd(results, combo, last, cheLocked);
        }
    }

    if (results.length === 0 && hand.length > 14) {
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
