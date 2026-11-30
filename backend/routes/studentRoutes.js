const jwt = require("jsonwebtoken");
const express=require("express");
const router=express.Router();
const auth=require("../middleware/authMiddleware.js");

const validateStudent=require("../middleware/studentValidation.js")
const{getAllStudents,getStudentsId,createStudent,updateStudent,deleteStudent}=require("../controllers/studentController");

//post login for authentication
router.post("/login",(req,res)=>{
    const username=req.body.username;
    const password=req.body.password;

    if (username===process.env.ADMIN_USERNAME && password===process.env.ADMIN_PASSWORD){
        const token=jwt.sign(
            {username:username},
            process.env.JWT_SECRET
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
router.get("/:id",auth,getStudentsId);

//GET all students
router.get("/",auth,getAllStudents);

//POST student create
router.post("/",auth,validateStudent,createStudent);

//put updating record
router.put("/:id",auth,validateStudent,updateStudent);

//delete a id
router.delete("/:id",auth,deleteStudent);

module.exports = router;