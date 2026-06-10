import "dotenv/config";
import { buildApp } from "./src/app.js";

const app = buildApp();

app.listen({ port: 8000, host: "0.0.0.0" }, (err) => {
    if (err) {
        app.log.error(err);
        process.exit(1);
    }
});