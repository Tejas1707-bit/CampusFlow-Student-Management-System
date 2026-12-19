
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const authRouter = require("./routes/authRoutes.js");
const marksRouter = require("./routes/marksRoutes");
const studentRouter = require("./routes/studentRoutes.js");
const attendanceRouter = require("./routes/attendanceRoutes");
const timetableRouter = require("./routes/timetableRoutes");
const reportsRouter = require("./routes/reportsRoutes");

const connectDB = require("./config/db.js");

const app = express();

// Middleware
const allowedOrigins = (
    process.env.CORS_ORIGINS ||
    "http://localhost:5173"
)
    .split(",")
    .map(value => value.trim())
    .filter(Boolean);

app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("CORS origin not allowed"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());


app.use("/marks", marksRouter);

app.use("/auth", authRouter);

// Student API routes
app.use("/students", studentRouter);

//student attendance routes
app.use("/attendance", attendanceRouter);
app.use("/timetable", timetableRouter);
app.use("/reports", reportsRouter);

// Custom middleware
function checkRequest(req, res, next) {
    console.log("Request received");
    next();
}

function checkAdmin(req, res, next) {
    const role = req.query.role;

    if (role === "admin") {
        console.log("Access granted");
        next();
    } else {
        res.status(403).send("Access Denied");
    }
}

// Other routes
app.get("/about", checkRequest, checkAdmin, (req, res) => {
    res.json({
        message: "Welcome to the about page"
    });
});

app.get("/contact", (req, res) => {
    res.send("<h1>Contact Page:</h1>");
});

// Serve React production build
const frontendPath = path.join(__dirname, "../frontend/dist");

app.use(express.static(frontendPath));

// React frontend fallback
app.get(/.*/, (req, res, next) => {
    if (req.path.startsWith("/students") || req.path.startsWith("/attendance") ||
        req.path.startsWith("/marks") || req.path.startsWith("/timetable") ||
    req.path.startsWith("/reports") || req.path.startsWith("/auth")) {
        return res.status(404).json({ message: "API route not found" });
    }
    return res.sendFile(path.join(frontendPath, "index.html"));
});

// 404 middleware
app.use((req, res) => {
    res.status(404).json({
        message: "Route not found"
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.log("ERROR:", err.message);
    

    if (err.name === "ValidationError") {
        err.status = 400;
    }
    const statusCode = err.status || 500;
    res.status(statusCode).json({
        message: "Something went wrong , Internal Server Error",
        error: err.message
    });
});

// Database and server
async function startServer() {
    try {
        await connectDB();

        const PORT = process.env.PORT || 3000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start server:", error.message);
        process.exit(1);
    }
}


startServer();
