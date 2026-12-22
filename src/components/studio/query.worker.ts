import init from "sql.js/dist/sql-asm.js";
self.onmessage = async (event: MessageEvent<string>) => {
  const SQL = await init();
  const db = new SQL.Database();
  try {
    db.run(
      "CREATE TABLE pilots(id INTEGER PRIMARY KEY, name TEXT, team TEXT, xp INTEGER); INSERT INTO pilots VALUES (1,'Ira','Core',75),(2,'Jay','Abyss',120),(3,'Nia','Core',85),(4,'Kai','Surface',55),(5,'Zoe','Abyss',150); CREATE TABLE solves(pilot_id INTEGER, topic TEXT); INSERT INTO solves VALUES(1,'Arrays'),(1,'Graphs'),(2,'SQL'),(3,'Graphs'),(4,'Arrays'); PRAGMA query_only = ON;",
    );
    const source = event.data.trim().replace(/;$/, "");
    if (
      !/^select\b/i.test(source) ||
      /;|--|\/\*|\b(zeroblob|randomblob|printf|format|load_extension|readfile|writefile)\b/i.test(
        source,
      ) ||
      source.length > 1500
    )
      throw Error("Use a single SELECT query without comments or large allocation functions.");
    const stmt = db.prepare(source);
    const columns = stmt.getColumnNames(),
      rows: string[][] = [];
    while (rows.length < 50 && stmt.step())
      rows.push(stmt.get().map((x) => (x === null ? "NULL" : String(x).slice(0, 120))));
    stmt.free();
    self.postMessage({ columns, rows });
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : "Query failed" });
  } finally {
    db.close();
  }
};
