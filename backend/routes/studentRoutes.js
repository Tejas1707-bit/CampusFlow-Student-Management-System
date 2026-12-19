const jwt = require("jsonwebtoken");
const express=require("express");
const router=express.Router();
const auth=require("../middleware/authMiddleware.js");

const validateStudent=require("../middleware/studentValidation.js")
const checkRole=require("../middleware/roleMiddleware.js");
const{getAllStudents,getStudentsId,createStudent,updateStudent,deleteStudent,getOwnDashboard}=require("../controllers/studentController");

router.get("/me/dashboard", auth, checkRole(["student"]), getOwnDashboard);

//post login for authentication
router.post("/login",(req,res)=>{
    const username=req.body.username;
    const password=req.body.password;

    if (username===process.env.ADMIN_USERNAME && password===process.env.ADMIN_PASSWORD){
        const token=jwt.sign(
            {
            username:username,
            role:"admin"
    },
        process.env.JWT_SECRET,
        {
            expiresIn:"1h"
        }

    );
        res.json({
            message:"Login successful",
            token:token
        });
    }
    else{
    return res.status(401).json({
        message:"Invalid username and password"
    });
    }
});

//search value by query
router.get("/search", (req, res) => {
    const name=req.query.name;
    const age=req.query.age;
    const course=req.query.course;
    res.send(`
        Name:${name}
        Age:${age}
        course:${course}
`    );
});

//get student id and course id
router.get("/:studentID/courses/:courseID",(req, res) => {
    const studentID = Number(req.params.studentID);
    const courseID = Number(req.params.courseID);
    res.send(`<h1>Student ID:${studentID}</h1>
        <h1>Course ID:${courseID}</h1>`
    );
});

//GET about
router.get("/about",(req,res)=>{
    res.send("Student department");
});

//GET id of student and details
router.get("/:id",auth,checkRole(["admin","teacher"]),getStudentsId);

//GET all students
router.get("/",auth,checkRole(["admin","teacher"]),getAllStudents);

//POST student create
router.post("/",auth,checkRole(["admin"]),validateStudent,createStudent);

//put updating record
router.put("/:id",auth,checkRole(["admin"]),validateStudent,updateStudent);

//delete a id
router.delete("/:id",auth,checkRole(["admin"]),deleteStudent);

module.exports = router;