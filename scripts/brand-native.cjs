// Uygulama simgesi ve açılış görselleri. Çalıştırma: node scripts/brand-native.cjs (Playwright + Chromium gerekir)
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const paw=fs.readFileSync('src/app.js','utf8').match(/const pawLogo='<svg[^>]*>(.*?)<\/svg>'/)[1];
const P=(x,y,s,r,f,o=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s}) translate(-33 -33)" fill="${f}" opacity="${o}">${paw}</g>`;
const sky='<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#ffd84d"/><stop offset=".34" stop-color="#ffb04f"/><stop offset=".62" stop-color="#ff7a59"/><stop offset="1" stop-color="#c04fd0"/></linearGradient></defs>';
const back=sky+'<rect width="512" height="512" fill="url(#g)"/><path d="M0 392C120 342 300 412 512 342V512H0Z" fill="#3a1677"/>';
const backA=back.replace('M0 392C120 342 300 412 512 342','M0 338C130 300 300 372 512 306');
const marks=(big,small)=>P(292,208,4.1,14,big)+P(158,372,1.45,30,small)+P(86,440,1.15,38,small,.8);
const svg=(w,h,b,box='0 0 512 512')=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}">${b}</svg>`;
const full=back+marks('#24103f','#ffd84d');
// Uyarlanabilir simge: 108 birimin ortadaki 66'sı her maskede görünür
const fore=c=>`<g transform="translate(256 256) scale(.68) translate(-246 -262)">${c}</g>`;
const word=(s,sub)=>`<div class="w" style="font-size:${s}px"><b>PAT<i>I<svg viewBox="0 0 64 64" fill="#5b23d0">${paw}</svg></i>Z</b><p>${sub}</p></div>`;
const fonts=['latin','latin-ext'].map(x=>`@font-face{font-family:B;font-weight:800;src:url(data:font/woff2;base64,${fs.readFileSync(`src/fonts/bricolage-grotesque-${x}-800-normal.woff2`).toString('base64')});${x==='latin-ext'?'unicode-range:U+0100-02BA':'unicode-range:U+0000-00FF,U+0131'}}`).join('');
(async()=>{const b=await chromium.launch(),p=await b.newPage();
const shot=async(file,w,h,html)=>{await p.setViewportSize({width:w,height:h});await p.setContent(`<style>${fonts}*{margin:0}body{overflow:hidden;background:none}svg{display:block}.s{position:relative;width:${w}px;height:${h}px;background:linear-gradient(#ffd84d,#ffb04f 24%,#ff7a59 50%,#c04fd0 72%)}.s>svg{position:absolute;left:0;bottom:0;width:100%;height:30%}.w{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-bottom:6%;font-family:B;font-weight:800;color:#24103f;line-height:1}.w b{font-weight:800}.w i{position:relative;font-style:normal;display:inline-block}.w i svg{position:absolute;left:50%;bottom:.86em;width:.58em;margin-left:-.29em;transform:rotate(10deg)}.w p{font-size:.27em;margin-top:.7em}</style>${html}`);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:file,omitBackground:true})};
const size=f=>{const d=fs.readFileSync(f);return [d.readUInt32BE(16),d.readUInt32BE(20)]};
const splash=(w,h)=>`<div class="s">${svg(1,1,'<path d="M0 40C120 0 300 60 512 10V200H0Z" fill="#3a1677"/>','0 0 512 200').replace('<svg','<svg preserveAspectRatio="none"')}${word(Math.min(w,h)*.2,'Her pati iz bırakır.')}</div>`;
fs.writeFileSync('resources/icon.svg',svg(1024,1024,full));
await shot('resources/icon.png',1024,1024,svg(1024,1024,full));
await shot('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png',1024,1024,svg(1024,1024,full));
for(const n of [180,192,512])await shot(`src/icon-${n}.png`,n,n,svg(n,n,full));
await shot('src/icon-maskable-512.png',512,512,svg(512,512,backA+fore(marks('#24103f','#ffd84d'))));
const res='android/app/src/main/res/';
for(const d of fs.readdirSync(res)){if(d.startsWith('mipmap-')&&!d.includes('anydpi')){const [n]=size(res+d+'/ic_launcher.png'),[f]=size(res+d+'/ic_launcher_foreground.png');
await shot(res+d+'/ic_launcher.png',n,n,`<div style="border-radius:22%;overflow:hidden">${svg(n,n,full)}</div>`);await shot(res+d+'/ic_launcher_round.png',n,n,`<div style="border-radius:50%;overflow:hidden">${svg(n,n,backA+fore(marks('#24103f','#ffd84d')),'72 72 368 368')}</div>`);
await shot(res+d+'/ic_launcher_foreground.png',f,f,svg(f,f,fore(marks('#24103f','#ffd84d'))));await shot(res+d+'/ic_launcher_back.png',f,f,svg(f,f,backA));await shot(res+d+'/ic_launcher_mono.png',f,f,svg(f,f,fore(marks('#000','#000').replace(/opacity="0?\.8"/,''))))}
if(d.startsWith('drawable')&&fs.existsSync(res+d+'/splash.png')){const [w,h]=size(res+d+'/splash.png');await shot(res+d+'/splash.png',w,h,splash(w,h))}}
const ios='ios/App/App/Assets.xcassets/Splash.imageset/';for(const f of fs.readdirSync(ios).filter(f=>f.endsWith('.png'))){const [w,h]=size(ios+f);await shot(ios+f,w,h,splash(w*.5,h*.5).replace('class="s"','class="s"'))}
await b.close();console.log('PATİZ simgeleri ve açılış görselleri hazır.')})().catch(e=>{console.error(e);process.exit(1)});
