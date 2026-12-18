import { randomBytes } from 'node:crypto';
import { plans } from '../../../../shared/constants/plan.js';
import { AppError } from '../../../../shared/errors/AppError.js';
import { RedeemCode } from '../models/redeemCode.model.js';

export async function generateRedeemCode(percent) {
    if (!Number.isInteger(percent) || percent < 1 || percent > 100) {
        throw new AppError('Discount must be a whole percentage from 1 to 100.', 400);
    }
    const code = randomBytes(10).toString('hex').toUpperCase();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await RedeemCode.create({ code, percent, expiresAt });
    return { code, percent, expiresAt };
}

export async function pricePaidProject({ plan, months = 1, redeemCode }) {
    if (!Object.hasOwn(plans, plan) || !plans[plan].price) {
        throw new AppError('Select a paid plan.', 400);
    }
    const term = Number(months);
    if (!['number', 'string'].includes(typeof months) || !Number.isInteger(term) || term < 1 || term > 24) {
        throw new AppError('Months must be between 1 and 24.', 400);
    }
    const originalAmount = Math.round(plans[plan].price * term * 100);
    if (redeemCode === undefined || redeemCode === '') return { originalAmount, amount: originalAmount };
    if (typeof redeemCode !== 'string' || !/^[0-9a-f]{20}$/i.test(redeemCode.trim())) {
        throw new AppError('Invalid or expired redeem code.', 400);
    }
    const code = redeemCode.trim().toUpperCase();
    const offer = await RedeemCode.findOne({ code, expiresAt: { $gt: new Date() } }).lean();
    if (!offer) throw new AppError('Invalid or expired redeem code.', 400);
    const amount = originalAmount - Math.round(originalAmount * offer.percent / 100);
    return { originalAmount, amount, redeemCode: code, discountPercent: offer.percent };
}
