import React, { useState } from 'react';
import AdminView from './components/AdminView';
import PlayerView from './components/PlayerView';

function App() {
  const [view, setView] = useState(null);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans antialiased selection:bg-purple-500 selection:text-white">
      <div className="container mx-auto px-4 py-12 max-w-4xl text-center">
        {!view && (
          <div className="space-y-8 animate-fade-in">
            <header className="space-y-4">
              <h1 className="text-4xl md:text-5xl font-black tracking-tight bg-gradient-to-r from-purple-400 via-pink-500 to-indigo-400 bg-clip-text text-transparent">
                QuizClash
              </h1>
              <p className="text-slate-400 text-lg max-w-md mx-auto">
                Real-time interactive polling, quizzes, and dynamic competitive leaderboards.
              </p>
            </header>

            <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-4">
              <button 
                onClick={() => setView('admin')} 
                className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 font-bold rounded-xl shadow-lg shadow-purple-900/30 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
              >
                Host an Event (Admin)
              </button>
              <button 
                onClick={() => setView('player')} 
                className="w-full sm:w-auto px-8 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 font-bold rounded-xl shadow-lg transition-all transform hover:-translate-y-0.5 active:translate-y-0"
              >
                Enter Room (Player)
              </button>
            </div>
          </div>
        )}
        
        {view === 'admin' && <AdminView />}
        {view === 'player' && <PlayerView />}
      </div>
    </div>
  );
}

export default App;