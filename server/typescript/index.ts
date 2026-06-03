import { app, PORT, startExpiryChecker } from "./server.js";

startExpiryChecker();

app.listen(PORT, () => {
	console.log(`Server running at http://localhost:${PORT}`);
});
