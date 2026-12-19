const fs = require("fs");

const Student=require("../models/studentModel");
const User = require("../models/Users");
const Attendance = require("../models/attendance");
const Marks = require("../models/marks");
const Timetable = require("../models/timetable");

//get all students
async function getAllStudents(req,res,next){
    try{
    const students=await Student.find();
    console.log("Authenticated user:", req.user);
    res.json(students);
    }
    catch(err){
            next(err);
        }
    } 

//get students by id
async function getStudentsId(req,res,next){
    try{
    const id=Number(req.params.id);
    if(isNaN(id)){
        return res.status(400).json({
            message:"Please provide a valid student ID"
        });
    }
    const student=await Student.findOne({id:id});

    if(!student){
        return res.status(404).json({
            message: "Student not found"
        });
    }
    res.json(student);
}
catch(err){
    next(err);
}
}

//save students
async function saveStudents(students){
    await fs.promises.writeFile("data/student.json",JSON.stringify(students,null,2));
}

//create student
async function createStudent(req,res){

    const lastStudent = await Student.findOne({id:{$exists:true}}).sort({id:-1});
    const id=lastStudent ? lastStudent.id+1:1;

    const{name,age,course}=req.body;

    const student=await Student.create({
        id,name,age,course
    });

    return res.status(201).json({
        message:"Student created successfully",
        student:student
    });
}

//update student
async function updateStudent(req,res,next){
    try{
    console.log("Update route ID:", req.params.id);
    const id=Number(req.params.id);
    if(isNaN(id)){
        return res.status(400).json({
            message:"Please provide a valid student ID"
        });
    }
    const student= await Student.findOne({id:id});
    if(!student){
        const error=new Error("Student not found");
        error.status=404;
        return next(error);
    }

    const{name,age,course}=req.body

    student.name=name;
    student.age=age;
    student.course=course;

    await student.save();

    return res.status(200).json({
        message:"Student data updated",
        student:student
    });
    }
    catch(err){
        next(err);
    }
}
//delete student
async function deleteStudent(req,res,next){
    try{
    const id=Number(req.params.id);
    if (isNaN(id)) {
    return res.status(400).json({
        message: "Please provide a valid student ID"
    });
}
    const student = await Student.findOne({id:id});

    if(!student){
        return res.status(404).json({
            message:"Student not found"
        });
    }

        await student.deleteOne();

        return res.json({
            message:"Student deleted successfully"
        });
    }
    catch(err){
        next(err);
    }
    }

module.exports={
    getAllStudents,
    getStudentsId,
    createStudent,
    updateStudent,
    deleteStudent
};

async function getOwnDashboard(req, res, next) {
    try {
        const account = await User.findById(req.user.userId).select("studentId").lean();
        if (!account || account.studentId === undefined || account.studentId === null) {
            return res.status(403).json({ message: "Student account is not linked to a student record" });
        }
        const student = await Student.findOne({ id: account.studentId }).lean();
        if (!student) return res.status(404).json({ message: "Linked student record not found" });

        const [attendance, marks, timetable] = await Promise.all([
            Attendance.find({ studentId: account.studentId }).sort({ date: -1 }).lean(),
            Marks.find({ studentId: account.studentId }).lean(),
            Timetable.find({ course: student.course }).populate("teacher", "username").sort({ day: 1, startTime: 1 }).lean()
        ]);
        const present = attendance.filter((record) => record.status === "present").length;
        const percentage = attendance.length ? Number(((present / attendance.length) * 100).toFixed(2)) : 0;
        const results = marks.map((mark) => {
            const resultPercentage = mark.maxMarks ? (mark.marks / mark.maxMarks) * 100 : 0;
            const grade = resultPercentage >= 90 ? "A+" : resultPercentage >= 80 ? "A" : resultPercentage >= 70 ? "B" : resultPercentage >= 60 ? "C" : resultPercentage >= 40 ? "D" : "F";
            return { ...mark, percentage: Number(resultPercentage.toFixed(2)), grade };
        });
        res.json({ student, attendance: { records: attendance, percentage, warning: attendance.length > 0 && percentage < 75 }, marks: results, timetable });
    } catch (error) {
        next(error);
    }
}

module.exports.getOwnDashboard = getOwnDashboard;

