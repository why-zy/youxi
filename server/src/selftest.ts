/**
 * 规则自测（不依赖 Cocos）：验证领出权、扯条件、同花比较、计分。
 * 运行：cd server && npm run test:rules
 */
import { GameContext } from '../../assets/scripts/game/GameContext';
import { GameSession } from '../../assets/scripts/game/GameSession';
import { analyzePlay, canBeatPlay } from '../../assets/scripts/game/PlayPattern';
import { canChe } from '../../assets/scripts/game/PlayValidator';
import type { PlayingCard } from '../../assets/scripts/game/PlayingCard';
import { BombLevel } from '../../assets/scripts/game/QuXianPengYouRules';

function card(id: string, rank: PlayingCard['rank'], suit: PlayingCard['suit']): PlayingCard {
    return { id, rank, suit };
}

let failed = 0;

function assert(cond: boolean, msg: string): void {
    if (!cond) {
        failed++;
        console.error('FAIL:', msg);
    } else {
        console.log('OK:', msg);
    }
}

GameContext.tableMode = 'vsAi';

// 同花张数比较
{
    const short = analyzePlay([card('a', '3', '♠'), card('b', '4', '♠'), card('c', '5', '♠')])!;
    const long = analyzePlay([
        card('d', '3', '♥'),
        card('e', '4', '♥'),
        card('f', '5', '♥'),
        card('g', '6', '♥'),
    ])!;
    assert(short.bombLevel === BombLevel.Flush, '3 张同花识别');
    assert(long.bombLevel === BombLevel.Flush && long.flushLength === 4, '4 张同花识别');
    assert(canBeatPlay(short, long), '4 张同花压过 3 张同花');
}

// 板子压 3 张同花；4 张同花压板子
{
    const flush3 = analyzePlay([card('a', '3', '♠'), card('b', '4', '♠'), card('c', '5', '♠')])!;
    const banzi = analyzePlay([
        card('d', '3', '♥'),
        card('e', '3', '♣'),
        card('f', '4', '♥'),
        card('g', '4', '♣'),
        card('h', '5', '♥'),
        card('i', '5', '♣'),
    ])!;
    const flush4 = analyzePlay([
        card('j', '6', '♦'),
        card('k', '7', '♦'),
        card('l', '8', '♦'),
        card('m', '9', '♦'),
    ])!;
    assert(canBeatPlay(flush3, banzi), '板子压 3 张同花');
    assert(canBeatPlay(banzi, flush4), '4 张同花压板子');
}

// 过牌领出权归 lastPlaySeat
{
    const s = new GameSession();
    s.start({ localSeat: 3, humanSeats: [3] });
    // 座位 0 出单牌
    const lead = s.players[0].hand[0];
    s.currentSeat = 0;
    assert(s.tryPlay(0, [lead]), '座位0出牌');
    const leadSeat = s.lastPlaySeat;
    assert(s.tryPass(1), '座位1不出');
    assert(s.tryPass(2), '座位2不出');
    assert(s.tryPass(3), '座位3不出');
    assert(s.currentSeat === leadSeat, `领出权应归 ${leadSeat}，实际 ${s.currentSeat}`);
    assert(s.lastPlay === null, '桌面应清空');
}

// 扯：仅领出单 3 可扯；跟出单 3 不可扯
{
    const s = new GameSession();
    s.start({ localSeat: 3, humanSeats: [3] });
    // 强制座位0手牌含单3，座位1含对3
    const three0 = card('t0', '3', '♠');
    const three1a = card('t1a', '3', '♥');
    const three1b = card('t1b', '3', '♣');
    s.players[0].hand = [three0, ...s.players[0].hand.filter((c) => c.rank !== '3')].slice(0, 13);
    s.players[1].hand = [three1a, three1b, ...s.players[1].hand.filter((c) => c.rank !== '3')].slice(0, 13);
    s.currentSeat = 0;
    s.lastPlay = null;
    assert(s.tryPlay(0, [three0]), '领出单3');
    assert(s.isFirstResponseOnTrick === true, '下家应对领出单3时可扯');
    assert(canChe(s.lastPlay, s.players[1].hand, s.isFirstResponseOnTrick), '座位1可扯');
}

console.log(failed === 0 ? '\nAll tests passed.' : `\n${failed} test(s) failed.`);
process.exit(failed === 0 ? 0 : 1);
