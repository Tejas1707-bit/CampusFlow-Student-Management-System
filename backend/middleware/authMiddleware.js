const jwt = require("jsonwebtoken");
//using token for authorization
function authMiddleware(req, res, next) {
   const authHeader = req.headers.authorization;
    if(!authHeader || !authHeader.startsWith("Bearer ")){
        return res.status(401).json({
        message: "AuthHeader is not present"
    });
   }
   const token=authHeader.split(" ")[1];
   if(!token){
        return res.status(401).json({
            message: "Token is not present"
        });
   }
   try{
   const decoded=jwt.verify(token,process.env.JWT_SECRET);
   
   req.user=decoded;

   next();
   }
   catch(err){
    if(err.name==="TokenExpiredError"){
        return res.status(401).json({
            message: "Token has expired.Please login agian."
        });
    }
   else if(err.name==="JsonWebTokenError"){
        return res.status(401).json({
            message: "Invalid or malformed token."
        });
    }
   return res.status(401).json({
    message: "Invalid token"
   });
   }
}

module.exports=authMiddleware;