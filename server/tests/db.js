// Test database setup.
// - Default: spins up an in-memory MongoDB (mongodb-memory-server) so tests never touch real data.
//   The first run downloads a MongoDB binary, so it needs internet access.
// - Alternative: set TEST_MONGO_URI to use an existing MongoDB (e.g. mongodb://127.0.0.1:27017/placement-test).
//   Use a throwaway database: collections are emptied after every test.
const mongoose = require('mongoose');

let mongod;

beforeAll(async () => {
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
  }
  await mongoose.connect(uri);
});

afterEach(async () => {
  const { collections } = mongoose.connection;
  for (const name of Object.keys(collections)) {
    await collections[name].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});
