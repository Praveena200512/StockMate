
const mongoose = require("mongoose");
const os = require("os");
const path = require("path");
const { MongoMemoryReplSet } = require("mongodb-memory-server");

let mongoServer;

const connectTestDB = async () => {
  console.log("TEST DB: Creating MongoDB replica set");

  mongoServer = await MongoMemoryReplSet.create({
    binary: {
      version: "7.0.14",
      downloadDir: path.join(
        os.tmpdir(),
        "stockmate-mongodb-binaries-clean"
      ),
    },
    replSet: {
      count: 1,
      dbName: "stockmate_test",
    },
  });

  console.log("TEST DB: Connecting...");

  await mongoose.connect(mongoServer.getUri(), {
    serverSelectionTimeoutMS: 10000,
    runtimeAdapters: {
      os,
    },
  });

  console.log("TEST DB: Connected successfully");
};

const disconnectTestDB = async () => {
  await mongoose.disconnect();

  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
};

module.exports = {
  connectTestDB,
  disconnectTestDB,
};
