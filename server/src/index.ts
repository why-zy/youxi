import { WebSocketServer, WebSocket } from 'ws';
import { RoomManager } from './RoomManager';
import type { ClientMessage } from '../../assets/scripts/net/Protocol';

const PORT = Number(process.env.PORT ?? 9090);
const rooms = new RoomManager();
const wss = new WebSocketServer({ port: PORT });

console.log(`[pengyou-server] listening on ws://127.0.0.1:${PORT}`);

wss.on('connection', (socket) => {
    const playerId = rooms.registerPlayer(socket);
    socket.send(JSON.stringify({ type: 'welcome', playerId }));

    socket.on('message', (raw) => {
        let msg: ClientMessage;
        try {
            msg = JSON.parse(String(raw)) as ClientMessage;
        } catch {
            socket.send(JSON.stringify({ type: 'error', message: '无效消息' }));
            return;
        }
        try {
            rooms.handle(playerId, msg);
        } catch (e) {
            const message = e instanceof Error ? e.message : String(e);
            socket.send(JSON.stringify({ type: 'error', message }));
        }
    });

    socket.on('close', () => {
        rooms.disconnect(playerId);
    });
});
