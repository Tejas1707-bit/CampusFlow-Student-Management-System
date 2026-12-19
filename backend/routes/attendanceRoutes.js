const express = require("express");
const router = express.Router();

const auth = require("../middleware/authMiddleware");
const checkRole = require("../middleware/roleMiddleware");

const {
    getAttendance,
    createAttendance,
    getAttendanceSummary
} = require("../controllers/attendanceController");


// Get attendance percentage summary
router.get(
    "/summary",
    auth,
    checkRole(["admin", "teacher"]),
    getAttendanceSummary
);

// Get attendance records
router.get(
    "/",
    auth,
    checkRole(["admin", "teacher"]),
    getAttendance
);

// Create attendance record
router.post(
    "/",
    auth,
    checkRole(["admin", "teacher"]),
    createAttendance
);

module.exports = router;