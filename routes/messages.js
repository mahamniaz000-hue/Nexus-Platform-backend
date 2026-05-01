const express = require("express");
const router = express.Router();

const Message = require("../models/Message");
const Notification = require("../models/Notification");
const User = require("../models/User");
const auth = require("../middleware/authMiddleware");

/*
========================
GET CHAT USERS (SIDEBAR FIX)
========================
*/
router.get("/users", auth, async (req, res) => {
  try {
    const myId = req.user.id;

    const messages = await Message.find({
      $or: [{ sender: myId }, { receiver: myId }],
    });

    const userIds = new Set();

    messages.forEach((m) => {
      if (m.sender.toString() !== myId)
        userIds.add(m.sender.toString());
      if (m.receiver.toString() !== myId)
        userIds.add(m.receiver.toString());
    });

    const users = await User.find(
      { _id: { $in: Array.from(userIds) } },
      "name role"
    );

    res.json(users);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server error" });
  }
});

/*
========================
GET CHAT HISTORY (🔥 FIXED - THIS WAS MISSING/BROKEN)
========================
*/
router.get("/:userId", auth, async (req, res) => {
  try {
    const myId = req.user.id;
    const otherId = req.params.userId;

    const messages = await Message.find({
      $or: [
        { sender: myId, receiver: otherId },
        { sender: otherId, receiver: myId },
      ],
    })
      .populate("sender receiver", "name")
      .sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server error" });
  }
});

/*
========================
SEND MESSAGE + NOTIFICATION (WORKING)
========================
*/
router.post("/send", auth, async (req, res) => {
  try {
    const { receiver, text } = req.body;

    const msg = await Message.create({
      sender: req.user.id,
      receiver,
      text,
    });

    const fullMsg = await msg.populate(
      "sender receiver",
      "name"
    );

    const io = req.app.get("io");

    // ========================
    // REALTIME MESSAGE
    // ========================
    io.to(String(receiver)).emit(
      "receive-message",
      fullMsg
    );

    io.to(String(req.user.id)).emit(
      "receive-message",
      fullMsg
    );

    // ========================
    // SAVE NOTIFICATION
    // ========================
    const notification = await Notification.create({
      user: receiver,
      from: req.user.id,
      type: "message",
      content: "sent you a message",
    });

    // ========================
    // REALTIME NOTIFICATION
    // ========================
    io.to(String(receiver)).emit(
      "new-notification",
      {
        id: notification._id.toString(),
        type: "message",
        user: {
          _id: req.user.id,
          name: fullMsg.sender.name,
        },
        content: "sent you a message",
        time: notification.createdAt,
        unread: true,
      }
    );

    res.json(fullMsg);
  } catch (err) {
    console.log(err);
    res.status(500).json({
      message: "Server error",
    });
  }
});

module.exports = router;