const mongoose = require("mongoose");

const StudentSchema=new mongoose.Schema({
    id:{
        type:Number,
        required:true
    },
    name:{
        type:String,
        required:true
    },
    age:{
        type:Number,
        required:true,
        min:1
    },
    course:{
        type:String,
        required:true
    }
});

const Student=mongoose.model("Student",StudentSchema);

module.exports=Student;