const mongoose = require("mongoose");

const meetingSchema = new mongoose.Schema(
{
requester: {
type: mongoose.Schema.Types.ObjectId,
ref: "User",
required: true
},

recipient: {
type: mongoose.Schema.Types.ObjectId,
ref: "User",
required: true
},

meetingDate: {
type: Date,
required: true
},

duration: {
type: Number,
default: 30
},

status: {
type: String,
enum: ["pending","accepted","rejected"],
default: "pending"
},

topic: {
type: String,
default: ""
},

roomId: {
  type: String,
  default: function () {
    return this._id.toString(); // use meeting ID as room
  }
}

},
{
timestamps: true
}
);

module.exports = mongoose.model(
"Meeting",
meetingSchema
);