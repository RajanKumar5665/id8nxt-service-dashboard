import app from "./app.js";
const port = Number(process.env.PORT || 4173);
app.listen(port, () =>
  console.log("Relay running at http://localhost:" + port),
);

