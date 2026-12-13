/** Connect to the bridge supplied by a supported SixM UI host. */
export async function connect(load = () => import("/_msix/msix-ui.mjs")) {
  const { default: bridge } = await load();
  if (!bridge?.hosted || typeof bridge.request !== "function" ||
      typeof bridge.on !== "function" || typeof bridge.info !== "function") {
    throw new Error("Open this resource in a compatible SixM UI host.");
  }
  return bridge;
}
