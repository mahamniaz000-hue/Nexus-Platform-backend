const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema(
  {
    name: String,
    fileUrl: String,
    fileType: String,
    fileSize: String,

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    status: {
      type: String,
      default: "pending", // pending / signed
    },

    signature: {
      type: String, // base64 image (later)
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Document", documentSchema);