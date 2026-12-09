import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { MongoClient } from "mongodb";
import { COLLECTIONS, META_KEYS } from "../models/dbStore.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbJsonPath = path.resolve(__dirname, "..", "data", "db.json");

if (!fs.existsSync(dbJsonPath)) {
  console.error(`db.json not found at ${dbJsonPath}`);
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(dbJsonPath, "utf8"));
const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
const dbName = process.env.MONGODB_DB_NAME || "india_voice";

const client = new MongoClient(uri);
await client.connect();
const mongoDb = client.db(dbName);

try {
  for (const name of COLLECTIONS) {
    const items = Array.isArray(raw[name]) ? raw[name] : [];
    const collection = mongoDb.collection(name);
    await collection.createIndex({ id: 1 }, { unique: true });

    if (items.length > 0) {
      const ops = items.map((item) => ({
        replaceOne: {
          filter: { id: item.id },
          replacement: item,
          upsert: true,
        },
      }));
      await collection.bulkWrite(ops, { ordered: false });
    }
    const count = await collection.countDocuments();
    console.log(`${name}: ${count} documents in MongoDB (from ${items.length} in db.json)`);
  }

  for (const key of META_KEYS) {
    if (raw[key] !== undefined) {
      await mongoDb.collection("appMeta").replaceOne(
        { _id: key },
        { _id: key, value: raw[key] },
        { upsert: true },
      );
      console.log(`appMeta.${key}: imported`);
    }
  }
} finally {
  await client.close();
}
