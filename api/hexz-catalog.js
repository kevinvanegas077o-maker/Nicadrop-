
import {
  createHmac,
  createHash,
  randomUUID
} from "node:crypto";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "Método no permitido"
    });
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

  const path = "/api/v1/catalog?limit=1000&q=Blood%20Strike&region=GLOBAL&section=recharge&fields=product_id,name,family_id,family_name,region,type,section,in_stock,price,currency";

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = randomUUID();

  const bodyHash = createHash("sha256")
    .update("")
    .digest("hex");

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

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        error: data.error || "Error consultando el catálogo"
      });
    }

    const items = (data.items || []).map(item => ({
      product_id: item.product_id,
      name: item.name,
      family_id: item.family_id,
      family_name: item.family_name,
      region: item.region,
      type: item.type,
      section: item.section,
      in_stock: item.in_stock,
      price: item.price,
      currency: item.currency,

      sale_price_nio: Math.ceil(
        Number(item.price) * 36.8032 * 1.50
      ),

      sale_price_currency: "NIO"
    }));

    return res.status(200).json({
      success: true,
      total: items.length,
      items
    });

  } catch (error) {
    return res.status(502).json({
      success: false,
      message: "No se pudo consultar Hexz"
    });
  }
}
