const path = require("path");
const express = require("express");
const cors = require("cors");
const session = require("express-session");
const cookieParser = require("cookie-parser");
const { loginVulnerable, saveLeadVulnerable } = require("./db");

const PORT = process.env.PORT || 3000;
/** 0.0.0.0 = cho phép máy khác (LAN/Internet) kết nối tới, không chỉ localhost */
const HOST = process.env.HOST || "0.0.0.0";
const app = express();

/** Khi đặt sau Nginx (HTTPS 443 → proxy tới Node): bật TRUST_PROXY=1 để nhận đúng IP / X-Forwarded-Proto */
if (process.env.TRUST_PROXY === "1") {
  app.set("trust proxy", 1);
}

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

/** Mô phỏng báo cáo: CORS cho phép mọi nguồn */
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    credentials: false,
  })
);

/**
 * Cookie phiên: cố tình KHÔNG dùng httpOnly để lab XSS đọc document.cookie
 * (theo mục 4.1 báo cáo).
 */
app.use(
  session({
    name: "LADI_SESSION_LAB",
    secret: "lab-insecure-secret",
    resave: false,
    saveUninitialized: true,
    cookie: {
      httpOnly: false,
      secure: false,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

function applySecurityHeadersMisconfiguration(req, res, next) {
  /** Giống scan thật: có HSTS, nosniff, xss protection — nhưng THIẾU CSP, Referrer-Policy, Permissions-Policy */
  res.setHeader(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains"
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  /** Cố tình KHÔNG gửi Content-Security-Policy */
  res.setHeader("Access-Control-Allow-Origin", "*");
  next();
}

app.use(applySecurityHeadersMisconfiguration);

/** Lộ thông tin — file nhạy cảm trong webroot (mục 4.1) */
app.get("/.env.bak", (req, res) => {
  res.type("text/plain").send(`DB_HOST=172.16.10.100
DB_USER=root
DB_PASS=SuperSecret123
INTERNAL_API_KEY=sk-lab-demo-not-real
`);
});

app.get("/config.php.bak", (req, res) => {
  res.type("text/plain").send(`<?php
// backup — không dùng production
$conn = mysqli_connect("localhost","root","SuperSecret123","labdb");
`);
});

/** Thư mục .git giả (chỉ vài object để dirb thấy) */
app.get("/.git/HEAD", (req, res) => {
  res.type("text/plain").send("ref: refs/heads/main\n");
});

app.get("/.git/config", (req, res) => {
  res.type("text/plain").send(`[remote "origin"]
\turl = https://internal.git/lab-tainang.git
`);
});

/**
 * Reflected XSS — không validate/escape đầu vào (mục 4.1).
 * Ví dụ: /api/greet?name=<script>alert(1)</script>
 */
app.get("/api/greet", (req, res) => {
  const name = req.query.name ?? "";
  res.type("html").send(
    `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Chào</title></head><body>
    <p>Xin chào, ${name}</p>
    <p><a href="/">Về trang chủ</a></p>
    </body></html>`
  );
});

/**
 * API giả LadiPage — trả 403 nếu thiếu token (mô phỏng báo cáo 3.1).
 */
app.post("/api/sendform", (req, res) => {
  res.status(403).json({
    error: "MissingAuthenticationTokenException",
    message: "Thiếu token xác thực (mô phỏng phản hồi 403 như báo cáo)",
  });
});

/**
 * Nhận dữ liệu form LadiPage từ lab-integration.js (song song với submit LadiPage).
 * Lưu JSON bằng câu lệnh ghép chuỗi — phục vụ lab SQLi.
 */
app.post("/api/lab/submit", (req, res) => {
  const raw = JSON.stringify(req.body ?? {});
  const result = saveLeadVulnerable(raw);
  if (result.ok) {
    res.json({ ok: true, id: result.id });
    return;
  }
  res.status(500).json({ ok: false, error: result.error });
});

app.post("/api/login", (req, res) => {
  const username = req.body.username ?? "";
  const password = req.body.password ?? "";

  req.session.user = username;
  req.session.authenticated = false;

  const rows = loginVulnerable(username, password);

  if (rows.length > 0) {
    req.session.authenticated = true;
    req.session.role = rows[0].role;
    res.type("html").send(
      `<!DOCTYPE html><html><body><h1>Login success</h1><p>Chào ${rows[0].username} (${rows[0].role})</p><a href="/">Home</a></body></html>`
    );
    return;
  }

  res.type("html").send(
    `<!DOCTYPE html><html><body><h1>Login failed</h1><a href="/">Thử lại</a></body></html>`
  );
});

/** POST trống → 500 (mô phỏng báo cáo khi POST trống tới API) */
app.post("/api/legacy-submit", (req, res) => {
  if (Object.keys(req.body || {}).length === 0) {
    res.status(500).send("Error!");
    return;
  }
  res.json({ ok: true });
});

/** Mô phỏng báo cáo: GET /1.0/product-detail → Cannot GET */
app.get("/1.0/product-detail", (req, res) => {
  res.status(404).type("html").send("Cannot GET /1.0/product-detail");
});

/** Frontend LadiPage (index.html) + lab-integration.js, demo-login.html */
app.use(
  express.static(path.join(__dirname, "public"), {
    index: "index.html",
    extensions: ["html"],
  })
);

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.listen(PORT, HOST, () => {
  console.log(`Lab backend lắng nghe ${HOST}:${PORT}`);
  console.log(`Trình duyệt (máy chủ): http://127.0.0.1:${PORT}`);
  console.log(`Máy khác trong LAN: http://<IP_máy_chủ>:${PORT} (hoặc qua Nginx cổng 80)`);
});
