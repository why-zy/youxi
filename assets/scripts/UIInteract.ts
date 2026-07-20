import { Label, Node, Tween, tween, UIOpacity, Vec3 } from 'cc';
import { GameTheme } from './GameTheme';

const PULSE_TAG = 88001;

export class UIInteract {
    static stopNodeTweens(node: Node): void {
        Tween.stopAllByTarget(node);
    }

    static pressDown(node: Node, scale = GameTheme.motion.pressScale): void {
        const sx = node.scale.x;
        const sy = node.scale.y;
        UIInteract.stopNodeTweens(node);
        tween(node)
            .to(GameTheme.motion.pressMs / 1000, { scale: new Vec3(sx * scale, sy * scale, 1) })
            .start();
    }

    static pressUp(node: Node, scale = GameTheme.motion.pressScale): void {
        const sx = node.scale.x / scale;
        const sy = node.scale.y / scale;
        UIInteract.stopNodeTweens(node);
        tween(node)
            .to(GameTheme.motion.pressMs / 1000, { scale: new Vec3(sx, sy, 1) }, { easing: 'backOut' })
            .start();
    }

    static liftCard(node: Node, selected: boolean, baseY: number): void {
        UIInteract.stopNodeTweens(node);
        const targetY = selected ? baseY + GameTheme.motion.cardLiftY : baseY;
        const targetScale = selected ? 1.02 : 1;
        tween(node)
            .to(
                GameTheme.motion.liftMs / 1000,
                {
                    position: new Vec3(node.position.x, targetY, 0),
                    scale: new Vec3(targetScale, targetScale, 1),
                },
                { easing: 'sineOut' },
            )
            .start();
    }

    static popIn(node: Node, delaySec = 0, fromScale = 0.88): void {
        node.setScale(fromScale, fromScale, 1);
        UIInteract.stopNodeTweens(node);
        tween(node)
            .delay(delaySec)
            .to(GameTheme.motion.fadeMs / 1000, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
            .start();
    }

    static staggerPopIn(nodes: Node[], startDelaySec = 0, fromScale = 0.9): void {
        const step = GameTheme.motion.staggerMs / 1000;
        nodes.forEach((node, i) => {
            UIInteract.popIn(node, startDelaySec + i * step, fromScale);
        });
    }

    /** 柔和座位回合脉冲（默认 1.02） */
    static startPulse(node: Node, scaleFactor = 1.02): void {
        UIInteract.stopNodeTweens(node);
        const base = node.scale.clone();
        const up = new Vec3(base.x * scaleFactor, base.y * scaleFactor, 1);
        tween(node)
            .tag(PULSE_TAG)
            .to(GameTheme.motion.pulseMs / 1000, { scale: up }, { easing: 'sineInOut' })
            .to(GameTheme.motion.pulseMs / 1000, { scale: base }, { easing: 'sineInOut' })
            .union()
            .repeatForever()
            .start();
    }

    static shake(node: Node): void {
        const x = node.position.x;
        UIInteract.stopNodeTweens(node);
        tween(node)
            .to(0.04, { position: new Vec3(x - 6, node.position.y, 0) })
            .to(0.04, { position: new Vec3(x + 6, node.position.y, 0) })
            .to(0.04, { position: new Vec3(x - 3, node.position.y, 0) })
            .to(0.04, { position: new Vec3(x, node.position.y, 0) })
            .start();
    }

    static showToast(root: Node, label: Label, text: string, durationSec = 2.2): void {
        label.string = text;
        const opacity = root.getComponent(UIOpacity) ?? root.addComponent(UIOpacity);
        opacity.opacity = 0;
        root.active = true;
        UIInteract.stopNodeTweens(root);
        tween(opacity)
            .to(0.18, { opacity: 255 })
            .delay(durationSec)
            .to(0.24, { opacity: 0 })
            .call(() => {
                root.active = false;
            })
            .start();
    }
}
