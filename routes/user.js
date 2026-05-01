const express = require("express");
const router = express.Router();
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

//  GET ALL USERS (FOR DROPDOWN)  

router.get("/", authMiddleware, async (req, res) => {
  try {
    const users = await User.find({}, "_id name role");

    res.json(users);
  } catch (error) {
    console.log("User list error:", error);

    res.status(500).json({
      message: "Server error",
    });
  }
});

// GET user by ID (SAFE VERSION)
router.get("/:id", authMiddleware, async (req,res)=>{
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // 🟢 INVESTOR RESPONSE FORMAT
    if (user.role === "investor") {
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,

        bio: user.bio || "",
        avatarUrl: user.avatarUrl || "",

        // IMPORTANT: prevent frontend crash
        investmentInterests: user.investmentInterests || [],
        investmentStage: user.investmentStage || [],
        portfolioCompanies: user.portfolioCompanies || [],

        minimumInvestment: user.minimumInvestment || 0,
        maximumInvestment: user.maximumInvestment || 0,
        totalInvestments: user.totalInvestments || 0,

        isOnline: user.isOnline || false,
      });
    }

    // 🟡 ENTREPRENEUR RESPONSE FORMAT
    if (user.role === "entrepreneur") {
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,

        bio: user.bio || "",
        startupName: user.startupName || "",
        industry: user.industry || "",
        location: user.location || "",
        foundedYear: user.foundedYear || "",
        teamSize: user.teamSize || 0,
        pitchSummary: user.pitchSummary || "",
        fundingNeeded: user.fundingNeeded || "",
        startupHistory: user.startupHistory || "",
        investmentHistory: user.investmentHistory || "",
        preferences: user.preferences || "",
      });
    }

    // fallback (just in case)
    return res.json(user);

  } catch (error) {
    console.log("User fetch error:", error);

    return res.status(500).json({
      message: "Server error",
    });
  }
});

// GET ALL USERS (for chat list)
router.get("/", authMiddleware, async (req, res) => {
  try {
    const users = await User.find(
      {},
      "_id name role email"
    );

    res.json(users);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;