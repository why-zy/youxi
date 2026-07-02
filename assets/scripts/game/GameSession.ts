import { GameContext } from './GameContext';
import { CHE_RULE } from './QuXianPengYouRules';
import { analyzePlay, type PlayHand } from './PlayPattern';
import { buildCheDisplay, buildChePlay, canChe, validatePlay } from './PlayValidator';
import { CARDS_PER_PLAYER, compareRank, PLAYER_COUNT } from './QuXianPengYouRules';
import { dealHands, type PlayingCard } from './PlayingCard';
import { pickAiPlay } from './SimpleAI';

/** 人类玩家座位（0~3），默认「我」在下方座位 */
export const HUMAN_SEAT = 3;

export type GamePhase = 'playing' | 'ended';

export interface PlayerState {
    name: string;
    hand: PlayingCard[];
    isHuman: boolean;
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

    start(): void {
        const hands = dealHands(PLAYER_COUNT);
        const vsAi = GameContext.isVsAi;
        const names = vsAi
            ? ['电脑·东', '电脑·南', '电脑·西', '我']
            : ['东家', '南家', '西家', '我'];
        this.players = names.map((name, i) => ({
            name,
            hand: hands[i],
            isHuman: i === HUMAN_SEAT,
        }));
        for (const p of this.players) {
            p.hand.sort((a, b) => {
                const dr = compareRank(a.rank, b.rank);
                return dr !== 0 ? dr : a.suit.localeCompare(b.suit);
            });
        }
        this.currentSeat = 0;
        this.lastPlay = null;
        this.lastPlaySeat = -1;
        this.passStreak = 0;
        this.trickLeadSeat = 0;
        this.isFirstResponseOnTrick = false;
        this.phase = 'playing';
        this.winnerSeat = -1;
        this.message = vsAi
            ? `人机场 · 你 vs 3台电脑 · 每人${CARDS_PER_PLAYER}张 · ${this.players[0].name} 先出`
            : `四人局 · 每人${CARDS_PER_PLAYER}张 · ${this.players[0].name} 先出牌`;
    }

    /** 人机场调试：重新发牌开局 */
    restart(): void {
        this.start();
    }

    getAiCount(): number {
        return this.players.filter((p) => !p.isHuman).length;
    }

    get human(): PlayerState {
        return this.players[HUMAN_SEAT];
    }

    canHumanChe(): boolean {
        return (
            this.currentSeat === HUMAN_SEAT &&
            canChe(this.lastPlay, this.human.hand, this.isFirstResponseOnTrick)
        );
    }

    tryChe(): boolean {
        if (!this.canHumanChe() || !this.lastPlay) {
            return false;
        }
        const pair = buildChePlay(this.human.hand);
        if (!pair || !this.lastPlay?.cards[0]) {
            return false;
        }
        return this.commitPlay(HUMAN_SEAT, pair, true);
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
        if (this.passStreak >= PLAYER_COUNT - 1) {
            this.lastPlay = null;
            this.lastPlaySeat = -1;
            this.passStreak = 0;
            this.trickLeadSeat = seat;
            this.currentSeat = seat;
            this.isFirstResponseOnTrick = false;
            this.message = `${this.players[seat].name} 获得出牌权`;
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

        const typeLabel = play.bombLevel ? '炸弹' : play.normalType === 'pair' ? '对子' : '单牌';
        this.message = fromChe
            ? `${player.name} 扯！三张 3`
            : `${player.name} 出${typeLabel}`;

        if (player.hand.length === 0) {
            this.phase = 'ended';
            this.winnerSeat = seat;
            this.message = `${player.name} 获胜！`;
            return true;
        }

        this.advanceSeat();
        return true;
    }

    private advanceSeat(): void {
        this.currentSeat = (this.currentSeat + 1) % PLAYER_COUNT;
        if (
            this.lastPlay &&
            this.lastPlay.normalType === CHE_RULE.triggerLeadPlayType &&
            this.lastPlay.rank === CHE_RULE.triggerLeadRank &&
            this.currentSeat !== this.lastPlaySeat
        ) {
            this.isFirstResponseOnTrick = true;
        }
    }

    tickAi(): void {
        if (this.phase !== 'playing' || this.currentSeat === HUMAN_SEAT) {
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
