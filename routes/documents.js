const express = require("express");
const router = express.Router();
const multer = require("multer");

const Document = require("../models/Document");
const auth = require("../middleware/authMiddleware");
const { requireRole } = require("../middleware/authMiddleware");

/*
========================
MULTER STORAGE
========================
*/
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

/*
========================
UPLOAD DOCUMENT
========================
*/
router.post(
  "/upload",
  auth,
  requireRole("entrepreneur"),
  upload.single("file"), // ✅ FIX ADDED
  async (req, res) => {
    try {
      console.log("FILE RECEIVED:", req.file);

      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const file = req.file;

      const doc = await Document.create({
        name: file.originalname,
        fileUrl: `/uploads/${file.filename}`,
        fileType: file.mimetype,
        fileSize: (file.size / 1024).toFixed(2) + " KB",
        uploadedBy: req.user.id,
      });

      res.json(doc);
    } catch (err) {
      console.log(err);
      res.status(500).json({ message: "Upload failed" });
    }
  }
);

/*
========================
GET MY DOCUMENTS
========================
*/
router.get("/", auth, async (req, res) => {
  try {
    const docs = await Document.find({
      uploadedBy: req.user.id,
    }).sort({ createdAt: -1 });

    res.json(docs);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error fetching documents" });
  }
});

/*
========================
SIGN DOCUMENT
========================
*/
router.post("/sign/:id", auth, async (req, res) => {
  try {
    const { signature } = req.body;

    const doc = await Document.findById(req.params.id);

    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }

    doc.signature = signature;
    doc.status = "signed";

    await doc.save();

    res.json({ message: "Document signed successfully", doc });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error signing document" });
  }
});

module.exports = router;