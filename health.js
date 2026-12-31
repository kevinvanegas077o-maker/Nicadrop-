
export default function handler(req, res) {
  res.status(200).json({
    success: true,
    message: "NICADROP backend funcionando",
    status: "online"
  });
}
