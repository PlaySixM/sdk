const label = document.querySelector("output");
try {
  const { default: host } = await import("/_msix/msix-ui.mjs");
  if (!host.hosted) throw new Error("unavailable");
  await host.info();
  label.textContent = "SixM UI connected";
} catch {
  label.textContent = "Open this page in a SixM server resource.";
}
