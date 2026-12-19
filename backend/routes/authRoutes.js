
const express = require("express");
const router = express.Router();

const {
    registerUser,
    publicRegisterUser,
    loginUser,
    getRegistrationRequests,
    decideRegistrationRequest,
    getTeachers,
    updateTeacher,
    deleteTeacher,
    getAccount,
    updateAccount,
    getAccounts,
    setAccountActive
} = require("../controllers/authController");

const auth = require("../middleware/authMiddleware");
const checkRole = require("../middleware/roleMiddleware");

// Login user
router.post("/login", loginUser);
router.post("/register/public", publicRegisterUser);
router.get("/account", auth, getAccount);
router.put("/account", auth, updateAccount);

// Register user (admin only)
router.post("/register", auth, checkRole(["admin"]), registerUser);
router.get("/teachers", auth, checkRole(["admin"]), getTeachers);
router.put("/teachers/:id", auth, checkRole(["admin"]), updateTeacher);
router.delete("/teachers/:id", auth, checkRole(["admin"]), deleteTeacher);
router.get("/accounts", auth, checkRole(["admin"]), getAccounts);
router.patch("/accounts/:id/status", auth, checkRole(["admin"]), setAccountActive);
router.get("/registration-requests", auth, checkRole(["admin"]), getRegistrationRequests);
router.post("/registration-requests/:id/:action", auth, checkRole(["admin"]), decideRegistrationRequest);

module.exports = router;
