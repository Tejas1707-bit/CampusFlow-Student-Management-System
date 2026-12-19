const Student = require("../models/studentModel");
const User = require("../models/Users");
const Attendance = require("../models/attendance");
const Marks = require("../models/marks");

function csv(rows) {
    if (!rows.length) return "";
    const headers = Object.keys(rows[0]);
    const escape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    return [headers.join(","), ...rows.map((row) => headers.map((key) => escape(row[key])).join(","))].join("\n");
}

async function getReports(req, res, next) {
    try {
        const courseFilter = req.query.course ? { course: req.query.course } : {};
        const [studentCount, teacherCount, courseCounts, attendanceRows, marks] = await Promise.all([
            Student.countDocuments(courseFilter),
            User.countDocuments({ role: "teacher" }),
            Student.aggregate([
                { $group: { _id: "$course", students: { $sum: 1 } } },
                { $sort: { _id: 1 } }
            ]),
            Attendance.aggregate([
                ...(req.query.course ? [{ $match: { course: req.query.course } }] : []),
                { $group: { _id: { studentId: "$studentId", course: "$course" }, total: { $sum: 1 }, present: { $sum: { $cond: [{ $eq: ["$status", "present"] }, 1, 0] } } } },
                { $project: { _id: 0, studentId: "$_id.studentId", course: "$_id.course", total: 1, present: 1, percentage: { $round: [{ $multiply: [{ $divide: ["$present", "$total"] }, 100] }, 2] } } }
            ]),
            Marks.find(courseFilter).lean()
        ]);

        const studentsBelow75 = attendanceRows.filter((row) => row.percentage < 75).length;
        const gradeDistribution = marks.reduce((result, mark) => {
            const percentage = mark.maxMarks ? (mark.marks / mark.maxMarks) * 100 : 0;
            const grade = percentage >= 90 ? "A+" : percentage >= 80 ? "A" : percentage >= 70 ? "B" : percentage >= 60 ? "C" : percentage >= 40 ? "D" : "F";
            result[grade] = (result[grade] || 0) + 1;
            return result;
        }, {});
        const passing = marks.filter((mark) => mark.maxMarks && (mark.marks / mark.maxMarks) * 100 >= 40).length;

        res.json({
            reports: {
                totalStudents: studentCount,
                totalTeachers: teacherCount,
                courseCounts: courseCounts.map((row) => ({ course: row._id, students: row.students })),
                attendance: {
                    trackedStudents: attendanceRows.length,
                    below75: studentsBelow75,
                    averagePercentage: attendanceRows.length ? Number((attendanceRows.reduce((sum, row) => sum + row.percentage, 0) / attendanceRows.length).toFixed(2)) : 0
                },
                gradeDistribution,
                passFail: { pass: passing, fail: marks.length - passing },
                marksCount: marks.length
            }
        });
    } catch (error) {
        next(error);
    }
}

async function exportReport(req, res, next) {
    try {
        const type = req.query.type;
        const course = req.query.course;
        let rows = [];
        if (type === "attendance") {
            const filter = course ? { course } : {};
            const records = await Attendance.find(filter).lean();
            rows = records.map((record) => ({ studentId: record.studentId, course: record.course, date: record.date, status: record.status }));
        } else if (type === "marks") {
            const filter = course ? { course } : {};
            const records = await Marks.find(filter).lean();
            rows = records.map((record) => ({
                studentId: record.studentId,
                course: record.course,
                subject: record.subject,
                marks: record.marks,
                maxMarks: record.maxMarks,
                percentage: record.maxMarks ? Number(((record.marks / record.maxMarks) * 100).toFixed(2)) : 0
            }));
        } else {
            return res.status(400).json({ message: "type must be attendance or marks" });
        }
        res.json({ filename: `campusflow-${type}.csv`, csv: csv(rows) });
    } catch (error) {
        next(error);
    }
}

module.exports = { getReports, exportReport };
