import { GameContext } from './GameContext';
import {
    CARDS_PER_PLAYER,
    CHE_RULE,
    compareRank,
    OPENING_LEAD_SEAT,
    PASS_LEAD_RULE,
    PLAYER_COUNT,
    SCORE_RULE,
} from './QuXianPengYouRules';
import { analyzePlay, type PlayHand } from './PlayPattern';
import { buildCheDisplay, buildChePlay, canChe, validatePlay } from './PlayValidator';
import { dealHands, type PlayingCard } from './PlayingCard';
import { pickAiPlay } from './SimpleAI';

/** 默认本机玩家座位（0~3）；联网局由服务端分配后写入 GameContext.mySeat */
export const HUMAN_SEAT = 3;

export type GamePhase = 'playing' | 'ended';

export interface PlayerState {
    name: string;
    hand: PlayingCard[];
    isHuman: boolean;
    /** 终局名次 1~4；未出完为 0 */
    finishPlace: number;
    /** 本局得分 */
    score: number;
}

export interface SettleResult {
    winnerSeat: number;
    rankings: { seat: number; name: string; place: number; score: number; cardsLeft: number }[];
}

export class GameSession {
    players: PlayerState[] = [];
    currentSeat = 0;
    lastPlay: PlayHand | null = null;
    lastPlaySeat = -1;
    passStreak = 0;
    phase: GamePhase = 'playing';
    trickLeadSeat = 0;
    isFirstResponseOnTrick = false;
    message = '';
    winnerSeat = -1;
    /** 已出完牌的座位顺序（先出完在前） */
    finishOrder: number[] = [];
    settle: SettleResult | null = null;
    /** 本客户端控制的座位 */
    localSeat = HUMAN_SEAT;

    start(options?: { localSeat?: number; names?: string[]; humanSeats?: number[] }): void {
        const hands = dealHands(PLAYER_COUNT);
        const localSeat = options?.localSeat ?? HUMAN_SEAT;
        this.localSeat = localSeat;
        const humanSeats = new Set(options?.humanSeats ?? [localSeat]);
        const vsAi = GameContext.isVsAi || humanSeats.size === 1;
        const names =
            options?.names ??
            (vsAi ? ['电脑·东', '电脑·南', '电脑·西', '我'] : ['东家', '南家', '西家', '北家']);
        this.players = names.map((name, i) => ({
            name: humanSeats.has(i) && i === localSeat ? '我' : name,
            hand: hands[i],
            isHuman: humanSeats.has(i),
            finishPlace: 0,
            score: 0,
        }));
        for (const p of this.players) {
            p.hand.sort((a, b) => {
                const dr = compareRank(a.rank, b.rank);
                return dr !== 0 ? dr : a.suit.localeCompare(b.suit);
            });
        }
        this.currentSeat = OPENING_LEAD_SEAT;
        this.lastPlay = null;
        this.lastPlaySeat = -1;
        this.passStreak = 0;
        this.trickLeadSeat = OPENING_LEAD_SEAT;
        this.isFirstResponseOnTrick = false;
        this.phase = 'playing';
        this.winnerSeat = -1;
        this.finishOrder = [];
        this.settle = null;
        this.message = vsAi
            ? `人机场 · 你 vs 3台电脑 · 每人${CARDS_PER_PLAYER}张 · ${this.players[OPENING_LEAD_SEAT].name} 先出`
            : `四人局 · 每人${CARDS_PER_PLAYER}张 · ${this.players[OPENING_LEAD_SEAT].name} 先出牌`;
    }

    /** 人机场：重新发牌开局 */
    restart(): void {
        this.start();
    }

    getAiCount(): number {
        return this.players.filter((p) => !p.isHuman).length;
    }

    get human(): PlayerState {
        return this.players[this.localSeat];
    }

    canHumanChe(): boolean {
        return (
            this.currentSeat === this.localSeat &&
            canChe(this.lastPlay, this.human.hand, this.isFirstResponseOnTrick)
        );
    }

    tryChe(): boolean {
        return this.tryCheAt(this.localSeat);
    }

    tryCheAt(seat: number): boolean {
        if (this.currentSeat !== seat || this.phase !== 'playing' || !this.lastPlay) {
            return false;
        }
        const hand = this.players[seat].hand;
        if (!canChe(this.lastPlay, hand, this.isFirstResponseOnTrick)) {
            return false;
        }
        const pair = buildChePlay(hand);
        if (!pair || !this.lastPlay.cards[0]) {
            return false;
        }
        return this.commitPlay(seat, pair, true);
    }

    tryPlay(seat: number, cards: PlayingCard[]): boolean {
        const play = validatePlay(cards, this.lastPlay);
        if (!play) {
            return false;
        }
        return this.commitPlay(seat, cards, false);
    }

    tryPass(seat: number): boolean {
        if (seat !== this.currentSeat || this.phase !== 'playing') {
            return false;
        }
        if (!this.lastPlay) {
            this.message = '首家必须出牌';
            return false;
        }
        this.passStreak++;
        this.message = `${this.players[seat].name} 不出`;
        if (this.passStreak >= PASS_LEAD_RULE.passesNeededToClear) {
            const leadSeat = this.lastPlaySeat;
            this.lastPlay = null;
            this.passStreak = 0;
            this.trickLeadSeat = leadSeat;
            this.currentSeat = leadSeat;
            this.lastPlaySeat = -1;
            this.isFirstResponseOnTrick = false;
            this.message = `${this.players[leadSeat].name} 获得出牌权`;
        } else {
            this.advanceSeat();
        }
        return true;
    }

    private commitPlay(seat: number, cards: PlayingCard[], fromChe: boolean): boolean {
        if (seat !== this.currentSeat || this.phase !== 'playing') {
            return false;
        }

        const player = this.players[seat];
        const ids = new Set(cards.map((c) => c.id));
        if (!cards.every((c) => player.hand.some((h) => h.id === c.id))) {
            return false;
        }

        const isLead = this.lastPlay === null;
        let play = validatePlay(cards, this.lastPlay);
        if (fromChe) {
            const pair = buildChePlay(player.hand);
            if (!pair || !this.lastPlay?.cards[0]) {
                return false;
            }
            const display = buildCheDisplay(this.lastPlay.cards[0], pair);
            play = analyzePlay(display, true);
            if (play) {
                play.cheLocked = true;
                play.cards = display;
            }
            cards = pair;
        }

        if (!play) {
            return false;
        }

        player.hand = player.hand.filter((c) => !ids.has(c.id));
        this.lastPlay = play;
        this.lastPlaySeat = seat;
        this.passStreak = 0;
        this.isFirstResponseOnTrick = false;
        if (isLead) {
            this.trickLeadSeat = seat;
        }

        const typeLabel = play.bombLevel ? '炸弹' : play.normalType === 'pair' ? '对子' : '单牌';
        this.message = fromChe
            ? `${player.name} 扯！三张 3`
            : `${player.name} 出${typeLabel}`;

        if (player.hand.length === 0) {
            this.finishOrder.push(seat);
            player.finishPlace = this.finishOrder.length;
            this.phase = 'ended';
            this.winnerSeat = seat;
            this.settle = this.buildSettle();
            this.message = `${player.name} 获胜！`;
            return true;
        }

        this.advanceSeat();
        return true;
    }

    private buildSettle(): SettleResult {
        const remaining = this.players
            .map((p, seat) => ({ seat, cardsLeft: p.hand.length }))
            .filter((x) => !this.finishOrder.includes(x.seat))
            .sort((a, b) => a.cardsLeft - b.cardsLeft);

        const fullOrder = [...this.finishOrder, ...remaining.map((r) => r.seat)];
        const rankings = fullOrder.map((seat, idx) => {
            const place = idx + 1;
            const score = SCORE_RULE.placePoints[idx] ?? 0;
            this.players[seat].finishPlace = place;
            this.players[seat].score = score;
            return {
                seat,
                name: this.players[seat].name,
                place,
                score,
                cardsLeft: this.players[seat].hand.length,
            };
        });
        return { winnerSeat: this.winnerSeat, rankings };
    }

    private advanceSeat(): void {
        this.currentSeat = (this.currentSeat + 1) % PLAYER_COUNT;
        // 扯：仅当领出者打出单张 3，且当前座位是对该领出的回应
        this.isFirstResponseOnTrick =
            this.lastPlay !== null &&
            this.lastPlaySeat === this.trickLeadSeat &&
            this.lastPlay.normalType === CHE_RULE.triggerLeadPlayType &&
            this.lastPlay.rank === CHE_RULE.triggerLeadRank &&
            this.currentSeat !== this.lastPlaySeat;
    }

    tickAi(): void {
        if (this.phase !== 'playing' || this.players[this.currentSeat]?.isHuman) {
            return;
        }
        const seat = this.currentSeat;
        const hand = this.players[seat].hand;
        const cheLocked = this.lastPlay?.cheLocked ?? false;

        if (canChe(this.lastPlay, hand, this.isFirstResponseOnTrick)) {
            const pair = buildChePlay(hand);
            if (pair && Math.random() < 0.35) {
                this.commitPlay(seat, pair, true);
                return;
            }
        }

        const play = pickAiPlay(hand, this.lastPlay, cheLocked);
        if (play) {
            this.commitPlay(seat, play, false);
        } else {
            this.tryPass(seat);
        }
    }
}
