import type { WebSocket } from 'ws';
import { GameSession } from '../../assets/scripts/game/GameSession';
import { GameContext } from '../../assets/scripts/game/GameContext';
import { PLAYER_COUNT } from '../../assets/scripts/game/QuXianPengYouRules';
import { canChe } from '../../assets/scripts/game/PlayValidator';
import type { ClientMessage, PublicCard, RoomStatePayload, SeatPublicState } from '../../assets/scripts/net/Protocol';

interface PlayerConn {
    id: string;
    socket: WebSocket;
    name: string;
    roomCode: string | null;
}

interface Room {
    code: string;
    hostId: string;
    /** seat -> playerId；空位未占 */
    seats: (string | null)[];
    names: string[];
    session: GameSession | null;
    aiTimer: ReturnType<typeof setInterval> | null;
}

function makeCode(): string {
    return Math.random().toString(36).slice(2, 8).toUpperCase();
}

function toPublicCard(c: { id: string; rank: string; suit: string }): PublicCard {
    return { id: c.id, rank: c.rank, suit: c.suit };
}

export class RoomManager {
    private players = new Map<string, PlayerConn>();
    private rooms = new Map<string, Room>();
    private seq = 0;

    registerPlayer(socket: WebSocket): string {
        const id = `p${++this.seq}`;
        this.players.set(id, { id, socket, name: '乡里玩家', roomCode: null });
        return id;
    }

    disconnect(playerId: string): void {
        const p = this.players.get(playerId);
        if (!p) {
            return;
        }
        if (p.roomCode) {
            this.leaveRoom(playerId);
        }
        this.players.delete(playerId);
    }

    handle(playerId: string, msg: ClientMessage): void {
        const p = this.players.get(playerId);
        if (!p) {
            return;
        }
        switch (msg.type) {
            case 'hello':
                p.name = msg.name || p.name;
                break;
            case 'quick_match':
                p.name = msg.name || p.name;
                this.quickMatch(playerId);
                break;
            case 'create_room':
                p.name = msg.name || p.name;
                this.createRoom(playerId, msg.code);
                break;
            case 'join_room':
                p.name = msg.name || p.name;
                this.joinRoom(playerId, msg.code);
                break;
            case 'fill_ai':
                this.fillAi(playerId);
                break;
            case 'start_game':
                this.startGame(playerId);
                break;
            case 'play':
                this.play(playerId, msg.cardIds);
                break;
            case 'pass':
                this.pass(playerId);
                break;
            case 'che':
                this.che(playerId);
                break;
            case 'restart':
                this.restart(playerId);
                break;
            default:
                break;
        }
    }

    private send(playerId: string, payload: object): void {
        const p = this.players.get(playerId);
        if (!p || p.socket.readyState !== 1) {
            return;
        }
        p.socket.send(JSON.stringify(payload));
    }

    private error(playerId: string, message: string): void {
        this.send(playerId, { type: 'error', message });
    }

    private leaveRoom(playerId: string): void {
        const p = this.players.get(playerId);
        if (!p?.roomCode) {
            return;
        }
        const room = this.rooms.get(p.roomCode);
        p.roomCode = null;
        if (!room) {
            return;
        }
        for (let i = 0; i < room.seats.length; i++) {
            if (room.seats[i] === playerId) {
                room.seats[i] = null;
            }
        }
        if (room.seats.every((s) => s === null)) {
            this.stopAi(room);
            this.rooms.delete(room.code);
        } else {
            this.broadcastRoom(room);
        }
    }

    private createRoom(playerId: string, code?: string): void {
        const p = this.players.get(playerId)!;
        if (p.roomCode) {
            this.leaveRoom(playerId);
        }
        const roomCode = (code || makeCode()).toUpperCase();
        if (this.rooms.has(roomCode)) {
            this.error(playerId, '房间号已存在');
            return;
        }
        const room: Room = {
            code: roomCode,
            hostId: playerId,
            seats: [playerId, null, null, null],
            names: [p.name, '空位', '空位', '空位'],
            session: null,
            aiTimer: null,
        };
        this.rooms.set(roomCode, room);
        p.roomCode = roomCode;
        this.broadcastRoom(room);
    }

    private joinRoom(playerId: string, code: string): void {
        const p = this.players.get(playerId)!;
        const room = this.rooms.get(code.toUpperCase());
        if (!room) {
            this.error(playerId, '房间不存在');
            return;
        }
        if (room.session && room.session.phase === 'playing') {
            this.error(playerId, '对局已开始');
            return;
        }
        const seat = room.seats.findIndex((s) => s === null);
        if (seat < 0) {
            this.error(playerId, '房间已满');
            return;
        }
        if (p.roomCode) {
            this.leaveRoom(playerId);
        }
        room.seats[seat] = playerId;
        room.names[seat] = p.name;
        p.roomCode = room.code;
        this.broadcastRoom(room);
    }

    private quickMatch(playerId: string): void {
        for (const room of this.rooms.values()) {
            if (room.session) {
                continue;
            }
            if (room.seats.some((s) => s === null)) {
                this.joinRoom(playerId, room.code);
                const r = this.rooms.get(room.code);
                if (r && r.seats.filter(Boolean).length >= 1) {
                    this.fillAi(playerId);
                    this.startGame(playerId);
                }
                return;
            }
        }
        this.createRoom(playerId);
        this.fillAi(playerId);
        this.startGame(playerId);
    }

    private fillAi(playerId: string): void {
        const room = this.getRoomOf(playerId);
        if (!room) {
            return;
        }
        for (let i = 0; i < PLAYER_COUNT; i++) {
            if (!room.seats[i]) {
                room.names[i] = `电脑·${['东', '南', '西', '北'][i]}`;
            }
        }
        this.broadcastRoom(room);
    }

    private startGame(playerId: string): void {
        const room = this.getRoomOf(playerId);
        if (!room) {
            return;
        }
        if (room.hostId !== playerId && room.seats[0] !== playerId) {
            // 允许任何房间成员在匹配后开局
        }
        GameContext.tableMode = 'online';
        const humanSeats = room.seats
            .map((id, seat) => (id ? seat : -1))
            .filter((s) => s >= 0);
        const session = new GameSession();
        session.start({
            localSeat: humanSeats[0] ?? 0,
            names: room.names.map((n, i) => (room.seats[i] ? n : `电脑·${['东', '南', '西', '北'][i]}`)),
            humanSeats,
        });
        // AI 座位标记
        for (let i = 0; i < PLAYER_COUNT; i++) {
            if (!room.seats[i]) {
                session.players[i].isHuman = false;
                session.players[i].name = room.names[i].startsWith('电脑')
                    ? room.names[i]
                    : `电脑·${['东', '南', '西', '北'][i]}`;
            }
        }
        room.session = session;
        this.broadcastRoom(room);
        this.startAiLoop(room);
    }

    private restart(playerId: string): void {
        const room = this.getRoomOf(playerId);
        if (!room?.session) {
            return;
        }
        this.startGame(playerId);
    }

    private seatOf(room: Room, playerId: string): number {
        return room.seats.findIndex((s) => s === playerId);
    }

    private play(playerId: string, cardIds: string[]): void {
        const room = this.getRoomOf(playerId);
        if (!room?.session) {
            return;
        }
        const seat = this.seatOf(room, playerId);
        if (seat < 0) {
            return;
        }
        const cards = room.session.players[seat].hand.filter((c) => cardIds.includes(c.id));
        if (cards.length !== cardIds.length) {
            this.error(playerId, '手牌不匹配');
            return;
        }
        if (!room.session.tryPlay(seat, cards)) {
            this.error(playerId, '出牌不合法');
            return;
        }
        this.broadcastRoom(room);
    }

    private pass(playerId: string): void {
        const room = this.getRoomOf(playerId);
        if (!room?.session) {
            return;
        }
        const seat = this.seatOf(room, playerId);
        if (seat < 0) {
            return;
        }
        if (!room.session.tryPass(seat)) {
            this.error(playerId, room.session.message || '无法不出');
            return;
        }
        this.broadcastRoom(room);
    }

    private che(playerId: string): void {
        const room = this.getRoomOf(playerId);
        if (!room?.session) {
            return;
        }
        const seat = this.seatOf(room, playerId);
        if (seat < 0) {
            return;
        }
        if (!room.session.tryCheAt(seat)) {
            this.error(playerId, '当前不能扯');
            return;
        }
        this.broadcastRoom(room);
    }

    private getRoomOf(playerId: string): Room | null {
        const p = this.players.get(playerId);
        if (!p?.roomCode) {
            this.error(playerId, '未在房间中');
            return null;
        }
        return this.rooms.get(p.roomCode) ?? null;
    }

    private startAiLoop(room: Room): void {
        this.stopAi(room);
        room.aiTimer = setInterval(() => {
            if (!room.session || room.session.phase !== 'playing') {
                this.stopAi(room);
                this.broadcastRoom(room);
                return;
            }
            if (room.session.players[room.session.currentSeat]?.isHuman) {
                return;
            }
            room.session.tickAi();
            this.broadcastRoom(room);
            if (room.session.phase === 'ended') {
                this.stopAi(room);
            }
        }, 550);
    }

    private stopAi(room: Room): void {
        if (room.aiTimer) {
            clearInterval(room.aiTimer);
            room.aiTimer = null;
        }
    }

    private buildState(room: Room, viewerId: string): RoomStatePayload {
        const seat = this.seatOf(room, viewerId);
        const session = room.session;
        const seats: SeatPublicState[] = [];
        for (let i = 0; i < PLAYER_COUNT; i++) {
            const isHuman = !!room.seats[i];
            seats.push({
                seat: i,
                name: session?.players[i]?.name ?? room.names[i],
                isHuman,
                isAi: !isHuman,
                cardCount: session?.players[i]?.hand.length ?? 0,
                finishPlace: session?.players[i]?.finishPlace ?? 0,
                score: session?.players[i]?.score ?? 0,
            });
        }
        const myHand =
            session && seat >= 0 ? session.players[seat].hand.map(toPublicCard) : [];
        const last = session?.lastPlay?.cards.map(toPublicCard) ?? null;
        let lastPlayDesc = '';
        if (session?.lastPlay) {
            const play = session.lastPlay;
            lastPlayDesc = play.cheLocked
                ? '扯 · 仅炸弹可压'
                : play.bombLevel
                  ? `炸弹 Lv${play.bombLevel}`
                  : play.normalType === 'pair'
                    ? '对子'
                    : '单牌';
        }
        const canCheNow =
            !!session &&
            seat >= 0 &&
            session.currentSeat === seat &&
            canChe(session.lastPlay, session.players[seat].hand, session.isFirstResponseOnTrick);

        return {
            roomCode: room.code,
            phase: session ? session.phase : 'lobby',
            mySeat: seat,
            currentSeat: session?.currentSeat ?? 0,
            message: session?.message ?? `房间 ${room.code} · 等待开局`,
            seats,
            myHand,
            lastPlay: last,
            lastPlayDesc,
            canChe: canCheNow,
            settle: session?.settle ?? null,
        };
    }

    private broadcastRoom(room: Room): void {
        for (const pid of room.seats) {
            if (!pid) {
                continue;
            }
            this.send(pid, { type: 'room_state', state: this.buildState(room, pid) });
        }
    }
}
