import "dotenv/config";
import * as Sentry from "@sentry/nestjs";
import { nodeProfilingIntegration } from "@sentry/profiling-node";

const dsn = process.env.PROJECT_SENTRY_DSN?.trim();

if (dsn && dsn !== "your value here") {
  const rawRate = parseFloat(process.env.SENTRY_TRACES_SAMPLE_RATE || "0.1");
  const tracesSampleRate =
    Number.isFinite(rawRate) && rawRate >= 0 && rawRate <= 1 ? rawRate : 0.1;

  Sentry.init({
    dsn,
    integrations: [nodeProfilingIntegration()],
    tracesSampleRate,
    profilesSampleRate: 0.0,
  });
}
