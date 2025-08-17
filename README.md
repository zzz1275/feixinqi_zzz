# 多人飞行棋游戏

这是一个基于Web的多人飞行棋游戏，使用Node.js、Express和Socket.IO构建。

## 功能特点

- 支持2-4人同时游戏
- 实时多人游戏体验
- 经典飞行棋游戏规则
- 简洁美观的用户界面

## 安装和运行

1. 确保你已经安装了Node.js (推荐版本 14+)

2. 克隆或下载本项目到本地

3. 安装依赖包:
   ```bash
   npm install
   ```

4. 启动服务器:
   ```bash
   npm start
   ```
   或者在开发模式下运行:
   ```bash
   npm run dev
   ```

5. 打开浏览器访问 `http://localhost:3000`

## 游戏规则

1. 创建游戏或加入现有的游戏房间
2. 等待至少2名玩家加入后游戏自动开始
3. 点击"掷骰子"按钮进行游戏
4. 掷到6点可以移动棋子出营或再掷一次
5. 移动棋子时，如果停在对手棋子上，可以将其打回营地
6. 率先将所有棋子移动到终点的玩家获胜

## 技术架构

- 后端: Node.js + Express + Socket.IO
- 前端: HTML5 + CSS3 + 原生JavaScript
- 实时通信: WebSocket (通过Socket.IO)

## 项目结构

```
.
├── game/             # 游戏逻辑文件
│   └── ludo.js       # 飞行棋游戏核心逻辑
├── public/           # 前端静态文件
│   ├── index.html    # 游戏主页面
│   ├── styles.css    # 样式文件
│   └── script.js     # 前端JavaScript逻辑
├── server.js         # 服务器主文件
├── package.json      # 项目配置和依赖
└── README.md         # 项目说明文件
```

## 开发说明

要修改游戏逻辑，可以编辑以下文件：
- `game/ludo.js` - 核心游戏规则实现
- `server.js` - 服务器端逻辑和Socket.IO处理
- `public/script.js` - 前端游戏逻辑
- `public/styles.css` - 游戏界面样式
- `public/index.html` - 游戏主界面

## 扩展功能

未来可以考虑添加的功能：
- 游戏回放功能
- 更丰富的动画效果
- 聊天功能
- 游戏设置选项
- 更多的自定义规则

## 许可证

本项目仅供学习和参考使用。