const express = require("express");
const router = express.Router();

const Meeting = require("../models/Meeting");
const Notification = require("../models/Notification");
const authMiddleware = require("../middleware/authMiddleware");

/*
========================
GET USER MEETINGS
========================
*/
router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const meetings = await Meeting.find({
      $or: [{ requester: userId }, { recipient: userId }],
    })
      .populate("requester", "name")
      .populate("recipient", "name")
      .sort({ createdAt: -1 });

    res.json(meetings);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

/*
========================
CREATE MEETING REQUEST
========================
*/
router.post("/schedule", authMiddleware, async (req, res) => {
  try {
    const { recipient, meetingDate, duration, topic } = req.body;

    const conflict = await Meeting.findOne({
      recipient,
      meetingDate,
      status: "accepted",
    });

    if (conflict) {
      return res.status(400).json({
        message: "Time slot already booked",
      });
    }

    const meeting = await Meeting.create({
      requester: req.user.id,
      recipient,
      meetingDate,
      duration,
      topic,
    });

    const fullMeeting = await meeting.populate(
      "requester recipient",
      "name"
    );

    const io = req.app.get("io");

    /*
    ========================
    SAVE NOTIFICATION (DB)
    ========================
    */
    const notification = await Notification.create({
      user: recipient,
      from: req.user.id,
      type: "meeting",
      content: "requested a meeting",
    });

    /*
    ========================
    REAL-TIME NOTIFICATION
    ========================
    */
    io.to(String(recipient)).emit("new-notification", {
      id: notification._id,
      type: "meeting",
      user: {
        _id: req.user.id,
        name: fullMeeting.requester.name,
      },
      content: "requested a meeting",
      time: notification.createdAt,
      unread: true,
    });

    res.status(201).json(meeting);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

/*
========================
ACCEPT MEETING
========================
*/
router.put("/:id/accept", authMiddleware, async (req, res) => {
  try {
    const meeting = await Meeting.findByIdAndUpdate(
      req.params.id,
      { status: "accepted" },
      { new: true }
    ).populate("requester recipient", "name");

    const io = req.app.get("io");

    const notification = await Notification.create({
      user: meeting.requester._id,
      from: req.user.id,
      type: "meeting",
      content: "accepted your meeting request",
    });

    io.to(String(meeting.requester._id)).emit("new-notification", {
      id: notification._id,
      type: "meeting",
      user: {
        _id: req.user.id,
        name: meeting.recipient.name,
      },
      content: "accepted your meeting request",
      time: notification.createdAt,
      unread: true,
    });

    res.json(meeting);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

/*
========================
REJECT MEETING
========================
*/
router.put("/:id/reject", authMiddleware, async (req, res) => {
  try {
    const meeting = await Meeting.findByIdAndUpdate(
      req.params.id,
      { status: "rejected" },
      { new: true }
    ).populate("requester recipient", "name");

    const io = req.app.get("io");

    const notification = await Notification.create({
      user: meeting.requester._id,
      from: req.user.id,
      type: "meeting",
      content: "rejected your meeting request",
    });

    io.to(String(meeting.requester._id)).emit("new-notification", {
      id: notification._id,
      type: "meeting",
      user: {
        _id: req.user.id,
        name: meeting.recipient.name,
      },
      content: "rejected your meeting request",
      time: notification.createdAt,
      unread: true,
    });

    res.json(meeting);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;