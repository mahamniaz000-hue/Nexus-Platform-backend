const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
{
name: {
type: String,
required: true
},

email: {
type: String,
required: true,
unique: true
},

password: {
type: String,
required: true
},

role: {
type: String,
enum: ["investor", "entrepreneur"],
required: true
},

bio: {
type: String,
default: ""
},

startupName: {
type: String,
default: ""
},

industry: {
type: String,
default: ""
},

location: {
type: String,
default: ""
},

foundedYear: {
type: String,
default: ""
},

teamSize: {
type: Number,
default: 1
},

pitchSummary: {
type: String,
default: ""
},

fundingNeeded: {
type: String,
default: ""
},

// REQUIRED FOR INTERNSHIP MILESTONE
startupHistory: {
type: String,
default: ""
},

investmentHistory: {
type: String,
default: ""
},

preferences: {
type: String,
default: ""
},

balance: {
  type: Number,
  default: 0
}

},
{
timestamps: true
}
);

module.exports = mongoose.model("User", userSchema);