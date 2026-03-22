/**
 * PM2: pm2 start ecosystem.config.cjs
 * Trước lần đầu: cd thư_mục_backend && npm ci && node scripts/ensure-db.js
 */
module.exports = {
  apps: [
    {
      name: "tainang-lab",
      script: "npm",
      args: "start",
      cwd: __dirname,
      interpreter: "none",
      instances: 1,
      autorestart: true,
      max_memory_restart: "250M",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
        HOST: "0.0.0.0",
        /** Bật khi có Nginx HTTPS phía trước — xem deploy/HUONG-DAN-UBUNTU.txt mục F */
        TRUST_PROXY: "0",
      },
    },
  ],
};
