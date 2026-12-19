
const Marks = require("../models/marks");
const Student = require("../models/studentModel");

// Calculate grade from percentage
function calculateGrade(percentage) {
    if (percentage >= 90) return "A+";
    if (percentage >= 80) return "A";
    if (percentage >= 70) return "B";
    if (percentage >= 60) return "C";
    if (percentage >= 40) return "D";
    return "F";
}

// GET marks
async function getMarks(req, res, next) {
    try {
        const filter = {};

        if (req.query.course) {
            filter.course = req.query.course;
        }

        if (req.query.studentId) {
            const studentId = Number(req.query.studentId);

            if (!Number.isInteger(studentId)) {
                return res.status(400).json({
                    message: "Invalid student ID"
                });
            }

            filter.studentId = studentId;
        }

        const marks = await Marks.find(filter).sort({
            createdAt: -1
        });

        res.status(200).json({ marks });

    } catch (error) {
        next(error);
    }
}

// POST marks
async function createMarks(req, res, next) {
    try {
        const { studentId, course, subject, marks, maxMarks } = req.body;

        const id = Number(studentId);
        const obtainedMarks = Number(marks);
        const maximumMarks = Number(maxMarks);

        if (
            !Number.isInteger(id) ||
            !course?.trim() ||
            !subject?.trim() ||
            !Number.isFinite(obtainedMarks) ||
            !Number.isFinite(maximumMarks) ||
            maximumMarks <= 0 ||
            obtainedMarks < 0 ||
            obtainedMarks > maximumMarks
        ) {
            return res.status(400).json({
                message: "Please provide valid marks details"
            });
        }

        const student = await Student.findOne({ id });

        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        if (student.course.toLowerCase() !== course.trim().toLowerCase()) {
            return res.status(400).json({
                message: "Course does not match student course"
            });
        }

        const percentage = (obtainedMarks / maximumMarks) * 100;
        const grade = calculateGrade(percentage);

        const result = await Marks.create({
            studentId: id,
            course: student.course,
            subject: subject.trim(),
            marks: obtainedMarks,
            maxMarks: maximumMarks
        });

        res.status(201).json({
            message: "Marks recorded successfully",
            result: {
                ...result.toObject(),
                grade
            }
        });

} catch (error) {
    if (error.code === 11000) {
        return res.status(409).json({
            message: "Marks for this subject have already been recorded for this student."
        });
    }

    next(error);
}
}

module.exports = {
    getMarks,
    createMarks
};
