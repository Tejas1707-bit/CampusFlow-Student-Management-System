const fs = require("fs");

const Student=require("../models/studentModel");

//get all students
async function getAllStudents(req,res,next){
    try{
    const students=await Student.find();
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

