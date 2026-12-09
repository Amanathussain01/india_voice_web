import { MongoClient } from "mongodb";
import { legacyPermissions } from "../utils/permissions.js";

const COLLECTIONS = [
  "users",
  "posts",
  "grievances",
  "grievanceFeedback",
  "jobApplications",
  "brandingRequests",
  "mediaAssets",
  "youtubeVideos",
];
const META_KEYS = ["editorialTaxonomy", "settings"];

let client = null;
let mongoDb = null;
let cache = null;
let initialized = false;
let writeQueue = Promise.resolve();

function getMongoConfig() {
  return {
    uri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017",
    dbName: process.env.MONGODB_DB_NAME || "india_voice",
  };
}

function nextReporterId(db) {
  const lastId = (db.users || []).reduce((max, user) => {
    const match = user.role === "reporter" ? /^IVR-(\d+)$/.exec(user.reporterId || "") : null;
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `IVR-${String(lastId + 1).padStart(4, "0")}`;
}

function normalizeAndMigrateDb(db) {
  let changed = false;
  if (!Array.isArray(db.users)) {
    db.users = [];
    changed = true;
  }

  for (const user of db.users) {
    if (user.role === "reporter" && ["public-contributor", "public-user"].includes(user.accountType) && user.reporterId) {
      delete user.reporterId;
      changed = true;
    } else if (user.role === "reporter" && !["public-contributor", "public-user"].includes(user.accountType) && !user.reporterId) {
      user.reporterId = nextReporterId(db);
      changed = true;
    }

    const accountType =
      user.role === "full-admin" ||
      user.role === "read-only-admin" ||
      (user.role === "reporter" && user.accountType !== "public-contributor" && user.accountType !== "public-user")
        ? "internal-team"
        : "public-user";

    if (user.accountType !== accountType) {
      if (user.accountType && !user.legacyAccountType) user.legacyAccountType = user.accountType;
      user.accountType = accountType;
      changed = true;
    }
    if (accountType === "internal-team" && !user.designation) {
      user.designation =
        user.role === "full-admin" ? "Super Admin" : user.role === "read-only-admin" ? "Administrator" : "Reporter";
      changed = true;
    }
    if (accountType === "internal-team" && !Array.isArray(user.permissions)) {
      user.permissions = legacyPermissions(user);
      changed = true;
    }
    if (accountType === "internal-team" && !user.joinedAt) {
      user.joinedAt = user.createdAt || new Date().toISOString();
      changed = true;
    }
  }

  for (const name of COLLECTIONS) {
    if (!Array.isArray(db[name])) {
      db[name] = [];
      changed = true;
    }
  }

  return changed;
}

async function syncDbToMongo(data) {
  if (!mongoDb) return;

  for (const name of COLLECTIONS) {
    const items = Array.isArray(data[name]) ? data[name] : [];
    const ids = items.map((item) => item?.id).filter(Boolean);
    const ops = items
      .filter((item) => item?.id)
      .map((item) => {
        const { _id, ...clean } = item;
        return {
          replaceOne: {
            filter: { id: clean.id },
            replacement: clean,
            upsert: true,
          },
        };
      });

    ops.push({
      deleteMany: {
        filter: ids.length ? { id: { $nin: ids } } : {},
      },
    });

    await mongoDb.collection(name).bulkWrite(ops, { ordered: false });
  }

  for (const key of META_KEYS) {
    if (data[key] !== undefined) {
      await mongoDb.collection("appMeta").replaceOne(
        { _id: key },
        { _id: key, value: data[key] },
        { upsert: true },
      );
    }
  }
}

/**
 * Connects to MongoDB, ensures indexes, and hydrates the in-memory store.
 */
async function initDb() {
  if (initialized) return cache;

  const { uri, dbName } = getMongoConfig();
  client = new MongoClient(uri);
  await client.connect();
  mongoDb = client.db(dbName);

  const loaded = {};
  for (const name of COLLECTIONS) {
    const collection = mongoDb.collection(name);
    await collection.createIndex({ id: 1 }, { unique: true });
    loaded[name] = await collection.find({}, { projection: { _id: 0 } }).toArray();
  }
  await mongoDb.collection("users").createIndex({ email: 1 }, { unique: true, sparse: true }).catch(() => {});
  await mongoDb.collection("posts").createIndex({ slug: 1 }, { unique: true, sparse: true }).catch(() => {});

  const metaDocs = await mongoDb
    .collection("appMeta")
    .find({ _id: { $in: META_KEYS } })
    .toArray();
  for (const doc of metaDocs) {
    loaded[doc._id] = doc.value;
  }

  const changed = normalizeAndMigrateDb(loaded);
  cache = loaded;
  initialized = true;

  if (changed) {
    await syncDbToMongo(cache);
  }

  return cache;
}

function readDb() {
  if (!initialized || !cache) {
    throw new Error("Database not initialized. Call initDb() before readDb().");
  }
  return cache;
}

function writeDb(db) {
  cache = db;
  const snapshot = structuredClone(db);
  writeQueue = writeQueue
    .then(() => syncDbToMongo(snapshot))
    .catch((err) => {
      console.error("MongoDB sync failed:", err);
    });
}

async function flushDb() {
  await writeQueue;
}

async function closeDb() {
  await flushDb();
  if (client) {
    await client.close();
    client = null;
    mongoDb = null;
  }
  cache = null;
  initialized = false;
}

export { initDb, readDb, writeDb, flushDb, closeDb, COLLECTIONS, META_KEYS };
