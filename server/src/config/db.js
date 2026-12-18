const mongoose = require("mongoose");

// The database name is the last part of the URI: mongodb://127.0.0.1:27017/bowling-app
async function connectDB(uri) {
  if (!uri) {
    throw new Error("MONGO_URI is not set. Copy server/.env.example to server/.env.");
  }
  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
}

module.exports = connectDB;
