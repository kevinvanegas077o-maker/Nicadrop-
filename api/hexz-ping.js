
import { createHmac, createHash, randomUUID } from "node:crypto";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ success: false, message: "Método no permitido" });
  }

  const fullKey = process.env.HEXZ_API_KEY;

  if (!fullKey || fullKey.length < 45) {
    return res.status(500).json({
      success: false,
      message: "Falta configurar la clave de Hexz"
    });
  }

  const secret = fullKey.slice(-43);
  const keyId = fullKey.slice(0, -44);
  const method = "GET";
  const path = "/api/v1/ping";
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = randomUUID();
  const bodyHash = createHash("sha256").update("").digest("hex");

  const message = [
    timestamp,
    nonce,
    method,
    path,
    bodyHash
  ].join("\n");

  const signature = createHmac("sha256", secret)
    .update(message)
    .digest("hex");

  try {
    const response = await fetch(
      "https://distribution.hexzrecargas.com" + path,
      {
        method,
        headers: {
          "X-Hexz-Key": keyId,
          "X-Hexz-Timestamp": timestamp,
          "X-Hexz-Nonce": nonce,
          "X-Hexz-Signature": signature
        }
      }
    );

    const data = await response.json();

    return res.status(response.status).json({
      success: response.ok,
      hexz: data
    });
  } catch {
    return res.status(502).json({
      success: false,
      message: "No se pudo conectar con Hexz"
    });
  }
}
