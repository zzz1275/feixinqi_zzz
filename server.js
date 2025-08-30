import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import LudoGame from './game/ludo.js';
import './utl.js'

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// 静态文件服务
app.use(express.static(path.join(__dirname, 'public')));

// 存储游戏状态
const games = new Map();
const players = new Map();

// 为每个游戏生成唯一的ID
function generateGameId() {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
}

// 主页路由
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Socket.IO连接处理
io.on('connection', (socket) => {
  console.log('用户连接:', socket.id);
  
  // 玩家加入游戏
  socket.on('joinGame', (data) => {
    const { playerName, gameId } = data;
    
    // 如果没有提供游戏ID，则创建新游戏
    let game;
    if (!gameId) {
      const newGameId = generateGameId();
      game = {
        id: newGameId,
        players: [],
        status: 'waiting', // waiting, playing
        currentPlayer: null,
        board: initializeBoard()
      };
      games.set(newGameId, game);
      socket.join(newGameId);
      
      // 创建玩家
      const player = {
        id: socket.id,
        name: playerName,
        color: 'red',
        pieces: initializePieces('red')
      };
      
      game.players.push(player);
      players.set(socket.id, player);
      
      // 发送游戏创建确认
      io.to(newGameId).emit('gameCreated', {
        gameId: newGameId,
        player: player
      });
    } else {
      // 加入现有游戏
      game = games.get(gameId);
      if (game && game.players.length < 4) {
        socket.join(gameId);
        
        // 分配颜色
        const colors = ['red', 'green', 'blue', 'yellow'];
        const assignedColor = colors[game.players.length];
        
        // 创建玩家
        const player = {
          id: socket.id,
          name: playerName,
          color: assignedColor,
          pieces: initializePieces(assignedColor)
        };
        
        game.players.push(player);
        players.set(socket.id, player);
        
        // 通知所有玩家有新玩家加入
        io.to(gameId).emit('playerJoined', {
          player: player,
          players: game.players,
          game: game
        });
        
        // 如果有2-4个玩家，开始游戏
        if (game.players.length >= 2) {
          game.status = 'playing';
          game.currentPlayer = game.players[0].id;
          io.to(gameId).emit('gameStarted', {
            game: game
          });
        }
      } else {
        socket.emit('error', { message: '游戏已满或不存在' });
      }
    }
  });
  
  // 处理掷骰子
  socket.on('rollDice', (data) => {
    const { gameId } = data;
    const game = games.get(gameId);
    
    if (game && game.currentPlayer === socket.id) {
      const diceValue = Math.floor(Math.random() * 6) + 1;
      
      // // 如果骰子是6，玩家可以再掷一次或移动棋子
      // if (diceValue !== 6) {
      //   // 切换到下一个玩家
      //   const currentPlayerIndex = game.players.findIndex(p => p.id === game.currentPlayer);
      //   const nextPlayerIndex = (currentPlayerIndex + 1) % game.players.length;
      //   game.currentPlayer = game.players[nextPlayerIndex].id;
      // }
      // 通知所有玩家骰子结果
      io.to(gameId).emit('diceRolled', {
        playerId: socket.id,
        diceValue: diceValue,
        game:game
      });
      // 发送游戏状态更新
      io.to(gameId).emit('gameUpdated', {
        game: game
      });
    }
  });
  
  // 处理棋子移动
  socket.on('movePiece', (data) => {

    const { gameId, pieceId, steps } = data;


    const game = games.get(gameId);
    `${game.currentPlayer} == ${socket.id}`.pnt();
    if (game && game.currentPlayer === socket.id) {
      // 查找要移动的棋子
      let pieceToMove = null;
      let playerOwner = null;
      "search...".pnt();
      for (const player of game.players) {
        for (const piece of player.pieces) {
          `${piece.id} == ${pieceId}`.pnt()
          if (piece.id === pieceId) {
            pieceToMove = piece;
            playerOwner = player;
            break;
          }
        }
        if (pieceToMove) break;
      }
      `pieceToMove: ${pieceToMove.id}`.pnt();

      var bdr_positions = {};
      for (const player of game.players) {
        for (const piece of player.pieces) {
          if(!bdr_positions[`${piece.position}:${piece.pathIndex}`]){
            bdr_positions[`${piece.position}:${piece.pathIndex}`] = [];
          }
          bdr_positions[`${piece.position}:${piece.pathIndex}`].push({
            "player_id":player.id,
            "piece_id":piece.id
          });
        }
      }

      //console.log(bdr_positions);

      if (pieceToMove && playerOwner.id === socket.id) {
        // 一步一步更新棋子位置
        var rst = ((pst, pid, stp, clr)=>{
          var lastPieceMoves = []
          // 简化的移动逻辑
          if (pst === 'home' && pid !=0 && steps === 6) {
            // 起飞
            lastPieceMoves.push({
              playerId: playerOwner.id,
              pieceId: pieceToMove.id,
              from: {position: "home", posIndex: pid},
              to: {position: "home", posIndex: 0},
            })
            return ["home", 0, lastPieceMoves];
          }else if (pst === 'home' && pid !=0 && steps != 6) {
            // 不能移动
            return ["home", pieceToMove.ori_ind, lastPieceMoves];
          }
          var rst_stp = stp;
          var cur_pos = pst;
          var cur_ind = pid;
          var drt = 1;
          while(true){
            if(cur_pos === 'home' && cur_ind == 0){
              // 进入跑道
              var stt_pos = getStartPathPosition(clr);
              lastPieceMoves.push({
                playerId: playerOwner.id,
                pieceId: pieceToMove.id,
                from: {position: "home", posIndex: 0},
                to: {position: "path", posIndex: stt_pos}
              });
              [cur_pos, cur_ind] = ["path", stt_pos];
            }else if(cur_pos ==="path" && cur_ind === getEndPathPosition(clr)){
              //进入终点区
              lastPieceMoves.push({
                playerId: playerOwner.id,
                pieceId: pieceToMove.id,
                from: {position: "path", posIndex: cur_ind},
                to: {position: "end", posIndex: 0}
              });
              [cur_pos, cur_ind] = ["end", 0];
            }else if(cur_pos === 'path' && rst_stp > 1 && drt==1
              && bdr_positions[`${cur_pos}:${cur_ind+drt}`] 
              && bdr_positions[`${cur_pos}:${cur_ind+drt}`].length >=2
              && playerOwner.id != bdr_positions[`${cur_pos}:${cur_ind+drt}`][0].player_id
            ){
              // 反弹
              drt = -1
              lastPieceMoves.push({
                playerId: playerOwner.id,
                pieceId: pieceToMove.id,
                from: {position: "path", posIndex: cur_ind},
                to: {position: "path", posIndex: (cur_ind+1) % 56}
              });
              [cur_pos, cur_ind] = ['path', (cur_ind+1) % 56];
            }else if(cur_pos === 'path'){
              lastPieceMoves.push({
                playerId: playerOwner.id,
                pieceId: pieceToMove.id,
                from: {position: "path", posIndex: cur_ind},
                to: {position: "path", posIndex: (cur_ind+drt) % 56}
              });
              [cur_pos, cur_ind] = ['path', (cur_ind+drt) % 56];
            }else if(cur_pos === "end" && cur_ind === 4 && rst_stp === 1){
              //终点
              lastPieceMoves.push({
                playerId: playerOwner.id,
                pieceId: pieceToMove.id,
                from: {position: "end", posIndex: cur_ind},
                to: {position: "end", posIndex: -1 * pieceToMove.ori_ind}
              });
              [cur_pos, cur_ind] = ["end", -1 * pieceToMove.ori_ind];
            }else if(cur_pos === "end" && cur_ind === 4 && rst_stp > 1 && drt ==1){
              //反弹
              drt = -1;
              lastPieceMoves.push({
                playerId: playerOwner.id,
                pieceId: pieceToMove.id,
                from: {position: "end", posIndex: cur_ind},
                to: {position: "end", posIndex: 5}
              });
              [cur_pos, cur_ind] = ["end", 5];
            }else if(cur_pos === "end"){
              lastPieceMoves.push({
                playerId: playerOwner.id,
                pieceId: pieceToMove.id,
                from: {position: "end", posIndex: cur_ind},
                to: {position: "end", posIndex: cur_ind+drt}
              });
              [cur_pos, cur_ind] = ["end", cur_ind+drt];
            }
            
            rst_stp--;
            if(rst_stp == 0){
              break;
            }
          }
          return [cur_pos, cur_ind, lastPieceMoves];
        })(pieceToMove.position, pieceToMove.pathIndex, steps, playerOwner.color);
        
        var ori_pos = pieceToMove.position;
        var ori_ind = pieceToMove.pathIndex;

        pieceToMove.position = rst[0];
        pieceToMove.pathIndex = rst[1];

        // 检查是否吃掉其他玩家的棋子 TODO返回碰撞后move列表
        var colisionPieceMoves = checkPieceCollision(game, pieceToMove, playerOwner);
        
        // 检查是否完成游戏
        checkGameCompletion(game);
        
        // 如果骰子不是6，切换到下一个玩家
        // 这里应该根据实际游戏规则调整
        
        // 如果骰子是6，玩家可以再掷一次或移动棋子
        if (steps !== "6") {
          // 切换到下一个玩家
          const currentPlayerIndex = game.players.findIndex(p => p.id === game.currentPlayer);
          const nextPlayerIndex = (currentPlayerIndex + 1) % game.players.length;
          game.currentPlayer = game.players[nextPlayerIndex].id;
        }

        pieceToMove.position = ori_pos;
        pieceToMove.pathIndex = ori_ind;
        game.lastPieceMoves = rst[2]; //TODO 需要添加碰撞后的棋子移动
        game.lastPieceMoves.push(...colisionPieceMoves);
        // 发送游戏状态更新
        io.to(gameId).emit('gameUpdated', {
          game: game
        });

        //之后再更新棋盘 TODO 需要执行碰撞之后的棋子移动
        pieceToMove.position = rst[0];
        pieceToMove.pathIndex = rst[1];
        game.lastPieceMoves = [];
        
        colisionPieceMoves.forEach(pieceMove => {
          out: for (const player of game.players) {
            for (const piece of player.pieces) {
              if (piece.id === pieceMove.pieceId) {
                //可能要判断from是否相同
                //console.log(`mov:${piece.position} ${piece.pathIndex}`)
                piece.position = pieceMove.to.position;
                piece.pathIndex = pieceMove.to.posIndex;
                break out;
              }
            }
          }
        });
        //console.log(`upd pos: ${pieceToMove.position}:${pieceToMove.pathIndex}`)
      }
    }

 

  });
  
  // 玩家断开连接
  socket.on('disconnect', () => {
    console.log('用户断开连接:', socket.id);
    const player = players.get(socket.id);
    
    if (player) {
      // 从所有游戏中移除玩家
      for (const [gameId, game] of games.entries()) {
        const playerIndex = game.players.findIndex(p => p.id === socket.id);
        if (playerIndex !== -1) {
          game.players.splice(playerIndex, 1);
          
          // 如果游戏没有玩家了，删除游戏
          if (game.players.length === 0) {
            games.delete(gameId);
          } else {
            // 通知剩余玩家有玩家离开
            io.to(gameId).emit('playerLeft', {
              playerId: socket.id,
              players: game.players
            });
          }
          break;
        }
      }
      players.delete(socket.id);
    }
  });
});

// 初始化棋盘
function initializeBoard() {
  // 简化的棋盘表示
  return {
    homePositions: {
      red: [],
      green: [],
      blue: [],
      yellow: []
    },
    pathPositions: Array(52).fill(null), // 52个路径位置
    endPositions: {
      red: [],
      green: [],
      blue: [],
      yellow: []
    }
  };
}

// 初始化棋子
function initializePieces(color) {
  const pieces = [];
  for (let i = 0; i < 4; i++) {
    pieces.push({
      id: `${color}-${i}`,
      ori_ind: (i+1),
      color: color,
      position: 'home', // home, path, end
      pathIndex: (i+1)
    });
  }
  return pieces;
}

// 获取起始路径位置（根据颜色）
function getStartPathPosition(color) {
  const startPositions = {
    red: 0,
    green: 14,
    blue: 28,
    yellow: 42
  };
  return startPositions[color] || 0;
}

// 获取终点区域起始索引
function getEndPathPosition(color) {
  const endPostions = {
    red: 52,
    green: 10,
    blue: 24,
    yellow: 38
  };
  return endPostions[color] || 0;
}

// 检查棋子碰撞
function checkPieceCollision(game, movedPiece, pieceOwner) {
  var lastPieceMoves = [];
  // 检查移动后的棋子位置是否有其他玩家的棋子
  if (movedPiece.position === 'path') {
    for (const player of game.players) {
      if (player.id !== pieceOwner.id) {
        var cnt = 0;
        for (const piece of player.pieces) {
          if (piece.pathIndex === movedPiece.pathIndex && piece.position !== 'home' && piece.position !== 'end') {
            // 将被吃掉的棋子送回家
            lastPieceMoves.push({
              playerId: player.id,
              pieceId: piece.id,
              from: {position: "path", posIndex: movedPiece.pathIndex},
              to: {position: "home", posIndex: piece.ori_ind}
            });
            cnt ++;
          }
        }
        if(cnt >=2){
          lastPieceMoves.push({
            playerId: pieceOwner.id,
            pieceId: movedPiece.id,
            from: {position: "path", posIndex: movedPiece.pathIndex},
            to: {position: "home", posIndex: movedPiece.ori_ind}
          });
          break;
        }
      }
    }
  }
  return lastPieceMoves;
}

// 检查游戏是否完成
function checkGameCompletion(game) {
  // 检查是否有玩家的所有棋子都到达终点
  for (const player of game.players) {
    const allPiecesAtEnd = player.pieces.every(piece => {
      piece.position === 'end' && piece.pathIndex === -1 * piece.ori_ind //TODO 终点位置pathIndex小于0
    });
    if (allPiecesAtEnd) {
      game.status = 'finished';
      io.to(game.id).emit('gameFinished', {
        winner: player
      });
      break;
    }
  }
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`);
});