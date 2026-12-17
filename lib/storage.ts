// Where runtime files go. Locally: ./data. On Vercel the deployment is read-only,
// so writes go to /tmp (per instance, wiped on cold start: fine for a demo).
import path from "path";

export const WRITE_DIR = process.env.VERCEL ? "/tmp/clearmatch" : path.join(process.cwd(), "data");
