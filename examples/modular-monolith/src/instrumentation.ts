export async function register() {
  const { registerOTel } = await import("@vercel/otel");
  registerOTel({ serviceName: "modular-monolith-example" });
}
