
const mongoose = require("mongoose");

const MarksSchema = new mongoose.Schema(
    {
        studentId: {
            type: Number,
            required: true
        },
        course: {
            type: String,
            required: true,
            trim: true
        },
        subject: {
            type: String,
            required: true,
            trim: true
        },
        marks: {
            type: Number,
            required: true,
            min: 0
        },
        maxMarks: {
            type: Number,
            required: true,
            min: 1
        }
    },
    {
        timestamps: true
    }
);

// Prevent marks exceeding the maximum
MarksSchema.pre("validate", function () {
    if (this.marks > this.maxMarks) {
        this.invalidate("marks", "Marks cannot exceed maximum marks");
    }
});

// Prevent duplicate marks for the same student, course, and subject
MarksSchema.index(
    { studentId: 1, course: 1, subject: 1 },
    { unique: true }
); 

const Marks = mongoose.model("Marks", MarksSchema);

module.exports = Marks;
