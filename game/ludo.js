// 飞行棋游戏逻辑模块

class LudoGame {
  constructor() {
    this.board = this.initializeBoard();
    this.players = [];
    this.currentPlayerIndex = 0;
    this.gameStatus = 'waiting'; // waiting, playing, finished
  }

  // 初始化棋盘
  initializeBoard() {
    // 52个路径格子
    const path = new Array(52).fill(null);
    
    // 4个终点区域，每个颜色8个格子
    const endZones = {
      red: new Array(6).fill(null),
      green: new Array(6).fill(null),
      blue: new Array(6).fill(null),
      yellow: new Array(6).fill(null)
    };
    
    // 4个起始区域，每个颜色4个格子
    const startZones = {
      red: new Array(4).fill(null),
      green: new Array(4).fill(null),
      blue: new Array(4).fill(null),
      yellow: new Array(4).fill(null)
    };
    
    return {
      path,
      endZones,
      startZones
    };
  }

  // 添加玩家
  addPlayer(id, name, color) {
    if (this.players.length >= 4) {
      throw new Error('游戏最多支持4名玩家');
    }
    
    const player = {
      id,
      name,
      color,
      pieces: this.initializePieces(color),
      isActive: true
    };
    
    this.players.push(player);
    return player;
  }

  // 初始化棋子
  initializePieces(color) {
    const pieces = [];
    for (let i = 0; i < 4; i++) {
      pieces.push({
        id: `${color}-${i}`,
        color: color,
        position: 'start', // start, path, end, finished
        pathIndex: -1,
        startIndex: i
      });
    }
    return pieces;
  }

  // 获取起始位置索引
  getStartPositionIndex(color) {
    const startPositions = {
      red: 0,
      green: 13,
      blue: 26,
      yellow: 39
    };
    return startPositions[color] || 0;
  }

  // 获取终点区域起始索引
  getEndZoneStartIndex(color) {
    const endZoneStarts = {
      red: 0,
      green: 6,
      blue: 12,
      yellow: 18
    };
    return endZoneStarts[color] || 0;
  }

  // 掷骰子
  rollDice() {
    return Math.floor(Math.random() * 6) + 1;
  }

  // 移动棋子
  movePiece(playerId, pieceId, diceValue) {
    const player = this.players.find(p => p.id === playerId);
    if (!player) {
      throw new Error('玩家不存在');
    }
    
    const piece = player.pieces.find(p => p.id === pieceId);
    if (!piece) {
      throw new Error('棋子不存在');
    }
    
    // 如果棋子在起始区域
    if (piece.position === 'start') {
      // 只有掷到6才能出营
      if (diceValue === 6) {
        piece.position = 'path';
        piece.pathIndex = this.getStartPositionIndex(player.color);
        return { success: true, action: 'moved_to_path' };
      } else {
        return { success: false, action: 'need_six_to_start' };
      }
    }
    
    // 如果棋子在路径上
    if (piece.position === 'path') {
      // 计算新位置
      let newPathIndex = piece.pathIndex + diceValue;
      
      // 检查是否可以进入终点区域
      if (this.canEnterEndZone(piece, newPathIndex, diceValue)) {
        piece.position = 'end';
        piece.pathIndex = this.calculateEndZoneIndex(piece, newPathIndex);
        return { success: true, action: 'moved_to_end_zone' };
      }
      
      // 检查是否超出路径
      if (newPathIndex >= 52) {
        // 回到起点继续
        newPathIndex = newPathIndex - 52;
      }
      
      // 检查是否有其他玩家的棋子在同一位置
      const collision = this.checkCollision(player, newPathIndex);
      if (collision) {
        // 将碰撞的棋子送回起始区域
        collision.piece.position = 'start';
        collision.piece.pathIndex = -1;
        return { success: true, action: 'moved_with_collision', sentBack: collision.playerId };
      }
      
      // 更新棋子位置
      piece.pathIndex = newPathIndex;
      return { success: true, action: 'moved_on_path' };
    }
    
    // 如果棋子在终点区域
    if (piece.position === 'end') {
      const newEndIndex = piece.pathIndex + diceValue;
      
      // 检查是否完成游戏
      if (newEndIndex >= 6) {
        piece.position = 'finished';
        return { success: true, action: 'piece_finished' };
      }
      
      // 更新终点区域位置
      piece.pathIndex = newEndIndex;
      return { success: true, action: 'moved_in_end_zone' };
    }
    
    return { success: false, action: 'invalid_move' };
  }

  // 检查是否可以进入终点区域
  canEnterEndZone(piece, newPathIndex, diceValue) {
    const endZoneEntryPoints = {
      red: 51,
      green: 12,
      blue: 25,
      yellow: 38
    };
    
    const entryPoint = endZoneEntryPoints[piece.color];
    return piece.pathIndex <= entryPoint && newPathIndex > entryPoint;
  }

  // 计算终点区域索引
  calculateEndZoneIndex(piece, newPathIndex) {
    const endZoneEntryPoints = {
      red: 51,
      green: 12,
      blue: 25,
      yellow: 38
    };
    
    const entryPoint = endZoneEntryPoints[piece.color];
    return newPathIndex - entryPoint - 1;
  }

  // 检查碰撞
  checkCollision(currentPlayer, pathIndex) {
    for (const player of this.players) {
      if (player.id === currentPlayer.id) continue;
      
      for (const piece of player.pieces) {
        if (piece.position === 'path' && piece.pathIndex === pathIndex) {
          return { playerId: player.id, piece: piece };
        }
      }
    }
    return null;
  }

  // 检查是否有棋子可以移动
  canMovePiece(playerId, diceValue) {
    const player = this.players.find(p => p.id === playerId);
    if (!player) return false;
    
    // 检查起始区域的棋子（只有掷到6才能移动）
    if (diceValue === 6) {
      const startPiece = player.pieces.find(p => p.position === 'start');
      if (startPiece) return true;
    }
    
    // 检查路径和终点区域的棋子
    const movablePiece = player.pieces.find(p => 
      p.position === 'path' || 
      p.position === 'end'
    );
    
    return !!movablePiece;
  }

  // 切换到下一个玩家
  nextPlayer() {
    if (this.players.length === 0) return;
    
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
  }

  // 检查游戏是否结束
  isGameFinished() {
    for (const player of this.players) {
      const allFinished = player.pieces.every(piece => piece.position === 'finished');
      if (allFinished) {
        this.gameStatus = 'finished';
        return { finished: true, winner: player };
      }
    }
    return { finished: false };
  }

  // 获取当前玩家
  getCurrentPlayer() {
    if (this.players.length === 0) return null;
    return this.players[this.currentPlayerIndex];
  }

  // 开始游戏
  startGame() {
    if (this.players.length < 2) {
      throw new Error('至少需要2名玩家才能开始游戏');
    }
    
    this.gameStatus = 'playing';
    return { status: 'started', currentPlayer: this.getCurrentPlayer() };
  }
}

// 导出游戏类
export default LudoGame;