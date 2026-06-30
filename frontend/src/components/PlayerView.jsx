import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000');

export default function PlayerView() {
  const [roomCode, setRoomCode] = useState('');
  const [username, setUsername] = useState('');
  const [joined, setJoined] = useState(false);
  const [question, setQuestion] = useState(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [quizFinished, setQuizFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(10); // 10-second timer track

  // Countdown timer clock cycle
  useEffect(() => {
    if (!question || quizFinished || timeLeft === 0) {
      if (timeLeft === 0 && !hasAnswered) {
        setHasAnswered(true); // Automatically lock input when timer hits 0
      }
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, question, quizFinished, hasAnswered]);

  useEffect(() => {
    socket.on('question_started', (q) => {
      setQuestion(q);
      setHasAnswered(false);
      setQuizFinished(false);
      setTimeLeft(10); // Reset timer to 10 seconds for the incoming question
    });

    socket.on('leaderboard_updated', (players) => {
      setLeaderboard(players);
    });

    socket.on('quiz_ended', (finalStandings) => {
      setQuestion(null);
      setLeaderboard(finalStandings);
      setQuizFinished(true);
    });

    return () => {
      socket.off('question_started');
      socket.off('leaderboard_updated');
      socket.off('quiz_ended');
    };
  }, []);

  const handleJoin = () => {
    if (roomCode && username) {
      socket.emit('join_room', { roomCode, username });
      setJoined(true);
    }
  };

  const submitAnswer = (idx) => {
    if (timeLeft > 0 && !hasAnswered) {
      setHasAnswered(true);
      socket.emit('submit_answer', { roomCode, answerIndex: idx });
    }
  };

  if (!joined) {
    return (
      <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-2xl shadow-xl max-w-sm mx-auto text-left animate-fade-in">
        <h2 className="text-xl font-bold text-slate-100 mb-4 text-center">Join Arena Room</h2>
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Room Access Code</label>
            <input 
              placeholder="e.g. AB12XY" 
              value={roomCode} 
              onChange={e => setRoomCode(e.target.value.toUpperCase())} 
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-purple-400 font-mono font-bold uppercase text-center tracking-widest"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Your Player Persona</label>
            <input 
              placeholder="Enter cool nickname" 
              value={username} 
              onChange={e => setUsername(e.target.value)} 
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-slate-200"
            />
          </div>
          <button onClick={handleJoin} className="w-full mt-2 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl shadow-lg">
            Connect to Lobby
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left max-w-4xl mx-auto animate-fade-in">
      <div className="md:col-span-2 bg-slate-800/50 border border-slate-700 p-6 rounded-2xl shadow-xl flex flex-col justify-between">
        <div>
          <div className="flex justify-between items-center border-b border-slate-700/60 pb-3 mb-4">
            <span className="text-xs font-bold uppercase tracking-widest text-purple-400">Terminal: {username}</span>
            <span className="px-2 py-0.5 rounded bg-slate-900 text-xs text-slate-400 font-mono border border-slate-700">Code: {roomCode}</span>
          </div>

          {/* ⏱️ LIVE VISUAL COUNTDOWN TIMER PANEL */}
          {question && !quizFinished && (
            <div className="flex justify-between items-center bg-slate-900/60 border border-slate-700/40 p-2.5 rounded-xl mb-4">
              <span className="text-xs text-slate-400 font-medium">Time Remaining:</span>
              <span className={`text-xs font-mono font-black px-2 py-0.5 rounded ${timeLeft <= 3 ? 'text-red-400 bg-red-500/10 animate-pulse' : 'text-amber-400 bg-amber-500/10'}`}>
                {timeLeft}s
              </span>
            </div>
          )}

          {quizFinished ? (
            <div className="text-center py-12 space-y-4">
              <span className="text-5xl block">🏆</span>
              <h3 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-500">Quiz Finished!</h3>
              <p className="text-slate-300 text-sm max-w-xs mx-auto">Great match! Review your final placement status on the live standings scoreboard.</p>
            </div>
          ) : question ? (
            <div className="space-y-6">
              <h3 className="text-xl font-bold leading-snug text-slate-100">
                <span className="text-purple-400 mr-2 font-mono">Q{question.index + 1}.</span> {question.questionText}
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {question.options.map((opt, idx) => (
                  <button 
                    key={idx} 
                    disabled={hasAnswered || timeLeft === 0}
                    onClick={() => submitAnswer(idx)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-semibold transition-all ${
                      hasAnswered || timeLeft === 0
                        ? 'bg-slate-900/40 border-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-purple-500 hover:bg-slate-900/80 active:scale-[0.99]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 flex flex-col items-center justify-center space-y-3">
              <div className="h-6 w-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-sm italic">Waiting for host admin to beam down the query stack...</p>
            </div>
          )}
        </div>

        {hasAnswered && !quizFinished && (
          <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium rounded-xl text-center">
            {timeLeft === 0 ? "⏳ Time expired! Locked out." : "✔ Transmission Complete. Keep tabs on the host leaderboard display!"}
          </div>
        )}
      </div>

      <div className="bg-slate-800/30 border border-slate-700/50 p-4 rounded-2xl shadow-xl h-fit">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">Live Standings</h3>
        {leaderboard.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No scoreboard tracks locked yet.</p>
        ) : (
          <div className="space-y-1.5">
            {leaderboard.map((player, idx) => (
              <div key={idx} className={`flex justify-between items-center p-2 rounded-lg text-xs font-medium ${player.username === username ? 'bg-purple-500/20 border border-purple-500/30 font-bold' : 'bg-slate-900/30'}`}>
                <span className="truncate max-w-[120px] text-slate-300">{idx + 1}. {player.username}</span>
                <span className="font-mono text-slate-400">{player.score} pts</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}