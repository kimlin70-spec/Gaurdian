/**
 * Export just the 3D adventure as a self-contained file for recent browsers.
 * Keep each ES module independent (including the unmodified Three.js module).
 * Run from the repository root with Node 18 or later.
 */
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {posix as path} from 'node:path';

const text=name=>readFileSync(name,'utf8');
const uri=(mime,b)=>'data:'+mime+';base64,'+Buffer.from(b).toString('base64');
const modules=['vendor/three.module.min.js',...readdirSync('forest').filter(p=>p.endsWith('.mjs')).map(p=>'forest/'+p)];
const imports={};
for(const name of modules){
  // A data URL has no base directory. Resolve our static relative paths before export.
  const source=text(name).replace(/(\bfrom\s*['"])(\.\.?\/[^'"]+)(['"])/g,(_,start,p,end)=>{
    const id=path.join(path.dirname(name),p);
    if(!modules.includes(id))throw Error('Missing export dependency '+id);
    return start+id+end;
  });
  imports[name]=uri('text/javascript',source);
}
const css=text('forest/game.css')
  .replace('../vendor/Jua-Regular.ttf',uri('font/ttf',readFileSync('vendor/Jua-Regular.ttf')))
  +'\na[href="classic.html"]{display:none!important}';
const licenses=['vendor/THREE-LICENSE.txt','vendor/Jua-OFL.txt'].map(text).join('\n');
const html=text('index.html')
  .replace('<link rel="stylesheet" href="forest/game.css">',()=>`<style>${css}</style>`)
  .replace('<script type="module" src="forest/main.mjs"></script>',()=>
    `<script type="importmap">${JSON.stringify({imports})}</script>
<script type="module">
  import('forest/main.mjs').catch(error=>{
    document.querySelector('#loading span').textContent='최신 Safari, Chrome 또는 Edge에서 열어 주세요.';
    console.error(error);
  });
</script>
<pre hidden>${licenses.replaceAll('&','&amp;').replaceAll('<','&lt;')}</pre>`);
writeFileSync(process.argv[2]||'Forest_Guardian_3D.html',html);
