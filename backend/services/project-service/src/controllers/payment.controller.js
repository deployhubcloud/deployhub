import { pricePaidProject } from '../services/redeemCode.service.js';
import { validationResult } from 'express-validator';
import {
    initPaidProjectPayment,
    verifyPaidProjectPayment,
} from '../services/project.service.js';

const sendError = (res, error) => {
    const status = error?.status || 500;
    return res.status(status).json({
        success: false,
        message: error?.msg || 'Internal server error',
    });
};

export const paymentQuoteController = async (req, res) => {
    try {
        return res.json(await pricePaidProject(req.body));
    } catch (error) {
        return sendError(res, error);
    }
};

export const paymentInitController = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: errors.array()[0].msg,
            });
        }

        const { project, order, amount, plan, months } = await initPaidProjectPayment(req.user._id, req.body);

        if (project) {
            return res.status(201).json({
                success: true,
                message: 'Redeem code applied. Paid project created and queued',
                paymentRequired: false,
                projectId: project._id,
                status: project.status,
                project,
                orderId: order.orderId,
                amount,
                currency: 'INR',
                plan,
                months,
            });
        }

        return res.status(201).json({
            success: true,
            paymentRequired: true,
            message: 'Payment order created',
            id: order.id,
            orderId: order.id,
            amount,
            currency: order.currency || 'INR',
            plan,
            months,
        });
    } catch (error) {
        console.error('paymentInitController error:', error);
        return sendError(res, error);
    }
};

export const paymentVerifyController = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: errors.array()[0].msg,
            });
        }

        const { project, order } = await verifyPaidProjectPayment(req.user._id, req.body);

        return res.status(201).json({
            success: true,
            message: 'Payment verified. Paid project created and queued',
            projectId: project._id,
            project,
            orderId: order.orderId,
            status: project.status,
        });
    } catch (error) {
        console.error('paymentVerifyController error:', error);
        return sendError(res, error);
    }
};
