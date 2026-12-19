const Attendance = require("../models/attendance");
const Student = require("../models/studentModel");


// Calculate attendance percentage
async function getAttendanceSummary(req, res, next) {
    try {
        const filter = {};

if (req.query.studentId) {
    const studentId = Number(req.query.studentId);

    if (!Number.isInteger(studentId) || studentId <= 0) {
        return res.status(400).json({
            message: "Invalid student ID"
        });
    }

    filter.studentId = studentId;
}

if (req.query.course) {
    filter.course = req.query.course;
}
        const summary = await Attendance.aggregate([
            {
                $match: filter
            },
            {
                $group: {
                    _id: {
                        studentId: "$studentId",
                        course: "$course"
                    },
                    totalClasses: { $sum: 1 },
                    presentClasses: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "present"] },
                                1,
                                0
                            ]
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    studentId: "$_id.studentId",
                    course: "$_id.course",
                    totalClasses: 1,
                    presentClasses: 1,
                    absentClasses: {
                        $subtract: [
                            "$totalClasses",
                            "$presentClasses"
                        ]
                    },
                    attendancePercentage: {
                        $round: [
                            {
                                $multiply: [
                                    {
                                        $divide: [
                                            "$presentClasses",
                                            "$totalClasses"
                                        ]
                                    },
                                    100
                                ]
                            },
                            2
                        ]
                    }
                }
            },
            {
    $lookup: {
        from: "students",
        localField: "studentId",
        foreignField: "id",
        as: "studentDetails"
    }
},
{
    $addFields: {
        studentName: {
            $arrayElemAt: ["$studentDetails.name", 0]
        }
    }
},
{
    $project: {
        studentDetails: 0
    }
},
            {
                $addFields: {
                    warning: {
                        $lt: ["$attendancePercentage", 75]
                    }
                }
            }
        ]);

        res.status(200).json({
            message: "Attendance summary generated successfully",
            summary
        });

    } catch (error) {
        next(error);
    }
}

// GET attendance
async function getAttendance(req, res, next) {
    try {
        const filter = {};

        if (req.query.course) {
            filter.course = req.query.course;
        }

        if (req.query.date) {
            filter.date = req.query.date;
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

        const attendance = await Attendance.find(filter).sort({
            date: -1
        });

        res.status(200).json({ attendance });

    } catch (error) {
        next(error);
    }
}

// POST attendance
async function createAttendance(req, res, next) {
    try {
        const { studentId, course, date, status } = req.body;

        if (
            !Number.isInteger(Number(studentId)) ||
            !course ||
            !date ||
            !["present", "absent"].includes(status)
        ) {
            return res.status(400).json({
                message: "Please provide valid attendance details"
            });
        }

        const student = await Student.findOne({
            id: Number(studentId)
        });

        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        if (student.course !== course) {
            return res.status(400).json({
                message: "Course does not match student course"
            });
        }

        const attendance = await Attendance.create({
            studentId: Number(studentId),
            course,
            date,
            status,
            createdBy: req.user.userId
        });

        res.status(201).json({
            message: "Attendance recorded successfully",
            attendance
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Attendance already recorded"
            });
        }

        next(error);
    }
}

// Export both functions
module.exports = {
    getAttendance,
    createAttendance,
    getAttendanceSummary
};