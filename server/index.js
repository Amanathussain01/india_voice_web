import app from "./app.js";
import { initDb, closeDb } from "./models/dbStore.js";

const PORT = Number(process.env.PORT) || 5013;

await initDb();
const server = app.listen(PORT, () => console.log(`India Voice API running on http://localhost:${PORT}`));

async function shutdown() {
  server.close(async () => {
    await closeDb();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
