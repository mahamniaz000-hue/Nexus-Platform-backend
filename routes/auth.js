const express = require("express");
const router = express.Router();
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ✅ NEW: VALIDATION
const { body, validationResult } = require("express-validator");

/*
========================
REGISTER
========================
*/
router.post(
  "/register",

  // 🔐 VALIDATION RULES
  [
    body("name").trim().notEmpty().withMessage("Name is required"),

    body("email")
      .trim()
      .isEmail()
      .withMessage("Valid email is required")
      .normalizeEmail(),

    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),

    body("role")
      .isIn(["investor", "entrepreneur"])
      .withMessage("Invalid role"),
  ],

  async (req, res) => {
    try {
      // ❗ CHECK VALIDATION ERRORS
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, email, password, role } = req.body;

      // check if user already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: "Email already exists" });
      }

      // hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // create user
      const user = new User({
        name,
        email,
        password: hashedPassword,
        role,

        bio: "New user",
        startupName: "My Startup",
        industry: "Technology",
        location: "Pakistan",
        foundedYear: "2024",
        teamSize: 1,
        pitchSummary: "Startup description",
        fundingNeeded: "$100,000",
      });

      await user.save();

      // create token (✅ improved payload)
      const token = jwt.sign(
        { id: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
      );

      res.json({
        token,
        user,
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

/*
========================
LOGIN
========================
*/
router.post(
  "/login",

  // 🔐 VALIDATION RULES
  [
    body("email")
      .trim()
      .isEmail()
      .withMessage("Valid email is required")
      .normalizeEmail(),

    body("password").notEmpty().withMessage("Password is required"),
  ],

  async (req, res) => {
    try {
      // ❗ CHECK VALIDATION ERRORS
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;

      // find user
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(400).json({ message: "User not found" });
      }

      // compare password
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ message: "Wrong password" });
      }

      // create token (✅ improved payload)
      const token = jwt.sign(
        { id: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
      );

      res.json({
        token,
        user,
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

module.exports = router;