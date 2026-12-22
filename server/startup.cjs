import("./src/server.js").catch((error) => {
  console.error("Ignite API failed to start:", error);
  process.exit(1);
});
