import React, { useState, useCallback, useRef, memo } from 'react';
import { View, TouchableOpacity, Text, StyleSheet, Dimensions, Modal } from 'react-native';
import { Chess, Square, PieceSymbol } from 'chess.js';
import { useBoardTheme, AppThemeColors } from '../context/ThemeContext';
import { getBestMoveAsync, PIECE_VALUES, PST } from '../utils/chessAI';

const { width, height } = Dimensions.get('window');
const BOARD_SIZE = Math.min(width - 24, height * 0.55);
const SQUARE_SIZE = BOARD_SIZE / 8;

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

const PIECE_UNICODE: Record<string, string> = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
};

const PIECE_LETTERS: Record<string, string> = {
  wk: 'K', wq: 'Q', wr: 'R', wb: 'B', wn: 'N', wp: 'P',
  bk: 'k', bq: 'q', br: 'r', bb: 'b', bn: 'n', bp: 'p',
};



interface Props {
  depth: number;
  hintsOn: boolean;
  level: number;
  onGameOver: (result: 'win' | 'loss' | 'draw', moves: number, pgn: string) => void;
  onMoveUpdate?: (san: string, turn: 'white' | 'black') => void;
}

interface BoardSquareProps {
  sq: Square;
  piece: { type: PieceSymbol; color: 'w' | 'b' } | null;
  isLight: boolean;
  overlayColor: string | null;
  isValidMove: boolean;
  isCaptureMove: boolean;
  isThreatened: boolean;
  isEnPassant: boolean;
  isCastling: boolean;
  showRank: boolean;
  showFile: boolean;
  rank: string;
  file: string;
  onPress: (sq: Square) => void;
  pieceSet: string;
  lightColor: string;
  darkColor: string;
  styles: any;
}

const BoardSquare = memo(({
  sq, piece, isLight, overlayColor, isValidMove, isCaptureMove,
  isThreatened, isEnPassant, isCastling, showRank, showFile, rank, file, onPress, pieceSet,
  lightColor, darkColor, styles,
}: BoardSquareProps) => {
  const pieceMap = pieceSet === 'letters' ? PIECE_LETTERS : PIECE_UNICODE;
  return (
    <TouchableOpacity
      style={[styles.square, { backgroundColor: overlayColor ?? (isLight ? lightColor : darkColor) }]}
      onPress={() => onPress(sq)}
      activeOpacity={0.85}
    >
      {piece && (
        <Text style={[
          styles.piece,
          piece.color === 'w' ? styles.whitePiece : styles.blackPiece,
          isThreatened && piece.color === 'w' ? styles.threatenedPiece : null,
        ]}>
          {pieceMap[piece.color + piece.type]}
        </Text>
      )}
      {isValidMove && !piece && <View style={styles.moveDot} />}
      {isCaptureMove && <View style={styles.captureRing} />}
      {isEnPassant && <View style={styles.enPassantDot} />}
      {isCastling && <View style={styles.castlingRing} />}
      {showRank && <Text style={styles.rankLabel}>{rank}</Text>}
      {showFile && <Text style={styles.fileLabel}>{file}</Text>}
    </TouchableOpacity>
  );
});

export default function ChessBoard({ depth, hintsOn, level, onGameOver, onMoveUpdate }: Props) {
  const chessRef = useRef(new Chess());
  const chess = chessRef.current;
  const { boardTheme, pieceSet, appColors } = useBoardTheme();

  const [fen, setFen] = useState(chess.fen());
  const [selected, setSelected] = useState<Square | null>(null);
  const [validMoves, setValidMoves] = useState<Set<Square>>(new Set());
  const [captureMoves, setCaptureMoves] = useState<Set<Square>>(new Set());
  const [enPassantSquares, setEnPassantSquares] = useState<Set<Square>>(new Set());
  const [castlingSquares, setCastlingSquares] = useState<Set<Square>>(new Set());
  const [threatenedSquares, setThreatenedSquares] = useState<Set<Square>>(new Set());
  const [hintFrom, setHintFrom] = useState<Square | null>(null);
  const [hintTo, setHintTo] = useState<Square | null>(null);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);

  // Promotion state
  const [promotionPending, setPromotionPending] = useState<{ from: Square; to: Square } | null>(null);



  function getThreatenedWhiteSquares(c: Chess): Set<Square> {
    const fenParts = c.fen().split(' ');
    fenParts[1] = 'b';
    let tempChess: Chess;
    try { tempChess = new Chess(fenParts.join(' ')); } catch { return new Set(); }
    const blackMoves = tempChess.moves({ verbose: true });
    const attacked = new Set(blackMoves.map(m => m.to as Square));
    const threatened = new Set<Square>();
    const board = c.board();
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const p = board[r][f];
        if (!p || p.color !== 'w') continue;
        const sq = (FILES[f] + RANKS[r]) as Square;
        if (attacked.has(sq)) threatened.add(sq);
      }
    }
    return threatened;
  }

  const makeAiMove = useCallback(async (c: Chess) => {
    setIsAiThinking(true);
    const moves = c.moves({ verbose: true });
    if (!moves.length) { setIsAiThinking(false); return; }
    let move;
    if (level === 1 && Math.random() < 0.35) {
      move = moves[Math.floor(Math.random() * moves.length)];
    } else {
      // Async: yields between root moves so UI thread stays responsive
      move = await getBestMoveAsync(c.fen(), depth, 'b') ?? moves[0];
    }
    const result = c.move(move);
    setLastMove({ from: result.from as Square, to: result.to as Square });
    setFen(c.fen());
    setThreatenedSquares(getThreatenedWhiteSquares(c));
    setIsAiThinking(false);
    checkGameOver(c);
  }, [depth, level]);

  function checkGameOver(c: Chess) {
    if (c.isCheckmate()) onGameOver(c.turn() === 'w' ? 'loss' : 'win', c.history().length, c.pgn());
    else if (c.isDraw()) onGameOver('draw', c.history().length, c.pgn());
  }

  const selectSquare = (sq: Square) => {
    const moves = chess.moves({ square: sq, verbose: true });
    setSelected(sq);
    setValidMoves(new Set(moves.filter(m => !chess.get(m.to as Square) && m.flags !== 'e').map(m => m.to as Square)));
    setCaptureMoves(new Set(moves.filter(m => !!chess.get(m.to as Square)).map(m => m.to as Square)));
    setEnPassantSquares(new Set(moves.filter(m => m.flags.includes('e')).map(m => m.to as Square)));
    setCastlingSquares(new Set(moves.filter(m => m.flags.includes('k') || m.flags.includes('q')).map(m => m.to as Square)));
    setHintFrom(null); setHintTo(null);
  };

  const clearSelection = () => {
    setSelected(null);
    setValidMoves(new Set()); setCaptureMoves(new Set());
    setEnPassantSquares(new Set()); setCastlingSquares(new Set());
  };

  const executeMove = (from: Square, to: Square, promotion?: PieceSymbol) => {
    let move = null;
    try { move = chess.move({ from, to, promotion: promotion || 'q' }); } catch {}
    if (!move) return false;
    setLastMove({ from, to });
    setFen(chess.fen());
    clearSelection();
    onMoveUpdate?.(move.san, chess.turn() === 'w' ? 'white' : 'black');
    if (chess.isGameOver()) { checkGameOver(chess); return true; }
    makeAiMove(chess);
    return true;
  };

  const onSquarePress = useCallback((sq: Square) => {
    if (chess.turn() !== 'w' || chess.isGameOver() || isAiThinking) return;
    const piece = chess.get(sq);

    if (!selected) {
      if (!piece || piece.color !== 'w') return;
      selectSquare(sq);
    } else {
      if (sq === selected) { clearSelection(); return; }

      // Check if it's a pawn promotion move
      const moves = chess.moves({ square: selected, verbose: true });
      const isPromotion = moves.some(m => m.to === sq && m.flags.includes('p'));
      if (isPromotion) {
        setPromotionPending({ from: selected, to: sq });
        clearSelection();
        return;
      }

      const moved = executeMove(selected, sq);
      if (!moved) {
        if (piece && piece.color === 'w') selectSquare(sq);
        else clearSelection();
      }
    }
  }, [selected, isAiThinking, fen]);

  const handlePromotion = (piece: PieceSymbol) => {
    if (!promotionPending) return;
    setPromotionPending(null);
    executeMove(promotionPending.from, promotionPending.to, piece);
  };

  const showHint = useCallback(async () => {
    if (!hintsOn || chess.turn() !== 'w') return;
    const best = await getBestMoveAsync(chess.fen(), depth, 'w');
    if (!best) return;
    setHintFrom(best.from as Square);
    setHintTo(best.to as Square);
    clearSelection();
  }, [hintsOn, depth, fen]);

  const undoMove = () => {
    if (chess.history().length < 2) return;
    chess.undo(); chess.undo();
    setFen(chess.fen());
    clearSelection();
    setThreatenedSquares(getThreatenedWhiteSquares(chess));
    setLastMove(null); setHintFrom(null); setHintTo(null);
  };

  const resetGame = () => {
    chess.reset(); setFen(chess.fen());
    clearSelection();
    setThreatenedSquares(new Set());
    setLastMove(null); setHintFrom(null); setHintTo(null);
  };

  const board = chess.board();

  const getOverlayColor = (sq: Square): string | null => {
    if (selected === sq) return '#eab308';
    if (hintFrom === sq) return '#22c55e';
    if (hintTo === sq) return '#3b82f6';
    if (lastMove && (lastMove.from === sq || lastMove.to === sq)) return 'rgba(234,179,8,0.4)';
    return null;
  };

  const status = chess.isCheckmate()
    ? (chess.turn() === 'w' ? '😔 Checkmate — You Lost' : '🏆 You Win!')
    : chess.isDraw() ? '🤝 Draw!'
    : chess.inCheck() ? (chess.turn() === 'w' ? '⚠️ You are in Check!' : '⚠️ Check!')
    : isAiThinking ? '🤔 AI Thinking...'
    : chess.turn() === 'w' ? '♟ Your Turn' : "🤖 AI's Turn";

  const styles = getStyles(appColors);

  return (
    <View style={styles.container}>
      <View style={[styles.statusBar, chess.inCheck() ? styles.statusCheck : isAiThinking ? styles.statusAi : null]}>
        <Text style={styles.statusText}>{status}</Text>
      </View>

      <View style={styles.board}>
        {RANKS.map((rank, ri) => (
          <View key={rank} style={styles.row}>
            {FILES.map((file, fi) => {
              const sq = (file + rank) as Square;
              const piece = board[ri][fi];
              const isLight = (ri + fi) % 2 === 0;
              return (
                <BoardSquare
                  key={sq} sq={sq} piece={piece} isLight={isLight}
                  overlayColor={getOverlayColor(sq)}
                  isValidMove={validMoves.has(sq)}
                  isCaptureMove={captureMoves.has(sq)}
                  isEnPassant={enPassantSquares.has(sq)}
                  isCastling={castlingSquares.has(sq)}
                  isThreatened={threatenedSquares.has(sq)}
                  showRank={fi === 0} showFile={ri === 7}
                  rank={rank} file={file}
                  onPress={onSquarePress}
                  pieceSet={pieceSet}
                  lightColor={boardTheme.light}
                  darkColor={boardTheme.dark}
                  styles={styles}
                />
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.controls}>
        <TouchableOpacity style={styles.btn} onPress={undoMove}>
          <Text style={styles.btnText}>↩ Undo</Text>
        </TouchableOpacity>
        {hintsOn && (
          <TouchableOpacity style={[styles.btn, styles.btnHint]} onPress={showHint}>
            <Text style={styles.btnText}>💡 Hint</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.btn, styles.btnRestart]} onPress={resetGame}>
          <Text style={styles.btnText}>↺ Restart</Text>
        </TouchableOpacity>
      </View>

      {/* Promotion Picker Modal */}
      <Modal visible={!!promotionPending} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.promotionBox}>
            <Text style={styles.promotionTitle}>Choose Promotion Piece</Text>
            <View style={styles.promotionRow}>
              {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map(p => (
                <TouchableOpacity key={p} style={styles.promotionBtn} onPress={() => handlePromotion(p)}>
                  <Text style={styles.promotionPiece}>{PIECE_UNICODE['w' + p]}</Text>
                  <Text style={styles.promotionLabel}>
                    {({ q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' } as Record<string, string>)[p]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const getStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  statusBar: {
    width: BOARD_SIZE, paddingVertical: 8, borderRadius: 8, marginBottom: 6,
    backgroundColor: colors.card, alignItems: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  statusCheck: { backgroundColor: '#ffd70022', borderColor: '#ffd70044' },
  statusAi: { backgroundColor: colors.accent + '11', borderColor: colors.accent + '33' },
  statusText: { fontSize: 13, fontWeight: '700', color: colors.text },
  board: {
    width: BOARD_SIZE, height: BOARD_SIZE,
    borderWidth: 2, borderColor: colors.border, borderRadius: 4, overflow: 'hidden',
  },
  row: { flexDirection: 'row' },
  square: { width: SQUARE_SIZE, height: SQUARE_SIZE, justifyContent: 'center', alignItems: 'center' },
  piece: { fontSize: SQUARE_SIZE * 0.74, textAlign: 'center', includeFontPadding: false },
  whitePiece: { color: '#ffe066', textShadowColor: '#b8860b', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 4 },
  blackPiece: { color: '#1a1a2e', textShadowColor: '#555', textShadowOffset: { width: 0.5, height: 0.5 }, textShadowRadius: 2 },
  threatenedPiece: { textShadowColor: '#ef4444', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 },
  moveDot: {
    width: SQUARE_SIZE * 0.32, height: SQUARE_SIZE * 0.32,
    borderRadius: SQUARE_SIZE * 0.16, backgroundColor: 'rgba(34,197,94,0.8)', position: 'absolute',
  },
  captureRing: {
    width: SQUARE_SIZE * 0.9, height: SQUARE_SIZE * 0.9,
    borderRadius: SQUARE_SIZE * 0.45, borderWidth: 4,
    borderColor: 'rgba(239,68,68,0.9)', position: 'absolute',
  },
  enPassantDot: {
    width: SQUARE_SIZE * 0.32, height: SQUARE_SIZE * 0.32,
    borderRadius: SQUARE_SIZE * 0.16, backgroundColor: 'rgba(251,191,36,0.9)', position: 'absolute',
  },
  castlingRing: {
    width: SQUARE_SIZE * 0.9, height: SQUARE_SIZE * 0.9,
    borderRadius: SQUARE_SIZE * 0.45, borderWidth: 4,
    borderColor: 'rgba(139,92,246,0.9)', position: 'absolute',
  },
  rankLabel: { position: 'absolute', top: 2, left: 3, fontSize: 9, color: 'rgba(0,0,0,0.35)', fontWeight: '700' },
  fileLabel: { position: 'absolute', bottom: 2, right: 3, fontSize: 9, color: 'rgba(0,0,0,0.35)', fontWeight: '700' },
  controls: { flexDirection: 'row', gap: 12, marginTop: 12 },
  btn: { backgroundColor: colors.card, borderRadius: 12, paddingHorizontal: 22, paddingVertical: 12, borderWidth: 1, borderColor: colors.border },
  btnHint: { backgroundColor: colors.accent + '22', borderColor: colors.accent },
  btnRestart: { backgroundColor: colors.accent },
  btnText: { color: colors.text, fontWeight: '700', fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  promotionBox: {
    backgroundColor: colors.card, borderRadius: 20, padding: 24,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center',
  },
  promotionTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 20 },
  promotionRow: { flexDirection: 'row', gap: 12 },
  promotionBtn: {
    backgroundColor: colors.border, borderRadius: 14, padding: 16,
    alignItems: 'center', borderWidth: 1, borderColor: colors.accent + '44',
  },
  promotionPiece: { fontSize: 40, marginBottom: 6, color: colors.text },
  promotionLabel: { color: colors.subtext, fontSize: 12, fontWeight: '600' },
});
