const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from FarmEase/server/.env regardless of cwd
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`FarmEase server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  }
}

startServer();
