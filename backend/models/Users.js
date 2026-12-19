const mongoose=require("mongoose");

const userSchema=new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            unique: true,
            trim:true
        },
        password: {
            type: String,
            required: true
        },
        role: {
            type: String,
            enum:["admin","student","teacher"],
            required: true
        },
        studentId: {
            type: Number,
            min: 1
        },
        name: {
            type: String,
            trim: true,
            default: ""
        },
        email: {
            type: String,
            trim: true,
            lowercase: true,
            default: ""
        },
        courses: {
            type: [String],
            default: []
        },
        subjects: {
            type: [String],
            default: []
        },
        active: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

module.exports=mongoose.model("User",userSchema);
