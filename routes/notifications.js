const express = require("express");
const router = express.Router();

const Notification = require("../models/Notification");
const auth = require("../middleware/authMiddleware");

/*
========================
GET NOTIFICATIONS (FIXED)
========================
*/
router.get("/", auth, async (req, res) => {
  try {
    const notifications = await Notification.find({
      user: req.user.id,
    })
      .populate("from", "name")
      .sort({ createdAt: -1 });

    const formatted = notifications.map((n) => ({
      id: n._id,
      type: n.type,
      user: {
        _id: n.from?._id,
        name: n.from?.name || "User",
      },
      content: n.content,
      time: n.createdAt,
      unread: !n.read,
    }));

    res.json(formatted);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;