import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import { Quiz } from './models/Quiz.js';
import { Room } from './models/Room.js';

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*" }
});

// MongoDB Connection
mongoose.connect('mongodb+srv://phaneeshgbhat_db_user:vxXfOYIQ42kxeTGX@cluster0.iwqeuow.mongodb.net/?appName=Cluster0')
  .then(() => console.log('MongoDB Connected successfully to cloud Atlas.'))
  .catch(err => console.error(err));

// REST Endpoints for Admin Setup
app.post('/api/quizzes', async (req, res) => {
  try {
    const quiz = new Quiz(req.body);
    await quiz.save();
    res.status(201).json(quiz);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Updated Room Endpoint: Stores custom questions directly inside the room object
app.post('/api/rooms', async (req, res) => {
  try {
    const { quizId } = req.body;
    
    const quiz = await Quiz.findById(quizId);
    if (!quiz) return res.status(404).json({ error: "Quiz not found" });

    const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    const room = new Room({ 
      roomCode, 
      quizId, 
      questions: quiz.questions, 
      players: [], 
      currentQuestionIndex: -1 
    });
    
    await room.save();
    res.status(201).json(room);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Dictionary tracking table to manage clear intervals mapping per room channel securely
const roomIntervals = new Map();

// Helper automation execution logic using direct room questions array
async function advanceQuestionAutomated(roomCode) {
  try {
    const room = await Room.findOne({ roomCode });
    if (!room) return console.log(`❌ Room ${roomCode} not found.`);

    if (typeof room.currentQuestionIndex !== 'number' || isNaN(room.currentQuestionIndex)) {
      room.currentQuestionIndex = 0;
    } else {
      room.currentQuestionIndex += 1;
    }

    if (room.currentQuestionIndex >= room.questions.length) {
      const intervalId = roomIntervals.get(roomCode);
      if (intervalId) {
        clearInterval(intervalId);
        roomIntervals.delete(roomCode);
      }
      io.to(roomCode).emit('quiz_ended', room.players.sort((a, b) => b.score - a.score));
      console.log(`🏁 Quiz ended automated sequence for room: ${roomCode}`);
    } else {
      await room.save();
      const currentQuestion = room.questions[room.currentQuestionIndex];
      
      console.log(`📡 Broadcasting Question: "${currentQuestion.questionText}" to room ${roomCode}`);
      
      io.to(roomCode).emit('question_started', {
        questionText: currentQuestion.questionText,
        options: currentQuestion.options,
        index: room.currentQuestionIndex
      });
    }
  } catch (err) {
    console.error("❌ Error running quiz automation step:", err.message);
  }
}

// Socket.io Real-Time Orchestration
io.on('connection', (socket) => {
  console.log(`Connected: ${socket.id}`);

  // Player joins room
  socket.on('join_room', async ({ roomCode, username }) => {
    try {
      const room = await Room.findOne({ roomCode });
      if (!room) {
        return socket.emit('error', 'Room not found');
      }
      
      room.players.push({ username, socketId: socket.id, score: 0 });
      await room.save();
      
      socket.join(roomCode);
      io.to(roomCode).emit('room_updated', { playersList: room.players });
    } catch (err) {
      console.error(err);
    }
  });

  socket.on('host_room', ({ roomCode }) => {
    socket.join(roomCode);
    console.log(`🏰 Host Admin successfully joined room channel: ${roomCode}`);
  });

  // Handles running the automatic 10-second interval cycle hands-free
  socket.on('start_quiz_automation', ({ roomCode }) => {
    console.log(`⏱️ Auto-advance interval system running for room: ${roomCode}`);
    
    advanceQuestionAutomated(roomCode);

    if (roomIntervals.has(roomCode)) {
      clearInterval(roomIntervals.get(roomCode));
    }

    const newInterval = setInterval(() => {
      advanceQuestionAutomated(roomCode);
    }, 10000);

    roomIntervals.set(roomCode, newInterval);
  });

  // Player submits answer
  socket.on('submit_answer', async ({ roomCode, answerIndex }) => {
    try {
      const room = await Room.findOne({ roomCode });
      if (!room) return;

      const currentQuestion = room.questions[room.currentQuestionIndex];
      const player = room.players.find(p => p.socketId === socket.id);

      if (player && currentQuestion && answerIndex === currentQuestion.correctAnswerIndex) {
        player.score += currentQuestion.points;
        await room.save();
      }
      
      io.to(roomCode).emit('leaderboard_updated', room.players.sort((a, b) => b.score - a.score));
    } catch (err) {
      console.error(err);
    }
  });

  socket.on('disconnect', () => {
    console.log(`Disconnected: ${socket.id}`);
  });
});

httpServer.listen(5000, () => console.log('Server running on port 5000'));