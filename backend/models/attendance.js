const mongoose=require("mongoose");

const attendanceSchema=new mongoose.Schema({
    studentId:{
        type:Number,
        required:true
    },
    course:{
        type:String,
        required:true,
        trim:true
    },
    date:{
        type:String,
        required:true,
        match:/^\d{4}-\d{2}-\d{2}$/
    },
    status:{
        type:String,
        required:true,
        enum:['present', 'absent']
    },
    createdBy:{
        type:String,
    },
},
{
    timestamps:true

}
);

attendanceSchema.index(
    { studentId: 1, course: 1, date: 1 },
    {unique: true}
);

module.exports=mongoose.model('Attendance', attendanceSchema);