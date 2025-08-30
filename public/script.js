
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
    
    var all_pieces_dom = []
    gameState.players.forEach(player => {
        document.createElement('div').als(playerCard =>{
            playerCard.className = `player-card ${player.id === gameState.currentPlayer ? 'current' : ''}`;
            document.createElement('h4').als(playerHeader =>{
                playerHeader.textContent = player.name;
                playerHeader.style.color = getPlayerColor(player.color);
                playerCard.appendChild(playerHeader);
            })
            document.createElement('div').als(piecesContainer =>{
                piecesContainer.className = 'player-pieces';
                playerCard.appendChild(piecesContainer);
            })
            player.pieces.forEach(piece => {
                document.createElement('div').als(pieceElement =>{
                    pieceElement.className = `piece piece-${player.color} ${piece.position}`;
                    pieceElement.title = `棋子 ${piece.id} - 位置: ${piece.position}:${piece.pathIndex}`;
                    pieceElement.data = piece
                    all_pieces_dom.push(pieceElement)
                    pieceElement.addEventListener('click', pieceMove);
                    if(piece.position == "home" && piece.pathIndex == 0){
                        //获取 棋手home的index对应的棋盘坐标(border_grid_index)
                        var home_gridInd = get_home_gridInd_by_color(player.color, 0)
                        board.children[0].children[home_gridInd].appendChild(pieceElement)
                    }else if(piece.position == "path"){
                        //获取 棋手path的index对应的棋盘坐标
                        var path_gridInd = get_path_gridInd_by_color(player.color, piece.pathIndex)
                        board.children[0].children[path_gridInd].appendChild(pieceElement)
                    }else if(piece.position == "end" && piece.pathIndex == -1){
                        //飞行结束
                        var home_gridInd = get_home_gridInd_by_color(player.color, piece.ori_ind);
                        board.children[0].children[home_gridInd].appendChild(pieceElement);
                    }else if(piece.position == "end"){
                        if(piece.pathIndex < 0){
                            var end_gridInd = get_home_gridInd_by_color(player.color, -1*piece.pathIndex);
                            board.children[0].children[end_gridInd].appendChild(pieceElement);
                        }else{
                            var end_gridInd = get_end_gridInd_by_color(player.color, piece.pathIndex);
                            board.children[0].children[end_gridInd].appendChild(pieceElement);
                        }
                        
                    }else{
                        var home_gridInd = get_home_gridInd_by_color(player.color, piece.ori_ind);
                        board.children[0].children[home_gridInd].appendChild(pieceElement);
                    }
                })
            });
            playersList.appendChild(playerCard);
        })
    });


    document.addEventListener('myEvent', (e) => {
        pce_move(e.detail.cnt, e.detail.pce_dom, e.detail.from, e.detail.to);
    });

    function pce_move(cnt, pce_dom, src_dom, tgt_dom){
        src_dom.getBoundingClientRect().als(src_rct=>{
            tgt_dom.getBoundingClientRect().als(tgt_rct=>{
                document.getElementById("tmp_style").als(stl_dom =>{
                    document.createElement("style").als(stl=>{
                        stl.innerText=`
@keyframes mov${cnt}{
from {
translate: ${src_rct.x - tgt_rct.x}px ${src_rct.y - tgt_rct.y}px;
}
to {
translate: 0px 0px;
}
}`
                        stl_dom.innerText=""
                        stl_dom.appendChild(stl)
                    })
                })

                tgt_dom.appendChild(pce_dom);
                pce_dom.style['animation-name'] = `mov${cnt}`;
                pce_dom.style['animation-duration'] = "0.4s";
                pce_dom.style['animation-fill-mode'] = "forwards"
            })
        })
    }
    if(!gameState.lastPieceMoves){
        gameState.lastPieceMoves = []
    }

    var cnt = 0;
    gameState.lastPieceMoves.forEach(pieceMove => {
        
        //获取piece的dom
        all_pieces_dom.forEach(piece_dom=>{
            if(piece_dom.data.id == pieceMove.pieceId){
                console.log(`${pieceMove.from.posIndex} to ${pieceMove.to.posIndex}`)
                var cur_tim = new Date().getTime();
                piece_dom.data.position = pieceMove.to.position;
                piece_dom.data.posInd = pieceMove.to.posInd;
                //获取start位置div和end位置div
                var src = get_gridInd(pieceMove.from.position, piece_dom.data.color, pieceMove.from.posIndex).als(gridInd =>{
                    console.log(`src gridInd : ${gridInd}`);
                    return board.children[0].children[gridInd];
                });
                var dst = get_gridInd(pieceMove.to.position, piece_dom.data.color, pieceMove.to.posIndex).als(gridInd =>{
                    console.log(`tgt gridInd : ${gridInd}`);
                    return board.children[0].children[gridInd];
                });
                console.log(src);
                console.log(dst);
                // showMove(pic_dom, stt_dom, end_dom)
                const myCustomEvent = new CustomEvent('myEvent', {detail: {cnt: cnt, pce_dom: piece_dom, from: src, to: dst}});
                setTimeout(()=>{
                    document.dispatchEvent(myCustomEvent);
                },++cnt * 400);
            }
        })
    })
}

function get_gridInd_by_rowCol(row, col){
    var dim = 15
    return dim * (row-1) + (col-1)
}

function get_gridInd(position, color, pos_ind){
    if(position =="home"){
        return get_home_gridInd_by_color(color, pos_ind)
    }else if(position == "path"){
        return get_path_gridInd_by_color(color, pos_ind)
    }else if(position == "end"){
        if(pos_ind < 0){
            return get_home_gridInd_by_color(color, -1 * pos_ind)
        }else{
            return get_end_gridInd_by_color(color, pos_ind)
        }
    }else{
        showMessage('position info error!', 'error');
    }
}

function get_end_gridInd_by_color(color, ind){
    var dim = 15;
    if(ind < 0){
        return get_home_gridInd_by_color(color, ind);
    }
    const end_rgn = {
        red: [106, 107, 108, 109, 110, 111],
        green: [22, dim+22, dim*2+22, dim*3+22, dim*4+22, dim*5+22],
        blue: [113, 114, 115, 116, 117, 118].reverse(),
        yellow: [dim*6+22, dim*7+22, dim*8+22, dim*9+22, dim*10+22, dim*11+22].reverse()
    };
    return end_rgn[color][ind];
}
function get_path_gridInd_by_color(color, ind){
    var dim = 15;
    var path = [];
    
    path.push(get_gridInd_by_rowCol(4,1));
    path.push(get_gridInd_by_rowCol(4,2));
    path.push(get_gridInd_by_rowCol(4,3));
    path.push(get_gridInd_by_rowCol(4,4));
    path.push(get_gridInd_by_rowCol(3,4));
    path.push(get_gridInd_by_rowCol(2,4));
    for(var i=4; i<12; i++){
        path.push(get_gridInd_by_rowCol(1,i));
    }
    path.push(get_gridInd_by_rowCol(1,12));
    path.push(get_gridInd_by_rowCol(2,12));
    path.push(get_gridInd_by_rowCol(3,12));
    path.push(get_gridInd_by_rowCol(4,12));
    path.push(get_gridInd_by_rowCol(4,13));
    path.push(get_gridInd_by_rowCol(4,14));
    for(var i=4; i<12; i++){
        path.push(get_gridInd_by_rowCol(i,15));
    }
    path.push(get_gridInd_by_rowCol(12,15));
    path.push(get_gridInd_by_rowCol(12,14));
    path.push(get_gridInd_by_rowCol(12,13));
    path.push(get_gridInd_by_rowCol(12,12));
    path.push(get_gridInd_by_rowCol(13,12));
    path.push(get_gridInd_by_rowCol(14,12));
    for(var i=12; i>4; i--){
        path.push(get_gridInd_by_rowCol(15,i));
    
    }
    path.push(get_gridInd_by_rowCol(15,4));
    path.push(get_gridInd_by_rowCol(14,4));
    path.push(get_gridInd_by_rowCol(13,4));
    path.push(get_gridInd_by_rowCol(12,4));
    path.push(get_gridInd_by_rowCol(12,3));
    path.push(get_gridInd_by_rowCol(12,2));
    for(var i=12; i>4; i--){
        path.push(get_gridInd_by_rowCol(i,1));
    }

    // const startPositions = {
    //     red: 0,
    //     green: 14,
    //     blue: 28,
    //     yellow: 42
    // };
    // var start_ind = startPositions[color];
    // var tId = (start_ind + ind) % 56
    return path[ind];
}

function get_home_gridInd_by_color(color, posInd){
    var dim = 15
    const startInd = {
        red: [30, 0, 1, 15, 16],
        green: [dim-3, 13, 14, 28, 29],
        blue: [13*dim -1, 14*dim -1, 14*dim -2, 15*dim -1, 15*dim-2],
        yellow: [14*dim +3 -1, 14*dim, 14*dim+1, 13*dim, 13*dim+1]
    };
    return startInd[color][posInd]
}

function get_ele_value(dom){
    return dom.textContent
}

function pieceMove(e){
    var piece_id = e.target.data.id
    var gameId = get_ele_value(currentGameId)

    var steps = dice_value;
    socket.emit("movePiece",{ gameId: gameId, pieceId: piece_id, steps: steps });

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
    if ((row >= 0 && row <= 1 && col >= 0 && col <= 1)
        ) {
        return '#FFCCCC'; // 浅红色
    }
    
    // 绿色区域
    if ((row >= 1-1 && row <= 2-1 && col >= 15-2 && col <= 15-1)
        ) {
        return '#CCFFCC'; // 浅绿色
    }
    
    // 蓝色区域
    if ((row >= dim-2 && row <= dim-1 && col >= dim-2 && col <= dim-1) 
    ) {
        return '#CCCCFF'; // 浅蓝色
    }
    
    // 黄色区域

    if ((row >= 15-2 && row <= 15-1 && col >= 0 && col <= 1)
    ) {
        return '#FFEB3B'; // 浅黄色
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
            if(row == 3 && col == 1 ||
                row == 1 && col == 3 ||
                row == 0 && col == 6 ||
                row == 0 && col == 10 ||
                row == 3 && col == 11 ||
                row == 4 && col == 14 ||
                row == 5 && col == 0 ||
                row == 8 && col == 14 ||
                row == 11 && col == 12 ||
                row == 14 && col == 7 ||
                row == 14 && col == 3 ||
                row == 11 && col == 2 ||
                row == 9 && col == 0 ||
                row == 14 && col == 11 
            ){
                return "#FFCCCC" //浅红
            }else if(
                row == 0 && col == 5 ||
                row == 0 && col == 9 ||
                row == 1 && col == 11 || 
                row == 2 && col == 3 ||
                row == 3 && col == 13 ||
                row == 3 && col == 0 ||
                row == 6 && col == 14 ||
                row == 7 && col == 0 ||
                row == 10 && col == 14 ||
                row == 11 && col == 11 ||
                row == 11 && col == 0 ||
                row == 12 && col == 3 ||
                row == 14 && col == 6 ||
                row == 14 && col == 10
            ){
                return "#CCFFCC" // 浅绿色
            }else if(
                row == 0 && col == 3 ||
                row == 0 && col == 7 ||
                row == 0 && col == 11 ||
                row == 3 && col == 2 ||
                row == 3 && col == 12 ||
                row == 5 && col == 14 ||
                row == 6 && col == 0 ||
                row == 9 && col == 14 ||
                row == 10 && col == 0 ||
                row == 11 && col == 3 ||
                row == 11 && col == 13 ||
                row == 13 && col == 11 ||
                row == 14 && col == 4 ||
                row == 14 && col == 8 
                
            ){
                return '#CCCCFF'; // 浅蓝色
            }else if(
                row == 0 && col == 4 ||
                row == 0 && col == 8 ||
                row == 13 && col == 3 ||
                row == 4 && col == 0 ||
                row == 7 && col == 14 ||
                row == 8 && col == 0 ||
                row == 11 && col == 1 ||
                row == 11 && col == 14 ||
                row == 12 && col == 11 ||
                row == 14 && col == 5 ||
                row == 14 && col == 9 ||
                row == 2 && col == 11 ||
                row == 3 && col == 3 ||
                row == 3 && col == 14
            ){
                return '#FFEB3B'; // 浅黄色
            }else{
                return "black"; // 路径颜色
            }
        
    }
    
    return 'gray'; // 默认颜色
}

// 获取起始位置颜色
function getStartPosition(row, col) {
    var dim = 15
    if (row === 3-1 && col === 0) return '#f44336'; // 红色
    if (row === 0 && col === dim-3) return '#4CAF50'; // 绿色
    if (row === dim-3 && col === dim-1) return '#2196F3'; // 蓝色
    if (row === dim - 1 && col === 3-1) return '#FFEB3B'; // 黄色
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