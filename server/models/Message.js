import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true },
    senderUid: { type: String, required: true },
    senderName: { type: String, required: true, trim: true },
    role: { type: String, enum: ['user', 'agent'], default: 'user' },
    text: { type: String, required: true, trim: true, minlength: 1, maxlength: 500 },
  },
  { timestamps: true },
);

export const Message = mongoose.model('Message', messageSchema);
