import {
    BlockInputEvents,
    Button,
    Camera,
    Color,
    Graphics,
    Label,
    Layers,
    Node,
    Size,
    UITransform,
    Widget,
    EventTouch,
    view,
    find,
    UIOpacity,
} from 'cc';
import { GameTheme } from './GameTheme';
import { UIInteract } from './UIInteract';

export const UI_LAYER = Layers.Enum.UI_2D;

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

function scaleColor(color: Color, factor: number, alpha = color.a): Color {
    return new Color(
        Math.min(255, Math.round(color.r * factor)),
        Math.min(255, Math.round(color.g * factor)),
        Math.min(255, Math.round(color.b * factor)),
        alpha,
    );
}

function drawGraphicsRect(
    gfxNode: Node,
    width: number,
    height: number,
    radius: number,
    fill: Color,
    stroke?: Color,
    lineWidth = 2,
): void {
    const gfx = gfxNode.getComponent(Graphics) ?? gfxNode.addComponent(Graphics);
    gfx.clear();

    const w = width;
    const h = height;
    const r = Math.max(0, Math.min(radius, w * 0.5, h * 0.5));
    const x = -w * 0.5;
    const y = -h * 0.5;

    if (fill.a > 0) {
        gfx.roundRect(x, y, w, h, r);
        gfx.fillColor = fill;
        gfx.fill();
    }

    if (stroke && stroke.a > 0) {
        gfx.roundRect(x, y, w, h, r);
        gfx.strokeColor = stroke;
        gfx.lineWidth = lineWidth;
        gfx.stroke();
    }
}

function drawGraphicsEllipse(
    gfxNode: Node,
    width: number,
    height: number,
    fill: Color,
    stroke?: Color,
    lineWidth = 2,
): void {
    const gfx = gfxNode.getComponent(Graphics) ?? gfxNode.addComponent(Graphics);
    gfx.clear();

    if (fill.a > 0) {
        gfx.ellipse(0, 0, width * 0.5, height * 0.5);
        gfx.fillColor = fill;
        gfx.fill();
    }

    if (stroke && stroke.a > 0) {
        gfx.ellipse(0, 0, width * 0.5, height * 0.5);
        gfx.strokeColor = stroke;
        gfx.lineWidth = lineWidth;
        gfx.stroke();
    }
}

export class UIFactory {
    static warmup(onReady?: () => void): void {
        onReady?.();
    }

    static getVisibleSize(): Size {
        const s = view.getVisibleSize();
        if (s.width > 1 && s.height > 1) {
            return s;
        }
        return new Size(GameTheme.layout.designWidth, GameTheme.layout.designHeight);
    }

    static applyLayer(node: Node): void {
        node.layer = UI_LAYER;
        for (const child of node.children) {
            UIFactory.applyLayer(child);
        }
    }

    static applySceneBackground(fromNode?: Node): void {
        const scene = fromNode?.scene ?? null;
        const cam =
            scene?.getComponentInChildren(Camera) ??
            find('Canvas')?.getComponentInChildren(Camera) ??
            null;
        if (!cam) {
            return;
        }
        cam.clearFlags = Camera.ClearFlag.SOLID_COLOR;
        cam.clearColor = GameTheme.surface.base.clone();
    }

    static setupSceneHost(host: Node): void {
        host.layer = UI_LAYER;
        const ut = host.getComponent(UITransform) ?? host.addComponent(UITransform);
        const size = UIFactory.getVisibleSize();
        ut.setContentSize(size.width, size.height);
        ut.setAnchorPoint(0.5, 0.5);

        let widget = host.getComponent(Widget);
        if (!widget) {
            widget = host.addComponent(Widget);
        }
        widget.isAlignTop = widget.isAlignBottom = widget.isAlignLeft = widget.isAlignRight = true;
        widget.top = widget.bottom = widget.left = widget.right = 0;
        widget.alignMode = 2;
        widget.updateAlignment();
    }

    static createNode(name: string, width: number, height: number, parent?: Node): Node {
        const node = new Node(name);
        node.layer = UI_LAYER;
        const transform = node.addComponent(UITransform);
        transform.setContentSize(new Size(width, height));
        transform.setAnchorPoint(0.5, 0.5);
        if (parent) {
            node.setParent(parent);
        }
        return node;
    }

    static stretchFull(node: Node): void {
        const widget = node.addComponent(Widget);
        widget.isAlignTop = widget.isAlignBottom = widget.isAlignLeft = widget.isAlignRight = true;
        widget.top = widget.bottom = widget.left = widget.right = 0;
        widget.alignMode = 2;
        widget.updateAlignment();
    }

    static applyLabelStyle(
        label: Label,
        fontSize: number,
        color: Color,
        bold = false,
        align: Label.HorizontalAlign = Label.HorizontalAlign.CENTER,
    ): void {
        label.useSystemFont = true;
        label.fontFamily = 'Microsoft YaHei';
        label.fontSize = fontSize;
        label.lineHeight = Math.floor(fontSize * 1.35);
        label.color = color;
        label.isBold = bold;
        label.horizontalAlign = align;
        label.verticalAlign = Label.VerticalAlign.CENTER;
        label.overflow = Label.Overflow.SHRINK;
        label.enableWrapText = false;
    }

    static drawDropShadow(
        parent: Node,
        width: number,
        height: number,
        radius: number,
        offsetY = -5,
        alpha = 70,
    ): Node {
        const shadow = UIFactory.createNode('DropShadow', width, height, parent);
        shadow.setPosition(0, offsetY, 0);
        shadow.setSiblingIndex(0);
        drawGraphicsRect(shadow, width, height, radius, new Color(0, 0, 0, alpha), undefined, 0);
        return shadow;
    }

    static drawRoundRect(
        parent: Node,
        width: number,
        height: number,
        radius: number,
        fill: Color,
        stroke?: Color,
        lineWidth = 2,
    ): Node {
        const old = parent.getChildByName('Gfx');
        if (old) {
            old.destroy();
        }
        const gfxNode = UIFactory.createNode('Gfx', width, height, parent);
        gfxNode.setSiblingIndex(0);
        drawGraphicsRect(gfxNode, width, height, radius, fill, stroke, lineWidth);
        return gfxNode;
    }

    static createColorBlock(
        parent: Node,
        width: number,
        height: number,
        fill: Color,
        stroke?: Color,
        name = 'ColorBlock',
        radius?: number,
    ): Node {
        const root = UIFactory.createNode(name, width, height, parent);
        const r = radius ?? Math.min(width, height) * 0.12;
        UIFactory.drawRoundRect(root, width, height, r, fill, stroke, stroke ? 2 : 0);
        return root;
    }

    static createRichBackground(parent: Node, width: number, height: number): Node {
        const bg = UIFactory.createNode('Background', width, height, parent);
        bg.setSiblingIndex(0);
        const g = bg.addComponent(Graphics);
        g.fillColor = GameTheme.surface.base;
        g.rect(-width / 2, -height / 2, width, height);
        g.fill();
        g.fillColor = new Color(15, 23, 42, 255);
        g.rect(-width / 2, -height / 2, width, height * 0.55);
        g.fill();
        g.fillColor = new Color(21, 128, 61, 22);
        g.circle(-width * 0.22, height * 0.12, width * 0.28);
        g.fill();
        g.fillColor = new Color(217, 119, 6, 18);
        g.circle(width * 0.25, -height * 0.06, width * 0.22);
        g.fill();
        g.fillColor = new Color(255, 255, 255, 8);
        g.circle(0, 0, width * 0.35);
        g.fill();
        g.fillColor = new Color(0, 0, 0, 120);
        g.rect(-width / 2, -height / 2, width, height * 0.22);
        g.fill();
        return bg;
    }

    static createCinematicBackground(parent: Node, width: number, height: number): Node {
        return UIFactory.createRichBackground(parent, width, height);
    }

    static createGradientBackground(parent: Node, width: number, height: number): Node {
        return UIFactory.createRichBackground(parent, width, height);
    }

    static createGlassPanel(
        parent: Node,
        width: number,
        height: number,
        radius: number,
        y = 0,
        fill = GameTheme.colors.panel,
    ): Node {
        const panel = UIFactory.createNode('GlassPanel', width, height, parent);
        panel.setPosition(0, y, 0);
        UIFactory.drawDropShadow(panel, width + 10, height + 12, radius + 2, -6, 70);

        const base = UIFactory.createNode('Base', width, height, panel);
        UIFactory.drawRoundRect(base, width, height, radius, GameTheme.colors.panelDark, GameTheme.colors.panelStrokeDim, 1.5);

        const face = UIFactory.createNode('Face', width - 4, height - 6, panel);
        face.setPosition(0, 2, 0);
        UIFactory.drawRoundRect(face, width - 4, height - 6, Math.max(8, radius - 2), fill, GameTheme.colors.panelStroke, 1.5);

        const inner = UIFactory.createNode('InnerStroke', width - 18, height - 18, panel);
        UIFactory.drawRoundRect(
            inner,
            width - 18,
            height - 18,
            Math.max(8, radius - 8),
            new Color(0, 0, 0, 0),
            GameTheme.colors.panelStrokeDim,
            1,
        );

        const hi = UIFactory.createNode('PanelHi', width - 28, 6, panel);
        hi.setPosition(0, height * 0.5 - 16, 0);
        UIFactory.drawRoundRect(hi, width - 28, 6, 3, GameTheme.colors.shineStrong, undefined, 0);

        const low = UIFactory.createNode('PanelLow', width - 34, 12, panel);
        low.setPosition(0, -height * 0.5 + 15, 0);
        UIFactory.drawRoundRect(low, width - 34, 12, 6, new Color(0, 0, 0, 28), undefined, 0);
        return panel;
    }

    static createFeaturedCard(
        parent: Node,
        width: number,
        height: number,
        y = 0,
    ): Node {
        const card = UIFactory.createNode('FeaturedCard', width, height, parent);
        card.setPosition(0, y, 0);
        UIFactory.drawDropShadow(card, width + 12, height + 14, GameTheme.radius.xl + 2, -8, 88);

        const base = UIFactory.createNode('Base', width, height, card);
        UIFactory.drawRoundRect(
            base,
            width,
            height,
            GameTheme.radius.xl,
            GameTheme.colors.panelDark,
            GameTheme.colors.panelStrokeDim,
            1.5,
        );

        const face = UIFactory.createNode('Face', width - 4, height - 6, card);
        face.setPosition(0, 2, 0);
        UIFactory.drawRoundRect(
            face,
            width - 4,
            height - 6,
            GameTheme.radius.xl - 2,
            GameTheme.colors.vsAiPanel,
            GameTheme.colors.gold,
            2.5,
        );

        const inner = UIFactory.createNode('Inner', width - 18, height - 18, card);
        UIFactory.drawRoundRect(
            inner,
            width - 18,
            height - 18,
            GameTheme.radius.lg,
            GameTheme.colors.vsAiPanelHi,
            GameTheme.colors.panelStrokeDim,
            1,
        );

        const rail = UIFactory.createNode('Rail', 10, height - 46, card);
        rail.setPosition(-width * 0.5 + 22, 0, 0);
        UIFactory.drawRoundRect(rail, 10, height - 46, 5, GameTheme.colors.gold, undefined, 0);

        const topShine = UIFactory.createNode('TopShine', width - 44, height * 0.34, card);
        topShine.setPosition(0, height * 0.2, 0);
        UIFactory.drawRoundRect(topShine, width - 44, height * 0.34, 18, GameTheme.colors.shine, undefined, 0);
        return card;
    }

    static createPillBadge(
        parent: Node,
        text: string,
        width: number,
        height: number,
        fill: Color,
        textColor: Color,
        x = 0,
        y = 0,
    ): Node {
        const pill = UIFactory.createNode('Pill', width, height, parent);
        pill.setPosition(x, y, 0);
        const radius = height * 0.5;
        const base = UIFactory.createNode('Base', width, height, pill);
        UIFactory.drawRoundRect(base, width, height, radius, scaleColor(fill, 0.7), GameTheme.colors.panelStrokeDim, 1);
        const face = UIFactory.createNode('Face', width - 4, height - 4, pill);
        face.setPosition(0, 1, 0);
        UIFactory.drawRoundRect(face, width - 4, height - 4, radius - 2, fill, GameTheme.colors.panelStrokeDim, 1);
        const hi = UIFactory.createNode('Hi', width - 18, Math.max(6, height * 0.22), pill);
        hi.setPosition(0, height * 0.22, 0);
        UIFactory.drawRoundRect(hi, width - 18, Math.max(6, height * 0.22), 6, GameTheme.colors.shine, undefined, 0);
        UIFactory.createLabel(pill, text, Math.floor(height * 0.42), textColor, 0, true, undefined, width);
        return pill;
    }

    static createLabel(
        parent: Node,
        text: string,
        fontSize: number,
        color: Color,
        y = 0,
        bold = false,
        align: Label.HorizontalAlign = Label.HorizontalAlign.CENTER,
        labelWidth?: number,
    ): Label {
        const parentUt = parent.getComponent(UITransform);
        const w = labelWidth ?? parentUt?.contentSize.width ?? 400;
        const node = UIFactory.createNode('Label', w, fontSize + 16, parent);
        node.setPosition(0, y, 0);
        const label = node.addComponent(Label);
        label.string = text;
        UIFactory.applyLabelStyle(label, fontSize, color, bold, align);
        return label;
    }

    static addPressFeedback(node: Node): void {
        node.on(Node.EventType.TOUCH_START, () => {
            if (!node.active) {
                return;
            }
            UIInteract.pressDown(node);
        });
        const reset = (): void => {
            UIInteract.pressUp(node);
        };
        node.on(Node.EventType.TOUCH_END, reset);
        node.on(Node.EventType.TOUCH_CANCEL, reset);
    }

    static setButtonEnabled(node: Node, enabled: boolean): void {
        const opacity = node.getComponent(UIOpacity) ?? node.addComponent(UIOpacity);
        opacity.opacity = enabled ? 255 : Math.round(255 * GameTheme.opacity.disabled);
        let block = node.getComponent(BlockInputEvents);
        if (!enabled) {
            if (!block) {
                block = node.addComponent(BlockInputEvents);
            }
        } else if (block) {
            block.destroy();
        }
        const btn = node.getComponent(Button);
        if (btn) {
            btn.interactable = enabled;
        }
        const labels = node.getComponentsInChildren(Label);
        for (const label of labels) {
            label.color = enabled ? GameTheme.onSurface.primary : GameTheme.onSurface.disabled;
        }
    }

    static createTappableRow(
        parent: Node,
        width: number,
        height: number,
        onTap: () => void,
        name = 'TappableRow',
    ): Node {
        const row = UIFactory.createNode(name, width, height, parent);
        UIFactory.addPressFeedback(row);
        row.on(Node.EventType.TOUCH_END, (event: EventTouch) => {
            event.propagationStopped = true;
            onTap();
        });
        return row;
    }

    static createButton(
        parent: Node,
        text: string,
        width: number,
        height: number,
        fill: Color,
        stroke: Color,
        onTap: () => void,
        y = 0,
        fontSize?: number,
    ): Node {
        const btn = UIFactory.createNode(`Btn_${text}`, width, height, parent);
        btn.setPosition(0, y, 0);
        const radius = Math.min(GameTheme.radius.pill, height * 0.48);
        UIFactory.drawDropShadow(btn, width + 6, height + 10, radius + 2, -5, 62);
        const base = UIFactory.createNode('Base', width, height, btn);
        UIFactory.drawRoundRect(base, width, height, radius, scaleColor(fill, 0.72), stroke, 1.5);
        const face = UIFactory.createNode('PressFace', width - 4, height - 6, btn);
        face.setPosition(0, 2, 0);
        UIFactory.drawRoundRect(face, width - 4, height - 6, radius - 2, fill, stroke, 2);
        const shineH = Math.max(8, height * 0.22);
        const shine = UIFactory.createNode('BtnShine', width - 12, shineH, btn);
        shine.setPosition(0, height * 0.5 - shineH * 0.65, 0);
        UIFactory.drawRoundRect(shine, width - 16, shineH, shineH * 0.45, GameTheme.colors.shineStrong, undefined, 0);
        UIFactory.createLabel(
            btn,
            text,
            fontSize ?? Math.floor(height * 0.36),
            GameTheme.colors.textPrimary,
            0,
            true,
            Label.HorizontalAlign.CENTER,
            width - 16,
        );
        UIFactory.addPressFeedback(btn);

        btn.on(Node.EventType.TOUCH_END, (event: EventTouch) => {
            event.propagationStopped = true;
            onTap();
        });
        return btn;
    }

    static createPrimaryButton(
        parent: Node,
        text: string,
        width: number,
        height: number,
        onTap: () => void,
        y = 0,
    ): Node {
        const btn = UIFactory.createNode(`BtnPrimary_${text}`, width, height, parent);
        btn.setPosition(0, y, 0);
        const radius = Math.min(GameTheme.radius.pill, height * 0.48);
        UIFactory.drawDropShadow(btn, width + 8, height + 12, radius + 2, -6, 78);
        const base = UIFactory.createNode('Base', width, height, btn);
        UIFactory.drawRoundRect(
            base,
            width,
            height,
            radius,
            GameTheme.colors.primaryDark,
            GameTheme.colors.goldDark,
            2,
        );
        const face = UIFactory.createNode('Face', width - 4, height - 6, btn);
        face.setPosition(0, 2, 0);
        UIFactory.drawRoundRect(face, width - 4, height - 6, radius - 2, GameTheme.colors.primary, GameTheme.colors.gold, 2.5);
        const shine = UIFactory.createNode('Shine', width - 20, Math.max(10, height * 0.28), btn);
        shine.setPosition(0, height * 0.22, 0);
        UIFactory.drawRoundRect(shine, width - 20, Math.max(10, height * 0.28), 8, GameTheme.colors.shineStrong, undefined, 0);
        const inner = UIFactory.createNode('Inner', width - 20, height - 22, btn);
        UIFactory.drawRoundRect(
            inner,
            width - 20,
            height - 22,
            Math.max(8, radius - 10),
            new Color(0, 0, 0, 0),
            new Color(255, 244, 214, 66),
            1,
        );
        UIFactory.createLabel(btn, text, Math.floor(height * 0.38), GameTheme.colors.textPrimary, 0, true, undefined, width - 12);
        UIFactory.addPressFeedback(btn);
        btn.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            e.propagationStopped = true;
            onTap();
        });
        return btn;
    }

    static createSecondaryButton(
        parent: Node,
        text: string,
        width: number,
        height: number,
        onTap: () => void,
        y = 0,
    ): Node {
        return UIFactory.createButton(
            parent,
            text,
            width,
            height,
            GameTheme.colors.panelLight,
            GameTheme.colors.panelStroke,
            onTap,
            y,
        );
    }

    static drawFeltTable(node: Node, width: number, height: number): void {
        const old = node.getChildByName('FeltGfx');
        if (old) {
            old.destroy();
        }
        const felt = UIFactory.createNode('FeltGfx', width, height, node);
        felt.setSiblingIndex(0);
        const glow = UIFactory.createNode('FeltGlow', width * 0.9, height * 0.75, felt);
        glow.setPosition(0, -8, 0);
        glow.setSiblingIndex(0);
        drawGraphicsEllipse(glow, width * 0.9, height * 0.75, new Color(22, 132, 84, 42));

        UIFactory.drawDropShadow(felt, width + 16, height + 18, 28, -10, 100);

        const base = UIFactory.createNode('Base', width, height, felt);
        UIFactory.drawRoundRect(base, width, height, 28, scaleColor(GameTheme.colors.felt, 0.76), GameTheme.colors.feltRim, 5);

        const face = UIFactory.createNode('Face', width - 8, height - 10, felt);
        face.setPosition(0, 3, 0);
        UIFactory.drawRoundRect(face, width - 8, height - 10, 25, GameTheme.colors.felt, GameTheme.colors.feltRim, 2);

        const inner = UIFactory.createNode('FeltInner', width * 0.9, height * 0.84, felt);
        UIFactory.drawRoundRect(inner, width * 0.9, height * 0.84, 19, GameTheme.colors.feltDark, GameTheme.colors.tableLine, 1);

        const innerHi = UIFactory.createNode('FeltHi', width * 0.58, height * 0.12, felt);
        innerHi.setPosition(0, height * 0.25, 0);
        UIFactory.drawRoundRect(innerHi, width * 0.58, height * 0.12, 12, new Color(60, 168, 116, 46), undefined, 0);

        const center = UIFactory.createNode('CenterEllipse', width * 0.42, height * 0.22, felt);
        drawGraphicsEllipse(center, width * 0.42, height * 0.22, new Color(0, 0, 0, 0), GameTheme.colors.tableLine, 2);

        const line = UIFactory.createNode('CenterLine', width * 0.5, 2, felt);
        UIFactory.drawRoundRect(line, width * 0.5, 2, 1, GameTheme.colors.tableLine, undefined, 0);
    }

    static createBottomDock(parent: Node, width: number, height: number, y: number): Node {
        const dock = UIFactory.createNode('BottomDock', width, height, parent);
        dock.setPosition(0, y, 0);
        UIFactory.drawDropShadow(dock, width, height + 14, 0, -10, 82);
        UIFactory.drawRoundRect(
            dock,
            width,
            height,
            0,
            GameTheme.colors.panelDark,
            GameTheme.colors.panelStrokeDim,
            1,
        );
        const topLine = UIFactory.createNode('DockLine', width, 2, dock);
        topLine.setPosition(0, height * 0.5 - 1, 0);
        UIFactory.drawRoundRect(topLine, width, 2, 0, GameTheme.colors.panelStrokeDim, undefined, 0);
        const glow = UIFactory.createNode('DockGlow', width * 0.6, 18, dock);
        glow.setPosition(0, height * 0.5 - 10, 0);
        UIFactory.drawRoundRect(glow, width * 0.6, 18, 9, GameTheme.colors.shine, undefined, 0);
        return dock;
    }

    static createSurface(
        parent: Node,
        name: string,
        width: number,
        height: number,
        y = 0,
        elevated = false,
    ): Node {
        const node = UIFactory.createNode(name, width, height, parent);
        node.setPosition(0, y, 0);
        UIFactory.drawDropShadow(
            node,
            width + 8,
            height + 10,
            GameTheme.radius.lg + 2,
            GameTheme.elevation.md.offsetY,
            GameTheme.elevation.md.alpha,
        );
        const bg = elevated ? GameTheme.surface.elevated : GameTheme.surface.overlay;
        UIFactory.drawRoundRect(node, width, height, GameTheme.radius.lg, bg, GameTheme.surface.hairline, 1);
        const hi = UIFactory.createNode('SurfaceHi', width - 24, 22, node);
        hi.setPosition(0, height * 0.5 - 18, 0);
        UIFactory.drawRoundRect(hi, width - 24, 22, 8, new Color(255, 255, 255, 10), undefined, 0);
        return node;
    }

    static createGameButton(
        parent: Node,
        text: string,
        width: number,
        height: number,
        variant: ButtonVariant,
        onTap?: () => void,
        y = 0,
    ): Node {
        const h = Math.max(height, GameTheme.touch.minTarget);
        const colors = {
            primary: {
                fill: GameTheme.brand.gold,
                stroke: GameTheme.brand.goldDark,
                text: GameTheme.onSurface.inverse,
            },
            secondary: {
                fill: GameTheme.surface.elevated,
                stroke: GameTheme.surface.hairline,
                text: GameTheme.onSurface.primary,
            },
            danger: {
                fill: GameTheme.brand.danger,
                stroke: GameTheme.brand.che,
                text: GameTheme.onSurface.primary,
            },
        }[variant];
        const btn = UIFactory.createNode(`Btn_${text}`, width, h, parent);
        btn.setPosition(0, y, 0);
        const radius = Math.min(GameTheme.radius.md, h * 0.45);
        UIFactory.drawDropShadow(btn, width + 6, h + 8, radius + 2, -5, GameTheme.elevation.sm.alpha);
        UIFactory.drawRoundRect(btn, width, h, radius, colors.fill, colors.stroke, variant === 'secondary' ? 1.5 : 2);
        UIFactory.createLabel(
            btn,
            text,
            GameTheme.typography.label,
            colors.text,
            0,
            true,
            Label.HorizontalAlign.CENTER,
            width - 12,
        );
        const button = btn.addComponent(Button);
        button.transition = Button.Transition.NONE;
        UIFactory.addPressFeedback(btn);
        if (onTap) {
            btn.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
                e.propagationStopped = true;
                onTap();
            });
        }
        return btn;
    }

    static createSeatChip(
        parent: Node,
        name: string,
        displayName: string,
        isSelf = false,
    ): { root: Node; nameLabel: Label; countLabel: Label; turnRing: Node } {
        const root = UIFactory.createNode(name, 96, 120, parent);
        const turnRing = UIFactory.createNode('TurnRing', 80, 80, root);
        turnRing.setPosition(0, 14, 0);
        turnRing.active = false;
        UIFactory.drawRoundRect(turnRing, 80, 80, 40, new Color(0, 0, 0, 0), GameTheme.brand.gold, 3);

        const avatar = UIFactory.createNode('Avatar', 64, 64, root);
        avatar.setPosition(0, 14, 0);
        UIFactory.drawRoundRect(
            avatar,
            64,
            64,
            32,
            isSelf ? GameTheme.brand.primary : GameTheme.surface.elevated,
            isSelf ? GameTheme.brand.gold : GameTheme.surface.hairline,
            2,
        );
        UIFactory.createLabel(
            avatar,
            displayName.charAt(0),
            GameTheme.typography.subtitle,
            GameTheme.onSurface.primary,
            0,
            true,
        );

        const nameLabel = UIFactory.createLabel(
            root,
            displayName,
            GameTheme.typography.caption,
            GameTheme.onSurface.secondary,
            -28,
        );
        const countLabel = UIFactory.createLabel(
            root,
            '0 张',
            GameTheme.typography.label,
            GameTheme.brand.gold,
            -48,
        );
        return { root, nameLabel, countLabel, turnRing };
    }

    static createWoodTable(
        parent: Node,
        width: number,
        height: number,
        y = 0,
    ): { root: Node; pit: Node } {
        const root = UIFactory.createNode('WoodTable', width + 44, height + 44, parent);
        root.setPosition(0, y, 0);
        UIFactory.drawDropShadow(
            root,
            width + 20,
            height + 24,
            30,
            GameTheme.elevation.lg.offsetY,
            GameTheme.elevation.lg.alpha,
        );

        const frame = UIFactory.createNode('Frame', width + 40, height + 40, root);
        UIFactory.drawRoundRect(frame, width + 40, height + 40, 28, GameTheme.table.wood, GameTheme.table.rail, 3);
        const frameHi = UIFactory.createNode('FrameHi', width + 24, 14, root);
        frameHi.setPosition(0, (height + 40) * 0.5 - 12, 0);
        UIFactory.drawRoundRect(frameHi, width + 24, 14, 6, GameTheme.table.woodHi, undefined, 0);

        const felt = UIFactory.createNode('Felt', width, height, root);
        const feltGfx = felt.addComponent(Graphics);
        feltGfx.fillColor = GameTheme.table.felt;
        feltGfx.roundRect(-width / 2, -height / 2, width, height, height * 0.42);
        feltGfx.fill();
        feltGfx.fillColor = GameTheme.table.feltDark;
        feltGfx.roundRect(-width / 2 + 10, -height / 2 + 10, width - 20, height - 20, height * 0.38);
        feltGfx.fill();
        feltGfx.lineWidth = 1.5;
        feltGfx.strokeColor = GameTheme.table.line;
        feltGfx.ellipse(0, 0, width * 0.38, height * 0.18);
        feltGfx.stroke();

        const pit = UIFactory.createNode('Pit', width * 0.56, 76, root);
        pit.setPosition(0, -18, 0);
        UIFactory.drawRoundRect(pit, width * 0.56, 76, 16, GameTheme.table.well, GameTheme.table.line, 1);
        return { root, pit };
    }

    static createBottomNav(
        parent: Node,
        width: number,
        y: number,
        items: { id: string; label: string }[],
        activeId: string,
        onSelect: (id: string) => void,
    ): Node {
        const barH = 72;
        const bar = UIFactory.createNode('BottomNav', width, barH, parent);
        bar.setPosition(0, y, 0);
        UIFactory.drawRoundRect(bar, width, barH, 0, new Color(15, 23, 42, 235), GameTheme.surface.hairline, 1);
        const step = width / items.length;
        items.forEach((item, i) => {
            const tab = UIFactory.createNode(item.id, step, barH, bar);
            tab.setPosition(-width / 2 + step * (i + 0.5), 0, 0);
            const active = item.id === activeId;
            const icon = UIFactory.createNode('Icon', 32, 24, tab);
            icon.setPosition(0, 10, 0);
            UIFactory.drawRoundRect(
                icon,
                32,
                24,
                6,
                active ? GameTheme.brand.gold : GameTheme.surface.elevated,
                active ? GameTheme.brand.goldDark : GameTheme.surface.hairline,
                1,
            );
            UIFactory.createLabel(
                tab,
                item.label,
                GameTheme.typography.caption,
                active ? GameTheme.brand.gold : GameTheme.onSurface.muted,
                -16,
                active,
            );
            if (active) {
                const indicator = UIFactory.createNode('Indicator', 28, 4, tab);
                indicator.setPosition(0, -28, 0);
                UIFactory.drawRoundRect(indicator, 28, 4, 2, GameTheme.brand.gold, undefined, 0);
            }
            const btn = tab.addComponent(Button);
            btn.transition = Button.Transition.NONE;
            tab.on(Button.EventType.CLICK, () => onSelect(item.id), tab);
            UIFactory.addPressFeedback(tab);
        });
        return bar;
    }

    static createStatusToast(parent: Node, text: string, y = 0): { root: Node; label: Label } {
        const tw = 520;
        const th = 40;
        const root = UIFactory.createNode('StatusToast', tw, th, parent);
        root.setPosition(0, y, 0);
        UIFactory.drawRoundRect(root, tw, th, th / 2, new Color(15, 23, 42, 210), GameTheme.surface.hairline, 1);
        const label = UIFactory.createLabel(
            root,
            text,
            GameTheme.typography.label,
            GameTheme.onSurface.secondary,
            0,
            false,
            Label.HorizontalAlign.CENTER,
            tw - 24,
        );
        return { root, label };
    }

    static createTopBar(parent: Node, width: number, y: number): Node {
        const barH = 64;
        const bar = UIFactory.createNode('TopBar', width, barH, parent);
        bar.setPosition(0, y, 0);
        UIFactory.drawRoundRect(bar, width, barH, 0, new Color(15, 23, 42, 220), GameTheme.surface.hairline, 1);
        return bar;
    }

    static createCoinCapsule(parent: Node, amount: string, x: number, y: number): Node {
        const w = 128;
        const h = 36;
        const node = UIFactory.createNode('CoinCapsule', w, h, parent);
        node.setPosition(x, y, 0);
        UIFactory.drawRoundRect(node, w, h, h / 2, GameTheme.surface.elevated, GameTheme.brand.gold, 1.5);
        UIFactory.createLabel(
            node,
            `金币 ${amount}`,
            GameTheme.typography.label,
            GameTheme.brand.gold,
            0,
            true,
            Label.HorizontalAlign.CENTER,
            w - 8,
        );
        return node;
    }

    static createAvatarChip(parent: Node, name: string, x: number, y: number): Node {
        const node = UIFactory.createNode('AvatarChip', 44, 44, parent);
        node.setPosition(x, y, 0);
        UIFactory.drawRoundRect(node, 44, 44, 22, GameTheme.brand.primary, GameTheme.brand.gold, 2);
        UIFactory.createLabel(node, name.charAt(0), GameTheme.typography.body, GameTheme.onSurface.primary, 0, true);
        return node;
    }

    static createModeCard(
        parent: Node,
        title: string,
        subtitle: string,
        width: number,
        height: number,
        y: number,
        featured = false,
        onTap?: () => void,
    ): Node {
        const card = UIFactory.createSurface(parent, 'ModeCard', width, height, y, featured);
        const icon = UIFactory.createNode('Icon', 72, 72, card);
        icon.setPosition(-width / 2 + 56, 0, 0);
        UIFactory.drawRoundRect(
            icon,
            72,
            72,
            GameTheme.radius.md,
            featured ? GameTheme.brand.gold : GameTheme.brand.primary,
            featured ? GameTheme.brand.goldDark : GameTheme.brand.primaryDark,
            2,
        );
        const titleLbl = UIFactory.createLabel(
            card,
            title,
            GameTheme.typography.body,
            GameTheme.onSurface.primary,
            12,
            true,
            Label.HorizontalAlign.LEFT,
            width - 150,
        );
        titleLbl.node.setPosition(20, 0, 0);
        const subLbl = UIFactory.createLabel(
            card,
            subtitle,
            GameTheme.typography.caption,
            GameTheme.onSurface.muted,
            -14,
            false,
            Label.HorizontalAlign.LEFT,
            width - 150,
        );
        subLbl.node.setPosition(20, 0, 0);
        if (!featured) {
            const arrow = UIFactory.createNode('Arrow', 16, 16, card);
            arrow.setPosition(width / 2 - 28, 0, 0);
            const ag = arrow.addComponent(Graphics);
            ag.fillColor = GameTheme.onSurface.muted;
            ag.moveTo(-6, 6);
            ag.lineTo(6, 0);
            ag.lineTo(-6, -6);
            ag.close();
            ag.fill();
        }
        if (onTap) {
            UIFactory.createTappableRow(card, width, height, onTap, 'TapArea');
        }
        return card;
    }

    static createActionDock(parent: Node, width: number, y: number): Node {
        const h = 88;
        const dock = UIFactory.createNode('ActionDock', width, h, parent);
        dock.setPosition(0, y, 0);
        UIFactory.drawRoundRect(dock, width, h, 0, new Color(15, 23, 42, 238), GameTheme.surface.hairline, 1);
        const hi = UIFactory.createNode('DockHi', width * 0.5, 12, dock);
        hi.setPosition(0, h / 2 - 8, 0);
        UIFactory.drawRoundRect(hi, width * 0.5, 12, 6, new Color(255, 255, 255, 8), undefined, 0);
        return dock;
    }

    static staggerPopIn(nodes: Node[], startDelaySec = 0): void {
        UIInteract.staggerPopIn(nodes, startDelaySec);
    }
}
