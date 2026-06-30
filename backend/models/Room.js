import mongoose from 'mongoose';

const RoomSchema = new mongoose.Schema({
  roomCode: { type: String, required: true, unique: true },
  quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz' }, 
  questions: { type: Array, default: [] }, 
  players: [{
    username: String,
    socketId: String,
    score: { type: Number, default: 0 }
  }],
  currentQuestionIndex: { type: Number, default: -1 }
});

// 🚨 FIXED: Changed roomSchema to RoomSchema to match the definition above
export const Room = mongoose.model('Room', RoomSchema);