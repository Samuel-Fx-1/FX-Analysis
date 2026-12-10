/* eslint-disable @typescript-eslint/no-explicit-any */
import { readdirSync, existsSync } from 'fs';


export default async function handler(_req: any, res: any) {
  const out: any = { cwd: process.cwd(), task: {} };
  try { out.task.root = readdirSync('/var/task'); } catch (e: any) { out.task.rootErr = e.message; }
  try { out.task.src = existsSync('/var/task/src/server/api.js'); } catch (e: any) { out.task.srcErr = e.message; }
  try { out.task.srcDir = readdirSync('/var/task/src'); } catch (e: any) { out.task.srcDirErr = e.message; }
  try { out.task.serverDir = readdirSync('/var/task/src/server'); } catch (e: any) { out.task.serverDirErr = e.message; }
  try { out.apiDir = readdirSync('/var/task/api'); } catch (e: any) { out.apiDirErr = e.message; }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(out));
}