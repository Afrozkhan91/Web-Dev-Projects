import { app } from '../server.mjs';

export default function page(req, res) {
  req.url = '/';
  return app(req, res);
}
