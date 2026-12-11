import mongoose from 'mongoose';

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/researchmate';

  try {
    const conn = await mongoose.connect(uri);
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    // Fallback: in-memory MongoDB for local demo (no install needed)
    console.warn(`⚠️  Could not connect to "${uri}" — starting in-memory MongoDB for demo...`);
    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const mem = await MongoMemoryServer.create();
      const memUri = mem.getUri('researchmate');
      const conn = await mongoose.connect(memUri);
      console.log(`✅ In-memory MongoDB running: ${conn.connection.host} (data resets on restart)`);
      global._mongoMem = mem; // keep alive
    } catch (memErr) {
      console.error(`❌ In-memory MongoDB also failed: ${memErr.message}`);
      console.error('Fix: install MongoDB, set MONGODB_URI in backend/.env, or run: npm install -D mongodb-memory-server');
      process.exit(1);
    }
  }
};

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  MongoDB disconnected');
});
