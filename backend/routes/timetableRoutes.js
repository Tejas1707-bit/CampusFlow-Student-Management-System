const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const checkRole = require("../middleware/roleMiddleware");
const {
    getTimetable,
    createTimetable,
    updateTimetable,
    deleteTimetable
} = require("../controllers/timetableController");

router.get("/", auth, checkRole(["admin", "teacher", "student"]), getTimetable);
router.post("/", auth, checkRole(["admin"]), createTimetable);
router.put("/:id", auth, checkRole(["admin"]), updateTimetable);
router.delete("/:id", auth, checkRole(["admin"]), deleteTimetable);

module.exports = router;
