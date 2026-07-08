import { Color } from 'cc';

// 玩法规则：assets/scripts/game/QuXianPengYouRules.ts · 项目根目录 GAME_RULES.md

/**
 * 现代移动棋牌设计系统（ui-ux-pro-max · Card & Board Game）
 * 深色影院背景 + 绒毡牌桌 + 木框 + 玻璃态浮层
 */
export const GameTheme = {
    appName: '渠县朋友',
    appSlogan: '乡里同桌 · 一局见友情',

    surface: {
        base: new Color(15, 23, 42, 255),
        elevated: new Color(22, 32, 52, 242),
        overlay: new Color(10, 14, 24, 228),
        hairline: new Color(255, 255, 255, 20),
    },

    onSurface: {
        primary: new Color(255, 250, 242, 255),
        secondary: new Color(210, 220, 232, 255),
        muted: new Color(148, 162, 184, 255),
        disabled: new Color(100, 116, 139, 255),
        inverse: new Color(15, 23, 42, 255),
    },

    brand: {
        primary: new Color(217, 119, 6, 255),
        primaryDark: new Color(180, 83, 9, 255),
        accent: new Color(21, 128, 61, 255),
        accentDark: new Color(22, 101, 52, 255),
        gold: new Color(234, 196, 106, 255),
        goldLight: new Color(255, 244, 214, 255),
        goldDark: new Color(146, 104, 36, 255),
        che: new Color(185, 58, 48, 255),
        danger: new Color(220, 38, 38, 255),
    },

    table: {
        felt: new Color(21, 128, 61, 255),
        feltLight: new Color(34, 160, 82, 255),
        feltDark: new Color(14, 78, 48, 255),
        wood: new Color(92, 58, 32, 255),
        woodHi: new Color(138, 92, 52, 255),
        rail: new Color(118, 82, 44, 255),
        line: new Color(255, 248, 220, 32),
        well: new Color(8, 48, 32, 180),
    },

    card: {
        face: new Color(252, 248, 240, 255),
        faceStroke: new Color(188, 172, 148, 255),
        back: new Color(18, 42, 72, 255),
        backHi: new Color(36, 72, 118, 255),
        selectGlow: new Color(255, 214, 108, 88),
        red: new Color(198, 48, 56, 255),
        black: new Color(28, 32, 38, 255),
    },

    /** @deprecated 使用 surface/onSurface/brand；保留以兼容旧引用 */
    colors: {
        bgTop: new Color(18, 28, 48, 255),
        bgMid: new Color(12, 20, 36, 255),
        bgBottom: new Color(8, 14, 26, 255),
        vignette: new Color(0, 0, 0, 150),

        panel: new Color(22, 32, 52, 242),
        panelLight: new Color(30, 42, 64, 238),
        panelSoft: new Color(18, 28, 46, 220),
        panelDark: new Color(8, 12, 22, 252),
        panelStroke: new Color(234, 196, 106, 255),
        panelStrokeDim: new Color(255, 255, 255, 20),

        gold: new Color(234, 196, 106, 255),
        goldLight: new Color(255, 244, 214, 255),
        goldDark: new Color(146, 104, 36, 255),

        primary: new Color(217, 119, 6, 255),
        primaryDark: new Color(180, 83, 9, 255),
        secondary: new Color(48, 118, 140, 255),
        secondaryDark: new Color(28, 78, 98, 255),
        accent: new Color(224, 108, 68, 255),
        che: new Color(185, 58, 48, 255),

        vsAiPanel: new Color(18, 68, 52, 255),
        vsAiPanelHi: new Color(28, 98, 72, 170),

        felt: new Color(21, 128, 61, 255),
        feltLight: new Color(34, 160, 82, 255),
        feltDark: new Color(14, 78, 48, 255),
        feltRim: new Color(118, 82, 44, 255),
        tableLine: new Color(255, 248, 220, 32),

        seatIdle: new Color(18, 28, 46, 235),
        seatActive: new Color(24, 92, 62, 255),
        seatPulse: new Color(255, 180, 80, 52),

        textPrimary: new Color(255, 250, 242, 255),
        textSecondary: new Color(210, 220, 232, 255),
        textMuted: new Color(148, 162, 184, 255),
        textDisabled: new Color(100, 116, 139, 255),

        cardFace: new Color(252, 248, 240, 255),
        cardFaceStroke: new Color(188, 172, 148, 255),
        cardBack: new Color(18, 42, 72, 255),
        cardBackHi: new Color(36, 72, 118, 255),
        cardShadow: new Color(0, 0, 0, 100),
        cardSelectGlow: new Color(255, 214, 108, 88),

        red: new Color(198, 48, 56, 255),
        black: new Color(28, 32, 38, 255),
        success: new Color(68, 178, 118, 255),
        danger: new Color(220, 38, 38, 255),

        shadow: new Color(0, 0, 0, 90),
        shine: new Color(255, 255, 255, 42),
        shineStrong: new Color(255, 255, 255, 76),
        overlay: new Color(0, 0, 0, 128),
    },

    typography: {
        display: 32,
        title: 24,
        subtitle: 20,
        body: 16,
        label: 14,
        caption: 13,
        lineHeight: 1.4,
    },

    spacing: {
        xs: 4,
        sm: 8,
        md: 16,
        lg: 24,
        xl: 32,
        xxl: 48,
    },

    elevation: {
        sm: { offsetY: -4, alpha: 60 },
        md: { offsetY: -8, alpha: 88 },
        lg: { offsetY: -12, alpha: 110 },
    },

    radius: {
        sm: 10,
        md: 16,
        lg: 22,
        xl: 28,
        pill: 40,
    },

    motion: {
        pressScale: 0.97,
        pressMs: 110,
        liftMs: 160,
        cardLiftY: 28,
        fadeMs: 240,
        pulseMs: 1100,
        staggerMs: 40,
    },

    layout: {
        designWidth: 720,
        designHeight: 1280,
        minTouch: 48,
    },

    touch: {
        minTarget: 48,
        gap: 8,
    },

    opacity: {
        disabled: 0.42,
    },
} as const;
