const mongoose = require("mongoose");

async function connectDB() {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB successfully connected");
    console.log("Database name:", mongoose.connection.name);
    console.log("MongoDB host:", mongoose.connection.host);
}
module.exports=connectDB;