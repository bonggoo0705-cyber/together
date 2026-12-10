import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd();
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'};
const assets=new Set(['index.html','app.js','engine.js','xlsx.js','style.css','manifest.webmanifest','sw.js','icon.svg','icon-192.png','icon-512.png']);
const port=Number(process.env.PORT||4173);
http.createServer(async(req,res)=>{try{const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html';if(!assets.has(name))throw Error();res.setHeader('Content-Type',types[path.extname(name)]);res.setHeader('Cache-Control','no-cache');res.end(await readFile(path.join(root,name)));}catch{res.writeHead(404);res.end('Not found');}}).listen(port,'0.0.0.0',()=>console.log(`모여: http://localhost:${port}`));
