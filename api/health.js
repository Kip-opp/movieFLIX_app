export default function handler(_req, res) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    status: 'ok',
    service: 'movieflix-tmdb-proxy',
    time: new Date().toISOString(),
  });
}