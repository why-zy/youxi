import { GameContext } from '../game/GameContext';
import type { ClientMessage, RoomStatePayload, ServerMessage } from './Protocol';

type StateHandler = (state: RoomStatePayload) => void;
type ErrHandler = (msg: string) => void;

/**
 * 轻量 WebSocket 客户端。浏览器/Cocos 预览均可使用。
 * 连接失败时由 TableScene 回退到本地人机局。
 */
export class NetClient {
    private ws: WebSocket | null = null;
    private playerId = '';
    onState: StateHandler | null = null;
    onError: ErrHandler | null = null;
    onClosed: (() => void) | null = null;
    connected = false;

    connect(url = GameContext.serverUrl): Promise<void> {
        return new Promise((resolve, reject) => {
            try {
                const ws = new WebSocket(url);
                this.ws = ws;
                const timer = setTimeout(() => {
                    ws.close();
                    reject(new Error('连接超时'));
                }, 4000);
                ws.onopen = () => {
                    clearTimeout(timer);
                    this.connected = true;
                    this.send({ type: 'hello', name: '乡里玩家' });
                    resolve();
                };
                ws.onerror = () => {
                    clearTimeout(timer);
                    this.connected = false;
                    reject(new Error('无法连接服务器'));
                };
                ws.onclose = () => {
                    this.connected = false;
                    this.onClosed?.();
                };
                ws.onmessage = (ev) => {
                    try {
                        const msg = JSON.parse(String(ev.data)) as ServerMessage;
                        this.handle(msg);
                    } catch {
                        this.onError?.('协议解析失败');
                    }
                };
            } catch (e) {
                reject(e instanceof Error ? e : new Error(String(e)));
            }
        });
    }

    private handle(msg: ServerMessage): void {
        if (msg.type === 'welcome') {
            this.playerId = msg.playerId;
            return;
        }
        if (msg.type === 'error') {
            this.onError?.(msg.message);
            return;
        }
        if (msg.type === 'room_state') {
            GameContext.mySeat = msg.state.mySeat;
            GameContext.onlineRoomCode = msg.state.roomCode;
            this.onState?.(msg.state);
            return;
        }
        if (msg.type === 'room_closed') {
            this.onError?.(msg.reason);
            this.close();
        }
    }

    send(msg: ClientMessage): void {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
            return;
        }
        this.ws.send(JSON.stringify(msg));
    }

    quickMatch(name = '乡里玩家'): void {
        this.send({ type: 'quick_match', name });
    }

    createRoom(name = '乡里玩家', code?: string): void {
        this.send({ type: 'create_room', name, code });
    }

    joinRoom(code: string, name = '乡里玩家'): void {
        this.send({ type: 'join_room', name, code });
    }

    fillAiAndStart(): void {
        this.send({ type: 'fill_ai' });
        this.send({ type: 'start_game' });
    }

    play(cardIds: string[]): void {
        this.send({ type: 'play', cardIds });
    }

    pass(): void {
        this.send({ type: 'pass' });
    }

    che(): void {
        this.send({ type: 'che' });
    }

    restart(): void {
        this.send({ type: 'restart' });
    }

    close(): void {
        this.ws?.close();
        this.ws = null;
        this.connected = false;
    }
}
