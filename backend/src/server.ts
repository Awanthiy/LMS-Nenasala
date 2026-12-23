import app from "./app";
import { env } from "./config/env";
import { rolloverMonths } from "./utils/rollover";

app.listen(env.PORT, () => {
  console.log(`API running on http://localhost:${env.PORT}`);
});

// Every month, each active class gets a fresh payment row. Run it now, then every 6 hours.
const rollover = () => rolloverMonths().catch((error) => console.error("Month rollover failed:", error));
void rollover();
setInterval(rollover, 6 * 60 * 60 * 1000);
