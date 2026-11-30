const jwt = require("jsonwebtoken");
//using token for authorization
function authMiddleware(req, res, next) {
   const authHeader = req.headers.authorization;
    if(!authHeader){
        return res.status(401).json({
        message: "AuthHeader is not present"
    });
   }
   const token=authHeader.split(" ")[1];
   try{
   jwt.verify(token,process.env.JWT_SECRET);
   next();
   }
   catch(err){
        return res.status(401).json({
            message: "Invalid token"
        });
   }

}

module.exports=authMiddleware;