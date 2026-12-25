// Comme GitHub Pages : sous /dartly, 404.html pour le reste, cache de 10 min, aucun en-tête d'isolation.
const http=require('http'),fs=require('fs'),path=require('path');const [,,root,port]=process.argv;
const types={'.js':'text/javascript','.html':'text/html; charset=utf-8','.wasm':'application/wasm','.png':'image/png','.ico':'image/x-icon','.json':'application/json','.ttf':'font/ttf'};
http.createServer((q,r)=>{const u=decodeURIComponent(new URL(q.url,'http://x').pathname);const rel=u.startsWith('/dartly/')?u.slice(8)||'index.html':null;
 let f=rel&&path.join(root,rel),s=200;if(!f||!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){f=path.join(root,'404.html');s=404}
 r.writeHead(s,{'content-type':types[path.extname(f)]||'application/octet-stream','cache-control':'max-age=600'});fs.createReadStream(f).pipe(r)}).listen(+port);
