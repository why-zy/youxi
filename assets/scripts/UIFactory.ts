import {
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
        cam.clearColor = GameTheme.colors.bgBottom.clone();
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

        UIFactory.createColorBlock(bg, width, height, GameTheme.colors.bgBottom, undefined, 'BgBottom', 0);
        const mid = UIFactory.createColorBlock(bg, width, height * 0.64, GameTheme.colors.bgMid, undefined, 'BgMid', 0);
        mid.setPosition(0, height * 0.1, 0);
        const top = UIFactory.createColorBlock(bg, width, height * 0.48, GameTheme.colors.bgTop, undefined, 'BgTop', 0);
        top.setPosition(0, height * 0.29, 0);

        const topGlow = UIFactory.createNode('TopGlow', width * 0.78, height * 0.28, bg);
        topGlow.setPosition(0, height * 0.26, 0);
        drawGraphicsEllipse(topGlow, width * 0.78, height * 0.28, new Color(255, 222, 164, 18));

        const leftGlow = UIFactory.createNode('LeftGlow', width * 0.4, height * 0.4, bg);
        leftGlow.setPosition(-width * 0.32, height * 0.02, 0);
        drawGraphicsEllipse(leftGlow, width * 0.4, height * 0.4, new Color(58, 156, 118, 18));

        const rightGlow = UIFactory.createNode('RightGlow', width * 0.42, height * 0.32, bg);
        rightGlow.setPosition(width * 0.34, -height * 0.08, 0);
        drawGraphicsEllipse(rightGlow, width * 0.42, height * 0.32, new Color(54, 94, 156, 16));

        const vignette = UIFactory.createColorBlock(
            bg,
            width,
            height * 0.4,
            GameTheme.colors.vignette,
            undefined,
            'Vignette',
            0,
        );
        vignette.setPosition(0, -height * 0.3, 0);

        const deco = UIFactory.createNode('DecoLine', width * 0.66, 2, bg);
        deco.setPosition(0, height * 0.37, 0);
        UIFactory.drawRoundRect(deco, width * 0.66, 2, 1, GameTheme.colors.panelStrokeDim, undefined, 0);

        const grain = UIFactory.createNode('Grain', width, height, bg);
        const g = grain.addComponent(Graphics);
        g.lineWidth = 1;
        g.strokeColor = new Color(255, 255, 255, 6);
        for (let i = -height; i < width + height; i += 28) {
            g.moveTo(i, -height * 0.5);
            g.lineTo(i + height, height * 0.5);
        }
        g.stroke();

        return bg;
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
        opacity.opacity = enabled ? 255 : 108;
        const labels = node.getComponentsInChildren(Label);
        for (const label of labels) {
            label.color = enabled ? GameTheme.colors.textPrimary : GameTheme.colors.textDisabled;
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
}
