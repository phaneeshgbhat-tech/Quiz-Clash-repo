import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000');

export default function AdminView() {
  const [roomCode, setRoomCode] = useState('');
  const [players, setPlayers] = useState([]);
  const [quizStarted, setQuizStarted] = useState(false);

  // 🛠️ Dynamic Quiz Creation States
  const [quizTitle, setQuizTitle] = useState('My Custom Trivia');
  const [customQuestions, setCustomQuestions] = useState([]);
  
  // Current single question input form states
  const [currentQuestionText, setCurrentQuestionText] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);

  useEffect(() => {
    socket.on('room_updated', (data) => {
      if (!data) return;
      if (data.playersList) setPlayers(data.playersList);
      else if (data.players) setPlayers(data.players);
    });

    socket.on('leaderboard_updated', (updatedPlayers) => {
      setPlayers(updatedPlayers);
    });

    return () => {
      socket.off('room_updated');
      socket.off('leaderboard_updated');
    };
  }, []);

  // Adds a typed question from the form into the local array configuration
  const addQuestionToDeck = (e) => {
    e.preventDefault();
    if (!currentQuestionText || !opt1 || !opt2) {
      alert("Please fill out at least the question statement and two options!");
      return;
    }

    const newQuestion = {
      questionText: currentQuestionText,
      options: [opt1, opt2, opt3].filter(Boolean), // removes opt3 if left empty
      correctAnswerIndex: parseInt(correctIndex),
      points: 10 // default fixed 10 points
    };

    setCustomQuestions([...customQuestions, newQuestion]);
    
    // Clear form inputs for the next entry
    setCurrentQuestionText('');
    setOpt1('');
    setOpt2('');
    setOpt3('');
    setCorrectIndex(0);
  };

  const createQuizAndRoom = async () => {
    if (customQuestions.length === 0) {
      alert("Please add at least one question to your deck before opening a room!");
      return;
    }

    try {
      // 1. Post the dynamically built customQuestions deck to MongoDB Atlas
      const quizResponse = await fetch('http://localhost:5000/api/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: quizTitle,
          questions: customQuestions
        })
      });

      const quiz = await quizResponse.json();

      // 2. Open the room linked to that dynamic Quiz ID entry
      const roomResponse = await fetch('http://localhost:5000/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quizId: quiz._id })
      });

      const room = await roomResponse.json();
      setRoomCode(room.roomCode);
      
      socket.emit('host_room', { roomCode: room.roomCode });

    } catch (err) {
      console.error("❌ Host room setup exception:", err);
    }
  };

  const handleStartAutomation = () => {
    setQuizStarted(true);
    socket.emit('start_quiz_automation', { roomCode });
  };

  return (
    <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-2xl shadow-xl max-w-xl mx-auto text-left animate-fade-in space-y-6">
      <h2 className="text-xl font-black text-slate-100 border-b border-slate-700/60 pb-2 flex items-center">
        <span className="h-2 w-2 rounded-full bg-purple-400 mr-2"></span>
        Custom Quiz Arena Setup
      </h2>

      {!roomCode ? (
        /* 🏗️ STEP A: THE QUESTIONS CREATOR INTERFACE */
        <div className="space-y-6">
          <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700/40 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400">1. Arena Metadata</h3>
            <input 
              type="text"
              value={quizTitle}
              onChange={e => setQuizTitle(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-purple-500"
              placeholder="Quiz Room Name..."
            />
          </div>

          <form onSubmit={addQuestionToDeck} className="bg-slate-900/50 p-4 rounded-xl border border-slate-700/40 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400">2. Add a Custom Question</h3>
            
            <input 
              type="text"
              placeholder="Enter question description text here..."
              value={currentQuestionText}
              onChange={e => setCurrentQuestionText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
            />

            <div className="space-y-2">
              <input type="text" placeholder="Option 1 (Index 0)" value={opt1} onChange={e => setOpt1(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300" />
              <input type="text" placeholder="Option 2 (Index 1)" value={opt2} onChange={e => setOpt2(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300" />
              <input type="text" placeholder="Option 3 (Optional - Index 2)" value={opt3} onChange={e => setOpt3(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300" />
            </div>

            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">Correct Answer Selection Index</label>
              <select 
                value={correctIndex} 
                onChange={e => setCorrectIndex(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-lg p-2 focus:outline-none"
              >
                <option value={0}>Index 0 (Option 1)</option>
                <option value={1}>Index 1 (Option 2)</option>
                <option value={2}>Index 2 (Option 3)</option>
              </select>
            </div>

            <button 
              type="submit"
              className="w-full py-2 bg-slate-700 hover:bg-purple-600 text-white text-xs font-bold rounded-lg transition-colors"
            >
              ➕ Append Question to Deck
            </button>
          </form>

          {/* Current Saved Count Status Row */}
          <div className="flex justify-between items-center text-xs text-slate-400 bg-slate-950/40 p-3 rounded-xl border border-slate-800">
            <span>Staged Questions count: <strong className="text-purple-400 font-mono text-sm">{customQuestions.length}</strong></span>
            {customQuestions.length > 0 && (
              <span className="italic text-[11px] text-emerald-400">Ready to launch! ✔</span>
            )}
          </div>

          <button 
            onClick={createQuizAndRoom}
            disabled={customQuestions.length === 0}
            className={`w-full py-4 text-white font-bold rounded-xl shadow-xl transition-all ${
              customQuestions.length === 0 
                ? 'bg-slate-700 cursor-not-allowed opacity-50' 
                : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-[0.99]'
            }`}
          >
            🚀 Deploy Room with Custom Deck
          </button>
        </div>
      ) : (
        /* 🏟️ STEP B: THE LOBBY ENGINE RUNNER PANEL (STAYS THE SAME) */
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-slate-950 p-4 rounded-xl border border-slate-700/60">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Access Room Code</span>
              <span className="text-3xl font-black text-purple-400 font-mono tracking-wider">{roomCode}</span>
            </div>
            {!quizStarted ? (
              <button 
                onClick={handleStartAutomation}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm rounded-xl shadow-md transition-all flex items-center space-x-1"
              >
                <span>Start Custom Quiz Arena</span>
                <span>▶️</span>
              </button>
            ) : (
              <div className="px-4 py-2 bg-purple-500/10 border border-purple-500/20 text-purple-400 font-bold text-xs rounded-xl flex items-center space-x-2">
                <div className="h-2 w-2 bg-purple-400 rounded-full animate-ping"></div>
                <span>Quiz Running (Automated Mode)</span>
              </div>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Lobby Standings / Participants</h3>
              <span className="bg-slate-900 px-2 py-0.5 rounded font-mono text-xs text-purple-400 border border-slate-800 font-bold">({players.length})</span>
            </div>
            <div className="bg-slate-900/40 border border-slate-700/50 rounded-xl p-3 min-h-[80px]">
              {players.length === 0 ? (
                <p className="text-slate-500 text-xs italic text-center py-5">Awaiting connection requests from players...</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {players.map((player, idx) => (
                    <div key={idx} className="flex justify-between items-center bg-slate-900 border border-slate-800 px-3 py-2 rounded-lg text-xs">
                      <span className="font-semibold text-slate-300 truncate max-w-[120px]">👤 {player.username}</span>
                      <span className="font-mono text-slate-400 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">{player.score || 0} pts</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}