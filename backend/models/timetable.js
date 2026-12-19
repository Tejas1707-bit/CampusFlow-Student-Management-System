const mongoose = require("mongoose");

const timetableSchema = new mongoose.Schema(
    {
        course: { type: String, required: true, trim: true },
        subject: { type: String, required: true, trim: true },
        teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        day: {
            type: String,
            required: true,
            enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        },
        startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
        endTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
        room: { type: String, required: true, trim: true },
        academicSession: { type: String, trim: true, default: "" }
    },
    { timestamps: true }
);

timetableSchema.pre("validate", function () {
    if (this.startTime && this.endTime && this.startTime >= this.endTime) {
        this.invalidate("endTime", "End time must be after start time");
    }
});

timetableSchema.index({ day: 1, startTime: 1, teacher: 1 });
timetableSchema.index({ day: 1, startTime: 1, room: 1 });
timetableSchema.index({ day: 1, startTime: 1, course: 1 });

module.exports = mongoose.model("Timetable", timetableSchema);
