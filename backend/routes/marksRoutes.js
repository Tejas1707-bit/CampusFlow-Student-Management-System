
const express = require("express");
const router = express.Router();

const auth = require("../middleware/authMiddleware");
const checkRole = require("../middleware/roleMiddleware");

const {
    getMarks,
    createMarks
} = require("../controllers/marksController");

// Get marks
router.get(
    "/",
    auth,
    checkRole(["admin", "teacher"]),
    getMarks
);

// Record marks
router.post(
    "/",
    auth,
    checkRole(["admin", "teacher"]),
    createMarks
);

module.exports = router;
