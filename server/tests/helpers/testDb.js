const path = require("path");
const mongoose = require("mongoose");

require("dotenv").config({ path: path.join(__dirname, "..", "..", ".env"), quiet: true });
require("../../src/models/Lane");
require("../../src/models/Booking");

const DEFAULT_TEST_URI = "mongodb://127.0.0.1:27017/bowling-app-test";

async function connect() {
  const uri = process.env.MONGO_URI_TEST || DEFAULT_TEST_URI;

  // Tests wipe their database, so never let them touch the real one.
  if (process.env.MONGO_URI && uri === process.env.MONGO_URI) {
    throw new Error("MONGO_URI_TEST must point to a different database than MONGO_URI");
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

  if (!mongoose.connection.name.includes("test")) {
    await mongoose.disconnect();
    throw new Error(`Refusing to run tests against "${mongoose.connection.name}": its name must contain "test"`);
  }

  // Build indexes (e.g. the unique lane number) before any test relies on them.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

async function clear() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

// Empty the collections rather than dropDatabase: Atlas's standard read/write role can't drop databases.
// Always disconnect, even if cleanup fails, or the open connection keeps Jest from exiting.
async function disconnect() {
  try {
    if (mongoose.connection.readyState === 1) {
      await clear();
    }
  } finally {
    await mongoose.disconnect();
  }
}

module.exports = { connect, clear, disconnect };
