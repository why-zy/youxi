import { Color } from 'cc';

// 玩法规则：assets/scripts/game/QuXianPengYouRules.ts · 项目根目录 GAME_RULES.md

/** 川渝乡土棋牌：深蓝绿夜空 + 暖金 + 橙红 CTA */
export const GameTheme = {
    appName: '渠县朋友',
    appSlogan: '乡里同桌 · 一局见友情',

    colors: {
        bgTop: new Color(17, 38, 74, 255),
        bgMid: new Color(13, 56, 70, 255),
        bgBottom: new Color(7, 24, 34, 255),
        vignette: new Color(0, 0, 0, 128),

        panel: new Color(20, 33, 48, 244),
        panelLight: new Color(28, 46, 64, 238),
        panelSoft: new Color(17, 29, 42, 220),
        panelDark: new Color(8, 16, 28, 248),
        panelStroke: new Color(214, 184, 102, 255),
        panelStrokeDim: new Color(214, 184, 102, 92),

        gold: new Color(236, 202, 118, 255),
        goldLight: new Color(255, 239, 196, 255),
        goldDark: new Color(143, 105, 38, 255),

        primary: new Color(224, 132, 54, 255),
        primaryDark: new Color(172, 94, 34, 255),
        secondary: new Color(52, 108, 150, 255),
        secondaryDark: new Color(34, 74, 114, 255),
        accent: new Color(212, 92, 70, 255),
        che: new Color(146, 66, 54, 255),

        vsAiPanel: new Color(20, 74, 58, 255),
        vsAiPanelHi: new Color(34, 104, 82, 166),

        felt: new Color(20, 118, 78, 255),
        feltLight: new Color(40, 150, 102, 255),
        feltDark: new Color(11, 74, 48, 255),
        feltRim: new Color(110, 82, 42, 255),
        tableLine: new Color(255, 245, 214, 22),

        seatIdle: new Color(18, 31, 46, 238),
        seatActive: new Color(20, 84, 64, 255),
        seatPulse: new Color(255, 142, 78, 40),

        textPrimary: new Color(255, 248, 238, 255),
        textSecondary: new Color(214, 228, 236, 255),
        textMuted: new Color(160, 184, 198, 255),

        cardFace: new Color(249, 246, 238, 255),
        cardFaceStroke: new Color(192, 180, 158, 255),
        cardBack: new Color(27, 67, 114, 255),
        cardBackHi: new Color(57, 102, 156, 255),
        cardShadow: new Color(0, 0, 0, 92),

        red: new Color(202, 54, 62, 255),
        black: new Color(34, 38, 44, 255),
        success: new Color(72, 178, 118, 255),

        shadow: new Color(0, 0, 0, 82),
        shine: new Color(255, 255, 255, 34),
        shineStrong: new Color(255, 255, 255, 64),
    },

    radius: {
        sm: 10,
        md: 16,
        lg: 22,
        xl: 28,
        pill: 40,
    },

    layout: {
        designWidth: 720,
        designHeight: 1280,
    },
} as const;
