const Timetable = require("../models/timetable");
const User = require("../models/Users");
const Student = require("../models/studentModel");

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function timeToMinutes(value) {
    const [hours, minutes] = value.split(":").map(Number);
    return hours * 60 + minutes;
}

async function findConflict(data, excludeId) {
    const query = {
        day: data.day,
        startTime: { $lt: data.endTime },
        endTime: { $gt: data.startTime }
    };
    if (excludeId) query._id = { $ne: excludeId };
    const candidates = await Timetable.find(query).lean();

    return candidates.find((entry) =>
        String(entry.teacher) === String(data.teacher) ||
        entry.room.toLowerCase() === data.room.toLowerCase() ||
        entry.course.toLowerCase() === data.course.toLowerCase()
    );
}

function validatePayload(body) {
    const required = ["course", "subject", "teacher", "day", "startTime", "endTime", "room"];
    if (required.some((field) => body[field] === undefined || String(body[field]).trim() === "")) {
        return "Course, subject, teacher, day, start time, end time and room are required";
    }
    if (!DAYS.includes(body.day)) return "Invalid day";
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(body.startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(body.endTime)) {
        return "Times must use HH:MM format";
    }
    if (timeToMinutes(body.startTime) >= timeToMinutes(body.endTime)) {
        return "End time must be after start time";
    }
    return null;
}

async function getTimetable(req, res, next) {
    try {
        const filter = {};
        if (req.query.course) filter.course = req.query.course;
        if (req.query.day) filter.day = req.query.day;
        if (req.query.teacher) filter.teacher = req.query.teacher;

        if (req.user.role === "teacher") {
            filter.teacher = req.user.userId;
        } else if (req.user.role === "student") {
            const account = await User.findById(req.user.userId).select("studentId").lean();
            if (!account || account.studentId === undefined || account.studentId === null) {
                return res.status(403).json({ message: "Student account is not linked to a student record" });
            }
            const student = await Student.findOne({ id: account.studentId }).lean();
            if (!student) return res.status(404).json({ message: "Linked student record not found" });
            filter.course = student.course;
        }

        const entries = await Timetable.find(filter)
            .populate("teacher", "username")
            .sort({ day: 1, startTime: 1 });
        res.json({ timetable: entries });
    } catch (error) {
        next(error);
    }
}

async function createTimetable(req, res, next) {
    try {
        const errorMessage = validatePayload(req.body);
        if (errorMessage) return res.status(400).json({ message: errorMessage });

        const data = {
            course: req.body.course.trim(),
            subject: req.body.subject.trim(),
            teacher: req.body.teacher,
            day: req.body.day,
            startTime: req.body.startTime,
            endTime: req.body.endTime,
            room: req.body.room.trim(),
            academicSession: req.body.academicSession?.trim() || ""
        };
        const teacher = await User.findOne({ _id: data.teacher, role: "teacher" }).lean();
        if (!teacher) return res.status(400).json({ message: "Invalid teacher" });

        const conflict = await findConflict(data);
        if (conflict) return res.status(409).json({ message: "Schedule conflicts with another timetable entry" });

        const entry = await Timetable.create(data);
        await entry.populate("teacher", "username");
        res.status(201).json({ message: "Timetable entry created", timetable: entry });
    } catch (error) {
        next(error);
    }
}

async function updateTimetable(req, res, next) {
    try {
        const errorMessage = validatePayload(req.body);
        if (errorMessage) return res.status(400).json({ message: errorMessage });
        const existing = await Timetable.findById(req.params.id);
        if (!existing) return res.status(404).json({ message: "Timetable entry not found" });

        const teacher = await User.findOne({ _id: req.body.teacher, role: "teacher" }).lean();
        if (!teacher) return res.status(400).json({ message: "Invalid teacher" });

        const data = {
            course: req.body.course.trim(),
            subject: req.body.subject.trim(),
            teacher: req.body.teacher,
            day: req.body.day,
            startTime: req.body.startTime,
            endTime: req.body.endTime,
            room: req.body.room.trim(),
            academicSession: req.body.academicSession?.trim() || ""
        };
        const conflict = await findConflict(data, existing._id);
        if (conflict) return res.status(409).json({ message: "Schedule conflicts with another timetable entry" });

        Object.assign(existing, data);
        await existing.save();
        await existing.populate("teacher", "username");
        res.json({ message: "Timetable entry updated", timetable: existing });
    } catch (error) {
        next(error);
    }
}

async function deleteTimetable(req, res, next) {
    try {
        const entry = await Timetable.findById(req.params.id);
        if (!entry) return res.status(404).json({ message: "Timetable entry not found" });
        await entry.deleteOne();
        res.json({ message: "Timetable entry deleted" });
    } catch (error) {
        next(error);
    }
}

module.exports = { getTimetable, createTimetable, updateTimetable, deleteTimetable };
