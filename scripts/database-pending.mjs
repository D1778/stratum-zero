// Reserve the documented commands without starting a database or pretending to migrate.
console.error(
  `Database command unavailable until Phase ${process.argv[2]}. Phase 1 runs without a database.`,
);
process.exitCode = 1;
