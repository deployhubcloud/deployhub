import mongoose from 'mongoose';

const schema = new mongoose.Schema({
    code: { type: String, unique: true, required: true },
    percent: { type: Number, required: true, min: 1, max: 100, validate: Number.isInteger },
    expiresAt: { type: Date, required: true, expires: 0 },
}, { timestamps: true });

export const RedeemCode = mongoose.model('RedeemCode', schema);
