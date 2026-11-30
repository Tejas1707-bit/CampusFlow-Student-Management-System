function studentValidation(req, res, next) {
    const{name,age,course}=req.body;

    if(!name||!age||!course){
        const error=new Error("All students detail must be filled");
        error.status=400;
        return next(error);
    }

    next();
}

module.exports = studentValidation;