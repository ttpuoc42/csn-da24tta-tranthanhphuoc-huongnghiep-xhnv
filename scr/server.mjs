// Chạy bằng Node.js 22.13+ có sẵn node:sqlite, không cần npm install.
// Máy chủ dành cho một người dùng trên máy cá nhân.
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {readFileSync,existsSync,mkdirSync} from 'node:fs';
import {dirname,join,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {notebookAPI} from './api.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const web = existsSync(join(root,'web/index.html')) ? join(root,'web') : root;
const contents = path => readFileSync(join(web,path),'utf8');
const valid = runInNewContext(contents('js/data.js')+'\n'+contents('js/schema.js')+'\nvalidBook');
const migration = readFileSync(join(root,'drizzle/0001_notebooks.sql'),'utf8');
export function database(file) {
  const sqlite = new DatabaseSync(file);
  sqlite.exec(migration);
  return {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      return { bind: (...args)=>({
        first:()=>statement.get(...args),
        run:()=>({meta:statement.run(...args)})
      }) };
    },
    close:()=>sqlite.close()
  };
}
const mime = {'.svg':'image/svg+xml','.woff':'font/woff','.webp':'image/webp','.css':'text/css','.js':'text/javascript','.html':'text/html','.txt':'text/plain'};
export function createApp(db, managed=false) {
  return createServer(async(req,res)=>{
    try {
      const host = req.headers.host || '';
      if (!managed && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return res.writeHead(403).end();
      const url = new URL(req.url,'http://localhost');
      const path = url.pathname;
      res.setHeader('X-Content-Type-Options','nosniff');
      if (path === '/api/notebook') {
        let body = '';
        req.setEncoding('utf8');
        for await (const piece of req) {
          body += piece;
          if (body.length > 256000) return res.writeHead(413).end();
        }
        const request = new Request(url,{method:req.method,headers:req.headers,body:req.method==='PUT'?body:undefined});
        const response = await notebookAPI(request,db,'local',valid);
        res.writeHead(response.status,Object.fromEntries(response.headers));
        return res.end(await response.text());
      }
      if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
      if (path==='/' || path==='/index.html') {
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
        return res.end(contents('index.html').replace('data-store="browser"','data-store="sqlite"'));
      }
      const type = mime[extname(path)];
      if (!/^\/(js|css|assets|html)\/[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(path)||!type||!existsSync(join(web,path))) return res.writeHead(404).end();
      res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});
      res.end(readFileSync(join(web,path)));
    } catch {res.writeHead(500).end();}
  });
}
if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const managed = process.env.SITES_MANAGED_LINUX_CONTAINER==='1';
  const idx = process.argv.indexOf('--port');
  const port = Number(idx>=0?process.argv[idx+1]:process.env.PORT||5173);
  mkdirSync(join(root,'database'),{recursive:true});
  const db = database(join(root,'database/so-tay.sqlite'));
  createApp(db,managed).listen(port,managed?'0.0.0.0':'127.0.0.1',()=>{
    const address = 'http://127.0.0.1:'+port;
    console.log('So tay XHNV dang chay tai '+address);
    if (process.platform === 'win32' && process.argv.includes('--open')) {
      spawn('explorer.exe',[address],{stdio:'ignore',detached:true}).unref();
    }
  });
}
