
const User = require("../models/Users");
const Student = require("../models/studentModel");
const RegistrationRequest = require("../models/registrationRequest");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

async function createRegisteredUser(req, res) {
    try {
        const { username, password, role, name, email, courses, subjects, studentId } = req.body;

        if (!username || !password || !role) {
            return res.status(400).json({
                message: "Please provide all required details"
            });
        }

        if (!["teacher", "student"].includes(role)) {
            return res.status(400).json({
                message: "Invalid role. Only teacher and student can register."
            });
        }

        if (String(password).length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters" });
        }

        const cleanUsername = String(username).trim();
        if (!cleanUsername) return res.status(400).json({ message: "Username is required" });

        const existingUser = await User.findOne({ username: { $regex: `^${cleanUsername.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } });

        if (existingUser) {
            return res.status(409).json({
                message: "Username already exists"
            });
        }

        let numericStudentId;
        if (role === "student") {
            numericStudentId = Number(studentId);
            if (!Number.isInteger(numericStudentId) || numericStudentId < 1) {
                return res.status(400).json({ message: "A valid numeric student ID is required" });
            }
            const student = await Student.findOne({ id: numericStudentId });
            if (!student) return res.status(400).json({ message: "No student record exists for that numeric student ID" });
            const alreadyLinked = await User.findOne({ role: "student", studentId: numericStudentId });
            if (alreadyLinked) return res.status(409).json({ message: "That student record is already linked to an account" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            username: cleanUsername,
            password: hashedPassword,
            role,
            name: name || "",
            email: email || "",
            courses: Array.isArray(courses) ? courses : [],
            subjects: Array.isArray(subjects) ? subjects : [],
            active: true,
            ...(role === "student" ? { studentId: numericStudentId } : {})
        });

        return res.status(201).json({
            message: "User registered successfully",
            user: {
                id: user._id,
                username: user.username,
                role: user.role,
                name: user.name,
                email: user.email,
                courses: user.courses,
                subjects: user.subjects,
                studentId: user.studentId,
                active: user.active
            }
        });

    } catch (err) {
        if (err.code === 11000) return res.status(409).json({ message: "Username already exists" });
        return res.status(500).json({
            message: err.message || "Internal server error"
        });
    }
}

// Admin creates teacher/student accounts through the protected route.
const registerUser = async (req, res) => createRegisteredUser(req, res);

// Public signup creates a pending request only. It never creates a login account.
const publicRegisterUser = async (req, res, next) => {
    try {
        const { name, username, email, password, role, studentId } = req.body;
        if (!name?.trim() || !username?.trim() || !email?.trim() || !password || !role) {
            return res.status(400).json({ message: "Name, username, email, password and account type are required" });
        }
        if (!["teacher", "student"].includes(role)) {
            return res.status(403).json({ message: "Public admin registration is not allowed" });
        }
        if (String(password).length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters" });
        }
        const cleanUsername = String(username).trim();
        const usernameLower = cleanUsername.toLowerCase();
        const cleanEmail = String(email).trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({ message: "A valid email address is required" });
        }

        const existingUser = await User.findOne({ username: { $regex: `^${cleanUsername.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } });
        if (existingUser) return res.status(409).json({ message: "Username already exists" });

        const activeRequest = await RegistrationRequest.findOne({
            usernameLower,
            status: { $in: ["pending", "approved"] }
        });
        if (activeRequest) return res.status(409).json({ message: "A registration request or account already exists for this username" });

        let numericStudentId;
        if (role === "student") {
            numericStudentId = Number(studentId);
            if (!Number.isInteger(numericStudentId) || numericStudentId < 1) {
                return res.status(400).json({ message: "A valid numeric student ID is required" });
            }
            const student = await Student.findOne({ id: numericStudentId });
            if (!student) return res.status(400).json({ message: "No student record exists for that numeric student ID" });
            const linkedUser = await User.findOne({ role: "student", studentId: numericStudentId });
            if (linkedUser) return res.status(409).json({ message: "That student record is already linked to an account" });
            const linkedRequest = await RegistrationRequest.findOne({ role: "student", studentId: numericStudentId, status: { $in: ["pending", "approved"] } });
            if (linkedRequest) return res.status(409).json({ message: "That student record already has a pending or approved registration request" });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        await RegistrationRequest.create({
            name: name.trim(),
            username: cleanUsername,
            usernameLower,
            email: cleanEmail,
            passwordHash,
            role,
            ...(role === "student" ? { studentId: numericStudentId } : {})
        });
        return res.status(201).json({
            message: "Your registration request has been submitted successfully. Please wait for Admin approval before signing in."
        });
    } catch (error) {
        next(error);
    }
};

// Login user
const loginUser = async (req, res) => {
    try {
        const { username, password } = req.body;

        const user = await User.findOne({ username });

        if (!user) {
            const cleanUsername = String(username || "").trim().toLowerCase();
            if (cleanUsername) {
                const request = await RegistrationRequest.findOne({ usernameLower: cleanUsername }).sort({ createdAt: -1 });
                if (request?.status === "pending") {
                    return res.status(403).json({ message: "Your registration request is pending Admin approval" });
                }
                if (request?.status === "rejected") {
                    return res.status(403).json({ message: "Your registration request was rejected" });
                }
            }
            return res.status(401).json({
                message: "Invalid username or password"
            });
        }

        if (user.active === false) {
            return res.status(403).json({ message: "This account has been deactivated" });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid username or password"
            });
        }

        const token = jwt.sign(
            {
                userId: user._id,
                username: user.username,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        return res.json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                username: user.username,
                role: user.role,
                studentId: user.studentId
            }
        });

    } catch (err) {
    console.error("REGISTER ERROR:", err);

    return res.status(500).json({
        message: "Internal server error",
        error: err.message
    });
}
};

const getRegistrationRequests = async (req, res, next) => {
try {
    const filter = {};
    if (["pending", "approved", "rejected"].includes(req.query.status)) filter.status = req.query.status;
    const requests = await RegistrationRequest.find(filter)
        .select("-passwordHash")
        .sort({ createdAt: -1 })
        .lean();
    res.json({ requests });
} catch (error) {
    next(error);
}
};

const decideRegistrationRequest = async (req, res, next) => {
try {
    const action = req.params.action;
    if (!["approve", "reject"].includes(action)) return res.status(400).json({ message: "Invalid registration action" });
    const request = await RegistrationRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Registration request not found" });
    if (request.status !== "pending") return res.status(409).json({ message: "Registration request has already been decided" });

    if (action === "reject") {
        request.status = "rejected";
        request.decidedBy = req.user.userId;
        request.decidedAt = new Date();
        await request.save();
        return res.json({ message: "Registration request rejected", request: { id: request._id, status: request.status } });
    }

    const existingUser = await User.findOne({ username: { $regex: `^${request.username.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } });
    if (existingUser) return res.status(409).json({ message: "An account with this username already exists" });

    let studentId;
    if (request.role === "student") {
        studentId = request.studentId;
        const student = await Student.findOne({ id: studentId });
        if (!student) return res.status(400).json({ message: "Linked student record no longer exists" });
        const linkedUser = await User.findOne({ role: "student", studentId });
        if (linkedUser) return res.status(409).json({ message: "Student record is already linked to an account" });
    }

    let user;
    try {
        user = await User.create({
            username: request.username,
            password: request.passwordHash,
            role: request.role,
            name: request.name,
            email: request.email,
            active: true,
            ...(request.role === "student" ? { studentId } : {})
        });
        const approvedRequest = await RegistrationRequest.findOneAndUpdate(
            { _id: request._id, status: "pending" },
            {
                $set: {
                    status: "approved",
                    approvedUserId: user._id,
                    decidedBy: req.user.userId,
                    decidedAt: new Date()
                }
            },
            { new: true }
        );
        if (!approvedRequest) {
            await User.deleteOne({ _id: user._id });
            return res.status(409).json({ message: "Registration request has already been decided" });
        }
        res.json({ message: "Registration request approved", request: { id: request._id, status: "approved" } });
    } catch (approvalError) {
        if (user?._id) await User.deleteOne({ _id: user._id });
        throw approvalError;
    }
} catch (error) {
    next(error);
}
};

const getAccounts = async (req, res, next) => {
    try {
        const accounts = await User.find({ role: { $in: ["teacher", "student"] } })
            .select("_id username role name email courses subjects studentId active")
            .sort({ role: 1, username: 1 })
            .lean();
        res.json({ accounts });
    } catch (error) {
        next(error);
    }
};

const setAccountActive = async (req, res, next) => {
    try {
        if (typeof req.body.active !== "boolean") return res.status(400).json({ message: "active must be a boolean" });
        const account = await User.findOne({ _id: req.params.id, role: { $in: ["teacher", "student"] } });
        if (!account) return res.status(404).json({ message: "Account not found" });
        account.active = req.body.active;
        await account.save();
        res.json({
            message: `Account ${account.active ? "activated" : "deactivated"}`,
            account: {
                id: account._id,
                username: account.username,
                role: account.role,
                studentId: account.studentId,
                active: account.active
            }
        });
    } catch (error) {
        next(error);
    }
};

const getTeachers = async (req, res, next) => {
    try {
        const teachers = await User.find({ role: "teacher" })
            .select("_id username role name email courses subjects")
            .sort({ username: 1 })
            .lean();
        res.json({ teachers });
    } catch (error) {
        next(error);
    }
};

const updateTeacher = async (req, res, next) => {
    try {
        const teacher = await User.findOne({ _id: req.params.id, role: "teacher" });
        if (!teacher) return res.status(404).json({ message: "Teacher not found" });
        ["name", "email", "courses", "subjects"].forEach((field) => {
            if (req.body[field] !== undefined) teacher[field] = req.body[field];
        });
        if (req.body.username) teacher.username = req.body.username.trim();
        await teacher.save();
        res.json({
            message: "Teacher updated",
            teacher: {
                id: teacher._id,
                username: teacher.username,
                name: teacher.name,
                email: teacher.email,
                courses: teacher.courses,
                subjects: teacher.subjects,
                role: teacher.role
            }
        });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: "Username already exists" });
        next(error);
    }
};

const deleteTeacher = async (req, res, next) => {
    try {
        const Timetable = require("../models/timetable");
        const assigned = await Timetable.exists({ teacher: req.params.id });
        if (assigned) return res.status(409).json({ message: "Teacher cannot be deleted while timetable entries are assigned" });
        const teacher = await User.findOneAndDelete({ _id: req.params.id, role: "teacher" });
        if (!teacher) return res.status(404).json({ message: "Teacher not found" });
        res.json({ message: "Teacher deleted" });
    } catch (error) {
        next(error);
    }
};

const getAccount = async (req, res, next) => {
    try {
        if (!req.user.userId) return res.status(400).json({ message: "This session is not linked to a database account" });
        const user = await User.findById(req.user.userId).select("-password").lean();
        if (!user) return res.status(404).json({ message: "Account not found" });
        res.json({ account: user });
    } catch (error) {
        next(error);
    }
};

const updateAccount = async (req, res, next) => {
    try {
        if (!req.user.userId) return res.status(400).json({ message: "This session is not linked to a database account" });
        const user = await User.findById(req.user.userId);
        if (!user) return res.status(404).json({ message: "Account not found" });
        if (req.body.username) {
            user.username = req.body.username.trim();
        }
        if (req.body.currentPassword && req.body.newPassword) {
            const matches = await bcrypt.compare(req.body.currentPassword, user.password);
            if (!matches) return res.status(400).json({ message: "Current password is incorrect" });
            if (String(req.body.newPassword).length < 6) return res.status(400).json({ message: "New password must be at least 6 characters" });
            user.password = await bcrypt.hash(req.body.newPassword, 10);
        } else if (req.body.newPassword || req.body.currentPassword) {
            return res.status(400).json({ message: "Both current and new password are required" });
        }
        await user.save();
        res.json({ message: "Account updated", account: { id: user._id, username: user.username, role: user.role } });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: "Username already exists" });
        next(error);
    }
};

module.exports = { registerUser, publicRegisterUser, loginUser, getRegistrationRequests, decideRegistrationRequest, getTeachers, updateTeacher, deleteTeacher, getAccount, updateAccount, getAccounts, setAccountActive };
