/**
 * 渠县朋友 · 扑克规则常量与类型定义
 *
 * 面向开发的结构化描述，供出牌校验、比牌、炸弹等级判断等逻辑引用。
 * 完整人类可读说明见项目根目录 {@link ../../GAME_RULES.md}。
 */

/** 规则文档（项目根目录） */
export const RULES_DOC_PATH = 'GAME_RULES.md';

/** 本模块路径（相对 assets/scripts） */
export const RULES_MODULE_PATH = 'assets/scripts/game/QuXianPengYouRules.ts';

/** 点数（无大小王） */
export type CardRank = '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A' | '2';

/** 花色 */
export type CardSuit = '♠' | '♥' | '♣' | '♦';

// ---------------------------------------------------------------------------
// 基础牌型 · 点数大小
// ---------------------------------------------------------------------------

/**
 * 单牌、对子共用点数顺序：3 最小，2 最大。
 * 索引越大，点数越大。
 */
export const RANK_ORDER: readonly CardRank[] = [
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '10',
    'J',
    'Q',
    'K',
    'A',
    '2',
] as const;

/**
 * 花色次序（同点数 / 同花张数相同时作次级比较）：♠ < ♥ < ♣ < ♦
 * 索引越大，花色越大。
 */
export const SUIT_ORDER: readonly CardSuit[] = ['♠', '♥', '♣', '♦'] as const;

/** 最小点数（单牌/对子） */
export const MIN_RANK: CardRank = '3';

/** 最大点数（单牌/对子） */
export const MAX_RANK: CardRank = '2';

// ---------------------------------------------------------------------------
// 用牌 · 人数 · 先手 · 过牌领出
// ---------------------------------------------------------------------------

/** 标准一副扑克张数（无大小王、无花牌） */
export const STANDARD_DECK_SIZE = 52;

/** 玩家人数（52 张 ÷ 13 张/人 = 4 人） */
export const PLAYER_COUNT = 4;

/** 每人手牌张数 */
export const CARDS_PER_PLAYER = 13;

/**
 * 开局先手：座位 0 先出（东家 / 电脑东）。
 * 正式联网局可由服务端按房主或随机指定，写入 session.currentSeat。
 */
export const OPENING_LEAD_SEAT = 0;

/**
 * 过牌领出：其余 3 人连续「不出」后，领出权归上轮最大出牌者（lastPlaySeat），
 * 清空桌面牌，由其自由出任意合法牌型。
 */
export const PASS_LEAD_RULE = {
    passesNeededToClear: PLAYER_COUNT - 1,
    leadReturnsToLastPlaySeat: true,
} as const;

// ---------------------------------------------------------------------------
// 计分（出完即胜 · 名次分）
// ---------------------------------------------------------------------------

/**
 * 终局计分：按出完先后记名次，名次对应基础分。
 * 炸弹额外奖惩可在后续版本扩展；当前仅名次分。
 */
export const SCORE_RULE = {
    /** 第 1~4 名得分（先出完为第 1） */
    placePoints: [3, 1, 0, -2] as const,
    /** 扯成三张 / 炸弹不另计分（预留开关） */
    bombBonusEnabled: false,
} as const;

// ---------------------------------------------------------------------------
// 牌型枚举（非炸弹普通出牌）
// ---------------------------------------------------------------------------

/** 普通出牌牌型（不含炸弹细分，炸弹见 {@link BombLevel}） */
export enum PlayType {
    /** 单牌：一张，按 {@link RANK_ORDER} 比大小 */
    Single = 'single',
    /** 对子：两张相同点数，对 3 最小，对 2 最大 */
    Pair = 'pair',
}

// ---------------------------------------------------------------------------
// 扯（特殊）
// ---------------------------------------------------------------------------

/**
 * 扯：若有人第一手先出单张 3，而你有对 3，可将手中的对 3 扯出，
 * 与桌上的单 3 合并为三张 3。
 *
 * - 触发条件：对手第一手出单张 3；己方持有对 3
 * - 结果牌型：三张相同点数（三张 3）
 * - 压制：扯成三张后，只有炸弹才能压过（普通单牌、对子、顺子等不能压）
 */
export const CHE_RULE = {
    /** 被扯的桌面牌：第一手出的单张 3 */
    triggerLeadRank: '3' as CardRank,
    triggerLeadPlayType: PlayType.Single,
    /** 己方需持有对 3 */
    requiredPairRank: '3' as CardRank,
    /** 扯后形成三张相同 */
    resultCardCount: 3,
    /** 扯后仅炸弹可压 */
    onlyBombCanBeat: true,
} as const;

// ---------------------------------------------------------------------------
// 炸弹等级（从小到大）
// ---------------------------------------------------------------------------

/**
 * 炸弹等级，数值越大越强。
 * 比较时先比等级，同等级再比具体牌面/张数/花色等细则。
 */
export enum BombLevel {
    /** 一级炸弹：三张相同点数，最小为三个 3 */
    Triple = 1,
    /** 二级炸弹：同花（如 345 同花），按金花（同花）大小排序 */
    Flush = 2,
    /** 板子：如两个 3、两个 4、两个 5；可压过三张同花 */
    BanZi = 3,
    /** 最高级炸弹：四张相同，从四张 3 到四张 2（四张 2 最大） */
    Quad = 4,
}

/** 各炸弹等级简要说明（与 {@link BombLevel} 对应） */
export const BOMB_LEVEL_DESC: Record<BombLevel, string> = {
    [BombLevel.Triple]:
        '一级炸弹：三张相同点数；三张相同为最低档炸弹，最小为三个 3',
    [BombLevel.Flush]:
        '二级炸弹：同花（如 345 同花），按金花（同花）大小排序',
    [BombLevel.BanZi]:
        '板子：如两个 3、两个 4、两个 5；板子可以压过 3 张同花',
    [BombLevel.Quad]:
        '最高级炸弹：四张相同，从四张 3 到四张 2（四张 2 最大）',
};

/** 一级炸弹：三张相同的最小组合为三个 3 */
export const TRIPLE_BOMB_MIN_RANK: CardRank = '3';

/** 四张炸弹点数顺序：四张 3 最小，四张 2 最大 */
export const QUAD_BOMB_RANK_ORDER: readonly CardRank[] = RANK_ORDER;

// ---------------------------------------------------------------------------
// 同花（二级炸弹）比较
// ---------------------------------------------------------------------------

/**
 * 同花比较规则：
 * 1. 先比张数：张数越多越大（3456 同花 > 任意 3 张同花）
 * 2. 张数相同：再比最大点数（按 RANK_ORDER）
 * 3. 最大点数仍相同：再比最大牌花色（按 SUIT_ORDER）
 * 同花必须同花色且点数连续（≥3 张）。
 */
export const FLUSH_COMPARE_RULE = {
    compareByCardCountFirst: true,
    thenByMaxRank: true,
    thenByMaxSuit: true,
    mustBeConsecutive: true,
    minLength: 3,
    example: '3456 同花 > 任意 3 张同花；同张数时比最大点，再比花色',
} as const;

/**
 * 板子 vs 同花交叉压制：
 * - 板子（≥3 对连续对子）可压过 **3 张** 同花
 * - **4 张及以上** 同花可压过板子（任意对子数的板子）
 * - 板子之间：先比对子数，再比最大点数
 */
export const BANZI_FLUSH_CROSS = {
    banZiBeatsFlushLength: 3,
    flushBeatsBanZiMinLength: 4,
} as const;

// ---------------------------------------------------------------------------
// 压制关系摘要（实现出牌校验时的参考）
// ---------------------------------------------------------------------------

/**
 * 炸弹压制关系摘要（等级从低到高）：
 * 1. 三张相同（一级） < 同花（二级） < 板子 < 四张相同（最高）
 * 2. 板子可压过 3 张同花；≥4 张同花可压过板子
 * 3. 同花内部：张数 → 最大点 → 花色
 * 4. 扯成的三张 3：仅炸弹可压
 */
export const BEAT_SUMMARY = {
    banZiBeatsTripleFlush: true,
    longFlushBeatsBanZi: true,
    flushBeatsByCardCount: true,
    cheTripleOnlyBeatenByBomb: true,
} as const;

/** 比较两个点数的顺序，返回负数/0/正数（a<b / a=b / a>b） */
export function compareRank(a: CardRank, b: CardRank): number {
    return RANK_ORDER.indexOf(a) - RANK_ORDER.indexOf(b);
}

/** 比较两个花色的顺序，返回负数/0/正数（a<b / a=b / a>b） */
export function compareSuit(a: CardSuit, b: CardSuit): number {
    return SUIT_ORDER.indexOf(a) - SUIT_ORDER.indexOf(b);
}
