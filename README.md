# 渠县朋友（pengyou-qx）

Cocos Creator **3.8.8** 客户端 · 渠县本土扑克「朋友」玩法。

## 快速开始

1. 用 Cocos Creator 3.8.8 打开本仓库根目录
2. 预览 `Lobby` 场景 → 进入「人机场」即可本地练牌
3. （可选）联网场次：

```bash
cd server
npm install
npm start
# 默认 ws://127.0.0.1:9090
```

大厅「同乡场 / 朋友场」会连接该服务；连不上时自动回退本地人机场。

## 规则自测

```bash
cd server && npm install && npm run test:rules
```

## 文档

- 玩法规则：[GAME_RULES.md](GAME_RULES.md)
- 规则常量：`assets/scripts/game/QuXianPengYouRules.ts`
