import { app } from '../server.mjs';

export default function split(req, res) {
  req.url = '/api/split';
  return app(req, res);
}
