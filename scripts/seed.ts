import { getDb } from "../src/lib/db";
import { runSeed } from "../src/data/seed/seed";
runSeed(getDb());
