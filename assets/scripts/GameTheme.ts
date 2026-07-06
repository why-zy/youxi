import { Color } from 'cc';

// 玩法规则：assets/scripts/game/QuXianPengYouRules.ts · 项目根目录 GAME_RULES.md

/**
 * 乡土牌局夜场：墨绿绒毡 + 朱砂点缀 + 旧金描边
 * 避免通用蓝紫渐变，强调川渝牌桌的温度与层次。
 */
export const GameTheme = {
    appName: '渠县朋友',
    appSlogan: '乡里同桌 · 一局见友情',

    colors: {
        bgTop: new Color(22, 48, 52, 255),
        bgMid: new Color(14, 36, 40, 255),
        bgBottom: new Color(8, 18, 22, 255),
        vignette: new Color(0, 0, 0, 140),

        panel: new Color(16, 28, 32, 248),
        panelLight: new Color(24, 42, 48, 242),
        panelSoft: new Color(14, 26, 30, 228),
        panelDark: new Color(6, 12, 16, 252),
        panelStroke: new Color(212, 178, 108, 255),
        panelStrokeDim: new Color(212, 178, 108, 72),

        gold: new Color(228, 194, 112, 255),
        goldLight: new Color(255, 244, 210, 255),
        goldDark: new Color(128, 92, 36, 255),

        primary: new Color(196, 72, 52, 255),
        primaryDark: new Color(142, 48, 38, 255),
        secondary: new Color(48, 118, 128, 255),
        secondaryDark: new Color(28, 78, 88, 255),
        accent: new Color(224, 108, 68, 255),
        che: new Color(168, 58, 48, 255),

        vsAiPanel: new Color(18, 68, 58, 255),
        vsAiPanelHi: new Color(32, 98, 82, 180),

        felt: new Color(18, 108, 72, 255),
        feltLight: new Color(42, 142, 98, 255),
        feltDark: new Color(10, 68, 46, 255),
        feltRim: new Color(118, 88, 44, 255),
        tableLine: new Color(255, 248, 220, 28),

        seatIdle: new Color(16, 28, 32, 235),
        seatActive: new Color(24, 92, 72, 255),
        seatPulse: new Color(255, 148, 88, 48),

        textPrimary: new Color(255, 250, 242, 255),
        textSecondary: new Color(210, 224, 228, 255),
        textMuted: new Color(148, 172, 182, 255),
        textDisabled: new Color(108, 128, 138, 255),

        cardFace: new Color(252, 248, 238, 255),
        cardFaceStroke: new Color(188, 172, 148, 255),
        cardBack: new Color(24, 58, 88, 255),
        cardBackHi: new Color(48, 92, 138, 255),
        cardShadow: new Color(0, 0, 0, 96),
        cardSelectGlow: new Color(255, 214, 108, 72),

        red: new Color(198, 48, 56, 255),
        black: new Color(28, 32, 38, 255),
        success: new Color(68, 178, 118, 255),
        danger: new Color(196, 72, 52, 255),

        shadow: new Color(0, 0, 0, 88),
        shine: new Color(255, 255, 255, 38),
        shineStrong: new Color(255, 255, 255, 72),
        overlay: new Color(0, 0, 0, 120),
    },

    radius: {
        sm: 10,
        md: 16,
        lg: 22,
        xl: 28,
        pill: 40,
    },

    motion: {
        pressScale: 0.96,
        pressMs: 90,
        liftMs: 160,
        cardLiftY: 28,
        fadeMs: 220,
        pulseMs: 900,
    },

    layout: {
        designWidth: 720,
        designHeight: 1280,
        minTouch: 48,
    },
} as const;
