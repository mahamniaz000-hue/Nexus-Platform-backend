const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");

const app = express();

app.use(cors({
  origin: "*"
}));
app.use(express.json());

/*
========================
SECURITY MIDDLEWARE
========================
*/
const helmet = require("helmet");
const xss = require("xss");

// Secure HTTP headers
app.use(helmet());
app.use((req, res, next) => {
  if (req.body && typeof req.body === "object") {
    for (let key in req.body) {
      if (typeof req.body[key] === "string") {
        req.body[key] = xss(req.body[key]);
      }
    }
  }
  next();
});


app.use("/api/auth", require("./routes/auth"));
app.use("/api/user", require("./routes/user"));
app.use("/api/users", require("./routes/user"));
app.use("/api/meetings", require("./routes/meetings"));
app.use("/api/messages", require("./routes/messages"));
app.use("/api/notifications", require("./routes/notifications"));
app.use("/api/documents", require("./routes/documents"));
app.use("/api/transactions", require("./routes/transactions"));

app.use("/uploads", express.static("uploads"));

app.get("/", (req, res) => {
  res.send("API running...");
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

app.set("io", io);

/*
========================
MODELS (ADDED FOR NOTIFICATIONS)
========================
*/
const Notification = require("./models/Notification");
const User = require("./models/User");

/*
========================
ACTIVE USERS TRACKING
========================
*/
const onlineUsers = new Map();

/*
========================
SOCKET SYSTEM
========================
*/
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  /*
  ========================
  JOIN USER ROOM
  ========================
  */
  socket.on("join-user", (userId) => {
    if (!userId) return;

    const room = String(userId);
    socket.join(room);

    onlineUsers.set(userId, socket.id);

    console.log("JOINED ROOM:", room);
  });

  /*
  ========================
  VIDEO ROOM
  ========================
  */
  socket.on("join-room", (roomId) => {
    if (!roomId) return;

    socket.join(roomId);
    socket.to(roomId).emit("user-joined", socket.id);
  });

  socket.on("offer", (data) => {
    socket.to(data.roomId).emit("offer", data.offer);
  });

  socket.on("answer", (data) => {
    socket.to(data.roomId).emit("answer", data.answer);
  });

  socket.on("ice-candidate", (data) => {
    socket.to(data.roomId).emit("ice-candidate", data.candidate);
  });

  /*
  ========================
  MESSAGE + NOTIFICATION (UPDATED)
  ========================
  */
  socket.on("send-message", async (data) => {
    if (!data?.senderId || !data?.receiverId) return;

    const message = {
      _id: data._id || Date.now().toString(),
      sender: {
        _id: data.senderId,
        name: data.sender?.name || "User",
      },
      receiver: {
        _id: data.receiverId,
      },
      text: data.text,
      createdAt: new Date(),
    };

    console.log("MESSAGE:", message);

    // send message
    io.to(String(data.receiverId)).emit("receive-message", message);
    io.to(String(data.senderId)).emit("receive-message", message);

    // 🔥 NEW: REAL-TIME NOTIFICATION
    io.to(String(data.receiverId)).emit("new-notification", {
      id: message._id,
      type: "message",
      user: {
        _id: data.senderId,
        name: data.sender?.name || "User",
      },
      content: "sent you a message",
      time: new Date(),
      unread: true,
    });
  });

  /*
  ========================
  DISCONNECT
  ========================
  */
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);

    for (let [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
        break;
      }
    }
  });
});

/*
========================
MONGODB
========================
*/
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

const PORT = process.env.PORT || 5000;

server.listen(PORT, () =>
  console.log(`Server running on port ${PORT}`)
);
