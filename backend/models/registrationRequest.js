const mongoose = require("mongoose");

const registrationRequestSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        username: { type: String, required: true, trim: true },
        usernameLower: { type: String, required: true },
        email: { type: String, required: true, trim: true, lowercase: true },
        passwordHash: { type: String, required: true },
        role: { type: String, enum: ["teacher", "student"], required: true },
        studentId: { type: Number, min: 1 },
        status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
        approvedUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        decidedAt: { type: Date }
    },
    { timestamps: true }
);

registrationRequestSchema.index({ usernameLower: 1 });

module.exports = mongoose.model("RegistrationRequest", registrationRequestSchema);
