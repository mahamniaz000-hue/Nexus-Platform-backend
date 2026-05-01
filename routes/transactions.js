const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const { requireRole } = require("../middleware/authMiddleware");

const Transaction = require("../models/Transaction");
const User = require("../models/User");

/*
========================
MOCK PAYMENT GATEWAY
========================
*/
const processPayment = async (type, amount) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        success: true,
        status: "completed",
        provider: "mock-stripe",
        transactionId: Date.now(),
      });
    }, 500);
  });
};

/*
========================
HELPER
========================
*/
const getUser = async (userId) => {
  return await User.findById(userId);
};

/*
========================
VALIDATION FUNCTION
========================
*/
const isValidAmount = (amount) => {
  return typeof amount === "number" && amount > 0;
};

/*
========================
DEPOSIT (ONLY ENTREPRENEUR)
========================
*/
router.post("/deposit", auth, requireRole("entrepreneur"), async (req, res) => {
  try {
    const amount = Number(req.body.amount);

    if (!isValidAmount(amount)) {
      return res.status(400).json({ message: "Invalid amount" });
    }

    const user = await getUser(req.user.id);

    const payment = await processPayment("deposit", amount);

    if (!payment.success) {
      return res.status(400).json({ message: "Payment failed" });
    }

    let txn = await Transaction.create({
      user: user._id,
      type: "deposit",
      amount,
      status: "pending",
    });

    user.balance += amount;
    await user.save();

    txn.status = "completed";
    await txn.save();

    res.json({
      txn,
      balance: user.balance,
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Deposit failed" });
  }
});

/*
========================
WITHDRAW (ONLY ENTREPRENEUR)
========================
*/
router.post("/withdraw", auth, requireRole("entrepreneur"), async (req, res) => {
  try {
    const amount = Number(req.body.amount);

    if (!isValidAmount(amount)) {
      return res.status(400).json({ message: "Invalid amount" });
    }

    const user = await getUser(req.user.id);

    if (user.balance < amount) {
      await Transaction.create({
        user: user._id,
        type: "withdraw",
        amount,
        status: "failed",
      });

      return res.status(400).json({ message: "Insufficient balance" });
    }

    const payment = await processPayment("withdraw", amount);

    if (!payment.success) {
      return res.status(400).json({ message: "Payment failed" });
    }

    let txn = await Transaction.create({
      user: user._id,
      type: "withdraw",
      amount,
      status: "pending",
    });

    user.balance -= amount;
    await user.save();

    txn.status = "completed";
    await txn.save();

    res.json({
      txn,
      balance: user.balance,
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Withdraw failed" });
  }
});

/*
========================
TRANSFER (BOTH ROLES)
========================
*/
router.post(
  "/transfer",
  auth,
  requireRole("investor", "entrepreneur"),
  async (req, res) => {
    try {
      const amount = Number(req.body.amount);

      if (!isValidAmount(amount)) {
        return res.status(400).json({ message: "Invalid amount" });
      }

      const user = await getUser(req.user.id);

      if (user.balance < amount) {
        await Transaction.create({
          user: user._id,
          type: "transfer",
          amount,
          status: "failed",
        });

        return res.status(400).json({ message: "Insufficient balance" });
      }

      const payment = await processPayment("transfer", amount);

      if (!payment.success) {
        return res.status(400).json({ message: "Payment failed" });
      }

      let txn = await Transaction.create({
        user: user._id,
        type: "transfer",
        amount,
        status: "pending",
      });

      user.balance -= amount;
      await user.save();

      txn.status = "completed";
      await txn.save();

      res.json({
        txn,
        balance: user.balance,
      });

    } catch (err) {
      console.log(err);
      res.status(500).json({ message: "Transfer failed" });
    }
  }
);

/*
========================
GET TRANSACTIONS
========================
*/
router.get("/", auth, async (req, res) => {
  try {
    const txns = await Transaction.find({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    const user = await getUser(req.user.id);

    res.json({
      transactions: txns,
      balance: user.balance,
    });

  } catch (err) {
    res.status(500).json({ message: "Error fetching transactions" });
  }
});

module.exports = router;