const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const checkRole = require("../middleware/roleMiddleware");
const { getReports, exportReport } = require("../controllers/reportsController");

router.get("/", auth, checkRole(["admin"]), getReports);
router.get("/export", auth, checkRole(["admin"]), exportReport);

module.exports = router;
