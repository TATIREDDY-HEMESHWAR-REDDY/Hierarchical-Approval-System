// Runs the API against a throwaway in-memory MongoDB with demo users.
// No MongoDB install needed. Data is lost when the process stops.
// Usage: npm run demo
require("dotenv").config();
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

(async () => {
  const mongo = await MongoMemoryServer.create();
  process.env.JWT_SECRET = process.env.JWT_SECRET || "local-demo-secret-change-me";
  await mongoose.connect(mongo.getUri());
  await require("./seed").seed();

  const app = require("../app");
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Demo API running on http://localhost:${PORT} (in-memory database)`);
    console.log(`Log in with any demo email above, password: ${process.env.SEED_PASSWORD || "Demo@12345"}`);
  });

  const stop = async () => {
    await mongoose.disconnect();
    await mongo.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
})();
