const express = require('express');
const mongoose = require('mongoose');
const authenticate = require('../middleware/authenticate');
const authorizeRoles = require('../middleware/authorize');
const httpError = require('../utils/httpError');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const Withdrawal = require('../models/Withdrawal');

const router = express.Router();
router.use(authenticate, authorizeRoles('ADMIN', 'INTERNAL'));

function parsePage(req) {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
  if (!Number.isSafeInteger(page) || page < 1 || page > 1000000 ||
      !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw httpError(400, 'Invalid pagination.');
  }
  return { page, limit };
}

router.get('/users', async (req, res, next) => {
  try {
    const { page, limit } = parsePage(req);
    const filter = {};
    if (req.query.status) {
      if (!['ACTIVE', 'SUSPENDED'].includes(String(req.query.status).toUpperCase())) {
        throw httpError(400, 'Unsupported account status.');
      }
      filter.accountStatus = String(req.query.status).toUpperCase();
    }
    if (req.query.role) {
      if (!['USER', 'ADMIN', 'INTERNAL'].includes(String(req.query.role).toUpperCase())) {
        throw httpError(400, 'Unsupported role.');
      }
      filter.role = String(req.query.role).toUpperCase();
    }
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments(filter),
    ]);
    const userIds = users.map((user) => user._id);
    const wallets = await Wallet.find({ userId: { $in: userIds } }).lean();
    const walletByUser = new Map(wallets.map((wallet) => [String(wallet.userId), wallet]));
    res.json({
      success: true,
      users: users.map((user) => ({
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        accountStatus: user.accountStatus,
        createdAt: user.createdAt,
        wallet: walletByUser.get(String(user._id)) || null,
      })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/users/:userId/status', async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.userId)) {
      throw httpError(400, 'A valid user ID is required.');
    }
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) ||
        Object.keys(req.body).some((key) => key !== 'accountStatus')) {
      throw httpError(400, 'Only accountStatus may be supplied.');
    }
    if (!['ACTIVE', 'SUSPENDED'].includes(req.body.accountStatus)) {
      throw httpError(400, 'accountStatus must be ACTIVE or SUSPENDED.');
    }
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { $set: { accountStatus: req.body.accountStatus } },
      { new: true, runValidators: true },
    ).lean();
    if (!user) throw httpError(404, 'User not found.');
    res.json({
      success: true,
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        accountStatus: user.accountStatus,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/withdrawals', async (req, res, next) => {
  try {
    const { page, limit } = parsePage(req);
    const filter = {};
    if (req.query.status) {
      const status = String(req.query.status).toUpperCase();
      if (!['PENDING', 'PROCESSING', 'APPROVED', 'REJECTED', 'CANCELLED'].includes(status)) {
        throw httpError(400, 'Unsupported withdrawal status.');
      }
      filter.status = status;
    }
    const [withdrawals, total] = await Promise.all([
      Withdrawal.find(filter).sort({ requestedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Withdrawal.countDocuments(filter),
    ]);
    res.json({
      success: true,
      withdrawals,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/transactions', async (req, res, next) => {
  try {
    const { page, limit } = parsePage(req);
    const filter = {};
    if (req.query.currency) {
      const currency = String(req.query.currency).toUpperCase();
      if (!['VES', 'SVES', 'GEMS', 'TOKENS', 'SPINS'].includes(currency)) {
        throw httpError(400, 'Unsupported wallet currency.');
      }
      filter.currency = currency;
    }
    const [transactions, total] = await Promise.all([
      WalletTransaction.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      WalletTransaction.countDocuments(filter),
    ]);
    res.json({
      success: true,
      transactions,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
