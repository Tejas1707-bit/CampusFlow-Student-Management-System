function studentValidation(req, res, next) {
    const{name,age,course}=req.body;

    if(!name||!age||!course){
        const error=new Error("All students detail must be filled");
        error.status=400;
        return next(error);
    }
    if (typeof name!=="string"||name.trim()===""){
        const error=new Error("Invalid student name");
        error.status=400;
        return next(error);
    }
    if (typeof course!=="string"||course.trim()===""){
        const error=new Error("Invalid student course");
        error.status=400;
        return next(error);
    }

    const studentAge=Number(age);
    if (!Number.isInteger(studentAge)||studentAge<1){
        const error=new Error("Invalid student age");
        error.status=400;
        return next(error);
    }
    req.body.name=name.trim();
    req.body.course=course.trim();
    req.body.age=studentAge;
    next();
}

module.exports = studentValidation;