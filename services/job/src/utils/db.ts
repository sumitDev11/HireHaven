import { neon } from "@neondatabase/serverless";
import net from "node:net";
import dotenv from "dotenv";

// Node tries each database address for only 250 ms by default; on a slow or
// distant connection every attempt is cut off. Give each attempt 2 s.
net.setDefaultAutoSelectFamilyAttemptTimeout(2000);

dotenv.config();

export const sql = neon(process.env.DB_URL as string);
