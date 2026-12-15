export const excludedControllers = [
  "HealthController",
  "AuthController",
  "OtpController",
];

export function shouldExcludeLog(controllerName: string): boolean {
  if (!controllerName) return false;
  return excludedControllers.includes(controllerName);
}

export const excludedRoutes = [
  "/health",
  "/_health",
  "/ping",
  "/metrics",
  "/auth/",
  "/otp/",
];

export function shouldExcludeLogByUrl(url: string): boolean {
  if (!url) return false;
  return excludedRoutes.some((route) => url.includes(route));
}
