/** 客户端 ↔ 服务端共享协议（JSON over WebSocket） */

export type ClientMessage =
    | { type: 'hello'; name: string }
    | { type: 'quick_match'; name: string }
    | { type: 'create_room'; name: string; code?: string }
    | { type: 'join_room'; name: string; code: string }
    | { type: 'start_game' }
    | { type: 'fill_ai' }
    | { type: 'play'; cardIds: string[] }
    | { type: 'pass' }
    | { type: 'che' }
    | { type: 'restart' };

export interface PublicCard {
    id: string;
    rank: string;
    suit: string;
}

export interface SeatPublicState {
    seat: number;
    name: string;
    isHuman: boolean;
    isAi: boolean;
    cardCount: number;
    finishPlace: number;
    score: number;
}

export interface RoomStatePayload {
    roomCode: string;
    phase: 'lobby' | 'playing' | 'ended';
    mySeat: number;
    currentSeat: number;
    message: string;
    seats: SeatPublicState[];
    /** 仅本座位可见手牌 */
    myHand: PublicCard[];
    lastPlay: PublicCard[] | null;
    lastPlayDesc: string;
    canChe: boolean;
    settle: {
        winnerSeat: number;
        rankings: { seat: number; name: string; place: number; score: number; cardsLeft: number }[];
    } | null;
}

export type ServerMessage =
    | { type: 'welcome'; playerId: string }
    | { type: 'error'; message: string }
    | { type: 'room_state'; state: RoomStatePayload }
    | { type: 'room_closed'; reason: string };
