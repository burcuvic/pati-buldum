// Simge, açılış ve mağaza kapağı: resources/brand içindeki logodan üretilir.
// Çalıştırma: node scripts/brand-native.cjs (Playwright + Chromium gerekir)
const fs=require('fs'),{chromium}=require('playwright');
const art=n=>'data:image/webp;base64,'+fs.readFileSync(`resources/brand/${n}.webp`).toString('base64');
const A=Object.fromEntries(['emblem','full-light','mono','scene'].map(n=>[n,art(n)]));
const CREAM='#fff4df',font=['latin','latin-ext'].map(x=>`@font-face{font-family:G;src:url(data:font/woff2;base64,${fs.readFileSync(`src/fonts/grandstander-${x}-700-italic.woff2`).toString('base64')});unicode-range:${x==='latin'?'U+0-FF,U+131':'U+100-2BA'}}`).join('');
const size=f=>{const d=fs.readFileSync(f);return [d.readUInt32BE(16),d.readUInt32BE(20)]};
(async()=>{const b=await chromium.launch(),p=await b.newPage();
const shot=async(file,w,h,html,type='png')=>{await p.setViewportSize({width:w,height:h});await p.setContent(`<style>${font}*{margin:0;box-sizing:border-box}body{overflow:hidden;background:none}.b{width:${w}px;height:${h}px;display:grid;place-items:center;overflow:hidden}.s{position:relative;width:${w}px;height:${h}px;background:url(${A.scene}) 34% 100%/cover}.s img{position:absolute;left:50%;transform:translateX(-50%)}</style>${html}`);await p.evaluate(()=>Promise.all([document.fonts.ready,...[...document.images].map(i=>i.decode())]));await p.screenshot(type==='jpeg'?{path:file,type,quality:86}:{path:file,omitBackground:true})};
const mark=(w,img='emblem')=>`<img src="${A[img]}" style="width:${w}%">`;
const icon=(w,r=0,bg=CREAM)=>`<div class="b" style="background:${bg};border-radius:${r}%">${mark(w)}</div>`;
await shot('resources/icon.png',1024,1024,icon(80));await shot('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png',1024,1024,icon(80));
await shot('magaza/simge-512.png',512,512,icon(80));
for(const n of [180,192,512])await shot(`src/icon-${n}.png`,n,n,icon(80));await shot('src/icon-maskable-512.png',512,512,icon(62));
const res='android/app/src/main/res/';
// Uyarlanabilir simge: 108 birimin ortadaki 66'sı her maskede görünür
for(const d of fs.readdirSync(res)){if(d.startsWith('mipmap-')&&!d.includes('anydpi')){const [n]=size(res+d+'/ic_launcher.png'),[f]=size(res+d+'/ic_launcher_foreground.png');
await shot(res+d+'/ic_launcher.png',n,n,icon(82,22));await shot(res+d+'/ic_launcher_round.png',n,n,icon(72,50));await shot(res+d+'/ic_launcher_foreground.png',f,f,`<div class="b">${mark(51)}</div>`);await shot(res+d+'/ic_launcher_mono.png',f,f,`<div class="b">${mark(51,'mono')}</div>`)}
const old=['png','jpg'].map(e=>res+d+'/splash.'+e).find(f=>fs.existsSync(f));
if(old){const base=/land|drawable$/.test(d)?[480,320]:[320,480],k={mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4}[d.split('-').pop()]||1,[w,h]=base.map(x=>x*k),wide=w>h;fs.rmSync(old);await shot(res+d+'/splash.jpg',w,h,wide?`<div class="s" style="background-position:0 55%"><div style="position:absolute;right:6%;top:12%;height:76%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 50% 38%,#fff6e0,#ffd98c)"></div><img src="${A['full-light']}" style="left:auto;right:calc(6% + ${h*.38}px);transform:translateX(50%);top:20%;height:58%"></div>`:`<div class="s"><img src="${A['full-light']}" style="width:41%;top:2.5%"></div>`,'jpeg')}}
const ios='ios/App/App/Assets.xcassets/Splash.imageset/';for(const f of fs.readdirSync(ios).filter(f=>/^splash/.test(f)))fs.rmSync(ios+f);
await shot(ios+'splash.jpg',1366,1366,`<div class="s" style="background-position:34% 55%"><img src="${A['full-light']}" style="width:29%;top:6%"></div>`,'jpeg');
fs.writeFileSync(ios+'Contents.json',JSON.stringify({images:['1x','2x','3x'].map(scale=>({idiom:'universal',filename:'splash.jpg',scale})),info:{version:1,author:'xcode'}},null,2)+'\n');
await shot('magaza/one-cikan-gorsel.png',1024,500,`<div class="s" style="background:url(${A.scene}) 0 -858px/1024px auto"><div style="position:absolute;right:64px;top:22px;width:372px;height:372px;border-radius:50%;background:radial-gradient(circle at 50% 38%,#fff6e0,#ffd98c);border:6px solid #fff0b0;box-shadow:0 0 60px #ffdf9a"></div><img src="${A['full-light']}" style="left:auto;right:116px;top:58px;width:268px;transform:none"><p style="position:absolute;right:64px;width:372px;bottom:34px;text-align:center;font:italic 700 38px G;color:#fff3dc;text-shadow:0 2px 12px #2e1248,0 0 4px #2e1248">Her pati iz bırakır.</p></div>`);
await b.close();console.log('PATİZ simgeleri, açılış ve kapak hazır.')})().catch(e=>{console.error(e);process.exit(1)});
