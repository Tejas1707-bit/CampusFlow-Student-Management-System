
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const studentRouter = require("./routes/studentRoutes.js");
const connectDB = require("./config/db.js");

const app = express();

// Middleware
app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

// Student API routes
app.use("/students", studentRouter);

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
    if (req.path.startsWith("/students")) {
        return next();
    }

    res.sendFile(path.join(frontendPath, "index.html"));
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

    res.status(err.status || 500).json({
        message: "Something went wrong",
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
