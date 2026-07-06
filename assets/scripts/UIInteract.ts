import { Node, Tween, tween, Vec3 } from 'cc';
import { GameTheme } from './GameTheme';

const PULSE_TAG = 88001;

export class UIInteract {
    static stopNodeTweens(node: Node): void {
        Tween.stopAllByTarget(node);
    }

    static pressDown(node: Node): void {
        const sx = node.scale.x;
        const sy = node.scale.y;
        UIInteract.stopNodeTweens(node);
        tween(node)
            .to(GameTheme.motion.pressMs / 1000, { scale: new Vec3(sx * GameTheme.motion.pressScale, sy * GameTheme.motion.pressScale, 1) })
            .start();
    }

    static pressUp(node: Node): void {
        const sx = node.scale.x / GameTheme.motion.pressScale;
        const sy = node.scale.y / GameTheme.motion.pressScale;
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

    static startPulse(node: Node): void {
        UIInteract.stopNodeTweens(node);
        const base = node.scale.clone();
        const up = new Vec3(base.x * 1.04, base.y * 1.04, 1);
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
}
