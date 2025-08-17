
import "./utl.js"
const socket = io();

// DOM元素
const lobbyScreen = document.getElementById('lobby-screen');
const gameScreen = document.getElementById('game-screen');
const playerNameInput = document.getElementById('player-name');
const createGameBtn = document.getElementById('create-game-btn');
const joinGameBtn = document.getElementById('join-game-btn');
const joinGameForm = document.getElementById('join-game-form');
const gameIdInput = document.getElementById('game-id');
const joinBtn = document.getElementById('join-btn');
const currentGameId = document.getElementById('current-game-id');
const currentPlayer = document.getElementById('current-player');
const dice = document.getElementById('dice');
const rollDiceBtn = document.getElementById('roll-dice-btn');
const board = document.getElementById('board');
const playersList = document.getElementById('players-list');
const message = document.getElementById('message');
const messageText = document.getElementById('message-text');

// 游戏状态
let gameState = null;
let playerId = null;

// 事件监听器
createGameBtn.addEventListener('click', createGame);
joinGameBtn.addEventListener('click', toggleJoinForm);
joinBtn.addEventListener('click', joinGame);
rollDiceBtn.addEventListener('click', rollDice);

// 创建游戏
function createGame() {
    const playerName = playerNameInput.value.trim();
    if (!playerName) {
        showMessage('请输入玩家姓名', 'error');
        return;
    }
    
    socket.emit('joinGame', { playerName });
}

// 切换加入游戏表单
function toggleJoinForm() {
    joinGameForm.classList.toggle('hidden');
}

// 加入游戏
function joinGame() {
    const playerName = playerNameInput.value.trim();
    const gameId = gameIdInput.value.trim().toUpperCase();
    
    if (!playerName) {
        showMessage('请输入玩家姓名', 'error');
        return;
    }
    
    if (!gameId) {
        showMessage('请输入游戏ID', 'error');
        return;
    }
    
    socket.emit('joinGame', { playerName, gameId });
}

// 掷骰子
function rollDice() {
    if (!gameState || gameState.currentPlayer !== playerId) {
        console.log(`state: ${gameState}`)
        console.log(`${gameState.currentPlayer} ne ${playerId}`)
        return;
    }
    console.log("roleDice event!")
    rollDiceBtn.disabled = true;
    socket.emit('rollDice', { gameId: gameState.id });
}

// 显示消息
function showMessage(text, type = '') {
    messageText.textContent = text;
    message.className = 'message ' + type;
    message.classList.remove('hidden');
    
    setTimeout(() => {
        message.classList.add('hidden');
    }, 3000);
}

// 显示大厅界面
function showLobby() {
    lobbyScreen.classList.remove('hidden');
    gameScreen.classList.add('hidden');
}

// 显示游戏界面
function showGame() {
    lobbyScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
}

// 更新游戏显示
function updateGameDisplay() {
    if (!gameState) return;
    
    // 更新游戏信息
    currentGameId.textContent = gameState.id;
    
    // 更新当前玩家
    const currentPlayerObj = gameState.players.find(p => p.id === gameState.currentPlayer);
    currentPlayer.textContent = currentPlayerObj ? currentPlayerObj.name : '未知';
  
    // 更新棋盘
    updateBoard();

    // 更新玩家列表
    updatePlayersList();
}

// 更新玩家列表
function updatePlayersList() {
    playersList.innerHTML = '';
    
    gameState.players.forEach(player => {
        const playerCard = document.createElement('div');
        playerCard.className = `player-card ${player.id === gameState.currentPlayer ? 'current' : ''}`;
        
        const playerHeader = document.createElement('h4');
        playerHeader.textContent = player.name;
        playerHeader.style.color = getPlayerColor(player.color);
        
        const piecesContainer = document.createElement('div');
        piecesContainer.className = 'player-pieces';
        
        player.pieces.forEach(piece => {
            const pieceElement = document.createElement('div');
            pieceElement.className = `piece piece-${player.color} ${piece.position}`;
            pieceElement.title = `棋子 ${piece.id} - 位置: ${piece.position}`;
            pieceElement.data = piece
            pieceElement.addEventListener('click', pieceMove);
            if(piece.position >=0){
                board.children[0].children[piece.position].appendChild(pieceElement)
            }else{
                piecesContainer.appendChild(pieceElement);
            }
        });
        
        playerCard.appendChild(playerHeader);
        playerCard.appendChild(piecesContainer);
        playersList.appendChild(playerCard);
    });
}
function get_ele_value(dom){
    return dom.textContent
}
function pieceMove(e){
    var piece_id = e.target.data.id
    var gameId = get_ele_value(currentGameId)

    var steps = dice_value;
    `${gameId},${piece_id}, ${steps}`.pnt();
    socket.emit("movePiece",{ gameId: gameId, pieceId: piece_id, steps: steps })   
}

// 更新棋盘显示
function updateBoard() {
    board.innerHTML = '';
    
    // 创建简化的棋盘表示
    const boardElement = document.createElement('div');
    boardElement.style.width = '100%';
    boardElement.style.height = '100%';
    boardElement.style.display = 'grid';
    boardElement.style.gridTemplateColumns = 'repeat(15, 1fr)';
    boardElement.style.gridTemplateRows = 'repeat(15, 1fr)';
    boardElement.style.gap = '1px';
    boardElement.style.backgroundColor = '#333';
    
    // 创建棋盘格子
    for (let row = 0; row < 15; row++) {
        for (let col = 0; col < 15; col++) {
            const cell = document.createElement('div');
            cell.style.backgroundColor = getCellColor(row, col);
            
            // 添加起始位置标记
            const startPos = getStartPosition(row, col);
            if (startPos) {
                cell.style.border = `3px solid ${startPos}`;
                cell.title = `起始位置: ${startPos}`;
            }
            
            // 添加终点区域标记
            const endZone = getEndZone(row, col);
            if (endZone) {
                cell.style.backgroundColor = endZone;
                cell.style.borderRadius = '50%';
                cell.title = `终点区域: ${endZone}`;
            }
            
            boardElement.appendChild(cell);
        }
    }
    
    board.appendChild(boardElement);
}

// 获取格子颜色
function getCellColor(row, col) {
    var dim = 15
    // 中心区域
    if (row >= 6 && row <= 8 && col >= 6 && col <= 8) {
        return '#FFD700'; // 金色中心
    }
    
    // 红色区域
    if ((row >= 0 && row <= 2 && col >= 0 && col <= 2)
        ) {
        return '#FFCCCC'; // 浅红色
    }
    
    // 绿色区域
    if ((row >= 1-1 && row <= 3-1 && col >= 15-3 && col <= 15-1)
        ) {
        return '#CCFFCC'; // 浅绿色
    }
    
    // 蓝色区域
    if ((row >= 15-3 && row <= 15-1 && col >= 0 && col <= 2)
        ) {
        return '#CCCCFF'; // 浅蓝色
    }
    
    // 黄色区域
    if ((row >= dim-3 && row <= dim-1 && col >= dim-3 && col <= dim-1) 
        ) {
        return '#FFFFCC'; // 浅黄色
    }
    
    // 路径
    if ((row === 0 && col >= 4-1 && col <= dim-4) ||
        (row === 3 && col >= 0 && col <= 3) || 
        (row === 3 && col >= 11 && col <= 14) || 
        (row === 15-4 && col >= 1-1 && col <= 4-1) ||
        (row === dim-4 && col >= dim-4 && col <= dim-1) ||
        (row === dim-1 && col >= 4-1 && col <= dim-4) ||
        (col === 0 && row >= 4-1 && row <= dim-4) ||
        (col === 3 && row >= 0 && row <= 3) || 
        (col === dim-4 && row >= 1-1 && row <= 4-1) || 
        (col === dim-4 && row >= dim-3 && row <= dim-1) || 
        (col === dim-1 && row >= 4-1 && row <= dim-4) ||
        (col === 4-1 && row >= 15-4 && row <= 15-1)
        ) {
        return "yellow"; // 路径颜色
    }
    
    return '#F0F0F0'; // 默认颜色
}

// 获取起始位置颜色
function getStartPosition(row, col) {
    var dim = 15
    if (row === 3-1 && col === 0) return '#f44336'; // 红色
    if (row === 0 && col === dim-3) return '#4CAF50'; // 绿色
    if (row === dim - 1 && col === 3-1) return '#2196F3'; // 蓝色
    if (row === dim-3 && col === dim-1) return '#FFEB3B'; // 黄色
    return null;
}

// 获取终点区域颜色
function getEndZone(row, col) {
    if (row === 7 && col >= 1 && col <= 5) return '#f44336'; // 红色终点
    if (col === 7 && row >= 1 && row <= 5) return '#4CAF50'; // 绿色终点
    if (row === 7 && col >= 9 && col <= 13) return '#2196F3'; // 蓝色终点
    if (col === 7 && row >= 9 && row <= 13) return '#FFEB3B'; // 黄色终点
    return null;
}

// 获取玩家颜色
function getPlayerColor(color) {
    const colors = {
        red: '#f44336',
        green: '#4CAF50',
        blue: '#2196F3',
        yellow: '#FFEB3B'
    };
    return colors[color] || '#000';
}

// Socket.IO事件监听
socket.on('gameCreated', (data) => {
    gameState = {
        id: data.gameId,
        players: [data.player],
        currentPlayer: data.player.id,
        status: 'waiting'
    };
    playerId = data.player.id;
    
    showGame();
    updateGameDisplay();
    showMessage('游戏创建成功! 等待其他玩家加入...');
});

socket.on('playerJoined', (data) => {
    if(playerId == null){
        console.log(`id: ${data.player.id}`)
        playerId = data.player.id;
        gameState = data.game
    }
    if (!gameState) return;
    gameState.players = data.players;
    showMessage(`${data.player.name} 加入了游戏!`);
    //showGame();
    updateGameDisplay();
});

socket.on('gameStarted', (data) => {
    gameState = data.game;
    showGame();
    updateGameDisplay();
    showMessage('游戏开始!');
});

var dice_value = 0
socket.on('diceRolled', (data) => {
    dice.textContent = data.diceValue;
    dice_value = data.diceValue
    
    if (data.playerId === playerId) {
        showMessage(`你掷出了 ${data.diceValue} 点!`);
    } else {
        const player = gameState.players.find(p => p.id === data.playerId);
        showMessage(`${player.name} 掷出了 ${data.diceValue} 点!`);
    }
    
});

socket.on('gameUpdated', (data) => {
    gameState = data.game;
    updateGameDisplay();
    // 如果不是当前玩家，重新启用掷骰子按钮
    if (data.game.currentPlayer === playerId) {
        rollDiceBtn.disabled = false;
    }else{
        rollDiceBtn.disabled = true;
    }
});

socket.on('gameFinished', (data) => {
    showMessage(`游戏结束! ${data.winner.name} 获胜!`, 'success');
});

socket.on('error', (data) => {
    showMessage(data.message, 'error');
});

// 初始化
showLobby();