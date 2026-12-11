import { createApp } from "./app.js";
import { env, integrationStatus } from "./config/env.js";

const app = createApp();

app.listen(env.PORT, () => {
  console.log(
    `SAFENEST API listening on http://localhost:${env.PORT} | provider=${integrationStatus.dataProvider} | supabase=${integrationStatus.supabaseConfigured}`
  );
});
