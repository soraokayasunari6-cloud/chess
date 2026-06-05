// 駒の内部データ（w:白, b:黒 / P:Pawn, R:Rook, N:Knight, B:Bishop, Q:Queen, K:King）
const initialBoard = [
    ['bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR'],
    ['bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP'],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP'],
    ['wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR']
];

// 内部データを表示用のUnicodeに変換する辞書
const pieceUnicode = {
    'wK': '♔', 'wQ': '♕', 'wR': '♖', 'wB': '♗', 'wN': '♘', 'wP': '♙',
    'bK': '♚', 'bQ': '♛', 'bR': '♜', 'bB': '♝', 'bN': '♞', 'bP': '♟'
};

let boardData = JSON.parse(JSON.stringify(initialBoard));
let selectedSquare = null;
let currentTurn = 'w'; // 'w' が白のターン、'b' が黒のターン

const boardElement = document.getElementById('chessboard');
const turnDisplay = document.getElementById('turn-display');

// 盤面の描画
function renderBoard() {
    boardElement.innerHTML = '';
    turnDisplay.textContent = currentTurn === 'w' ? '白のターン' : '黒のターン';

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const square = document.createElement('div');
            square.classList.add('square');
            square.classList.add((r + c) % 2 === 0 ? 'light' : 'dark');

            const pieceCode = boardData[r][c];
            if (pieceCode !== '') {
                square.textContent = pieceUnicode[pieceCode];
            }

            if (selectedSquare && selectedSquare.r === r && selectedSquare.c === c) {
                square.classList.add('selected');
            }

            square.addEventListener('click', () => handleSquareClick(r, c));
            boardElement.appendChild(square);
        }
    }
}

// マスがクリックされた時の処理
function handleSquareClick(r, c) {
    const clickedPiece = boardData[r][c];

    if (selectedSquare) {
        // すでに駒を選択している場合、移動または選択解除
        if (selectedSquare.r === r && selectedSquare.c === c) {
            selectedSquare = null; // 自分自身をクリックで解除
        } else if (clickedPiece !== '' && clickedPiece[0] === currentTurn) {
            // 自分の別の駒をクリックした場合は選択を切り替え
            selectedSquare = { r, c };
        } else {
            // 移動を試みる
            if (isValidMove(selectedSquare.r, selectedSquare.c, r, c)) {
                // 駒を移動
                boardData[r][c] = boardData[selectedSquare.r][selectedSquare.c];
                boardData[selectedSquare.r][selectedSquare.c] = '';
                selectedSquare = null;
                
                // ターンを切り替え
                currentTurn = currentTurn === 'w' ? 'b' : 'w';
            }
        }
    } else {
        // 駒を選択していない場合、自分のターンの駒なら選択
        if (clickedPiece !== '' && clickedPiece[0] === currentTurn) {
            selectedSquare = { r, c };
        }
    }
    renderBoard();
}

// 移動がルールに合っているか判定する関数
function isValidMove(startR, startC, targetR, targetC) {
    const piece = boardData[startR][startC];
    const targetPiece = boardData[targetR][targetC];
    const color = piece[0];
    const type = piece[1];

    // 移動先に自分の駒がある場合は移動不可
    if (targetPiece !== '' && targetPiece[0] === color) {
        return false;
    }

    const dr = targetR - startR; // 行の移動量
    const dc = targetC - startC; // 列の移動量

    switch (type) {
        case 'P': // ポーン
            const direction = color === 'w' ? -1 : 1; // 白は上(-1)、黒は下(+1)
            const startRow = color === 'w' ? 6 : 1;

            // 1マス前進
            if (dc === 0 && dr === direction && targetPiece === '') return true;
            // 初期位置からの2マス前進（間と目的地が空であること）
            if (dc === 0 && startR === startRow && dr === direction * 2 && targetPiece === '' && boardData[startR + direction][startC] === '') return true;
            // ナナメに敵駒を取る
            if (Math.abs(dc) === 1 && dr === direction && targetPiece !== '') return true;
            return false;

        case 'R': // ルーク (縦横)
            return (dr === 0 || dc === 0) && isPathClear(startR, startC, targetR, targetC);

        case 'B': // ビショップ (斜め)
            return Math.abs(dr) === Math.abs(dc) && isPathClear(startR, startC, targetR, targetC);

        case 'Q': // クイーン (縦横斜め)
            return (dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc)) && isPathClear(startR, startC, targetR, targetC);

        case 'N': // ナイト (L字: 途中の障害物を無視できる)
            return (Math.abs(dr) === 2 && Math.abs(dc) === 1) || (Math.abs(dr) === 1 && Math.abs(dc) === 2);

        case 'K': // キング (周囲1マス)
            return Math.abs(dr) <= 1 && Math.abs(dc) <= 1;
    }
    return false;
}

// 始点から終点までの間に障害物（他の駒）がないかチェックする関数
function isPathClear(startR, startC, targetR, targetC) {
    // 進む方向を決定（-1, 0, 1）
    const stepR = Math.sign(targetR - startR);
    const stepC = Math.sign(targetC - startC);

    let r = startR + stepR;
    let c = startC + stepC;

    // 目的地の手前までループ
    while (r !== targetR || c !== targetC) {
        if (boardData[r][c] !== '') {
            return false; // 途中に駒があれば移動不可
        }
        r += stepR;
        c += stepC;
    }
    return true; // 障害物なし
}

// 初回描画
renderBoard();