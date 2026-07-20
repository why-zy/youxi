import { CHE_RULE, PlayType } from './QuXianPengYouRules';
import { analyzePlay, canBeatPlay, type PlayHand } from './PlayPattern';
import type { PlayingCard } from './PlayingCard';

/**
 * 扯：桌上必须是「领出的单张 3」（isFirstResponseOnTrick 已由 session 按 trickLead 判定），
 * 且己方持有对 3。
 */
export function canChe(
    tablePlay: PlayHand | null,
    hand: PlayingCard[],
    isFirstResponseOnTrick: boolean,
): boolean {
    if (!tablePlay || !isFirstResponseOnTrick) {
        return false;
    }
    if (tablePlay.cheLocked) {
        return false;
    }
    if (tablePlay.normalType !== PlayType.Single && tablePlay.normalType !== CHE_RULE.triggerLeadPlayType) {
        return false;
    }
    if (tablePlay.rank !== CHE_RULE.triggerLeadRank) {
        return false;
    }
    if (tablePlay.cards.length !== 1) {
        return false;
    }
    const pair3 = hand.filter((c) => c.rank === CHE_RULE.requiredPairRank);
    return pair3.length >= 2;
}

/** 扯：桌上单 3 + 手中对 3，手牌只打出对 3 两张 */
export function buildChePlay(hand: PlayingCard[]): PlayingCard[] | null {
    const threes = hand.filter((c) => c.rank === '3');
    if (threes.length < 2) {
        return null;
    }
    return [threes[0], threes[1]];
}

export function buildCheDisplay(tableCard: PlayingCard, pairFromHand: PlayingCard[]): PlayingCard[] {
    return [tableCard, pairFromHand[0], pairFromHand[1]];
}

export function validatePlay(
    cards: PlayingCard[],
    lastPlay: PlayHand | null,
    cheLocked = false,
): PlayHand | null {
    const hand = analyzePlay(cards, cheLocked);
    if (!hand) {
        return null;
    }
    if (!canBeatPlay(lastPlay, hand)) {
        return null;
    }
    return hand;
}
