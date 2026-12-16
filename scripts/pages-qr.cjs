// configure-pages supplies the final URL, including a subpath or custom domain.
const fs = require("node:fs");
const qr = require("../site/assets/qrcode.js");
const url = new URL(process.argv[2]);
if (url.protocol !== "https:") throw Error("An HTTPS Pages URL is required");
if (!url.pathname.endsWith("/")) url.pathname += "/";
const code = qr(0, "M");
code.addData(url.href);
code.make();
fs.writeFileSync(
  "site/access-qr.svg",
  code.createSvgTag({ cellSize: 8, margin: 32, scalable: true }),
);
console.log("QR destination:", url.href);
