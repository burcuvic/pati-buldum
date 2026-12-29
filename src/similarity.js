import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
// Eşikler gerçek fotoğraflarla ölçülerek seçildi (DEGISIKLIKLER.md, 29 Aralık 2026).
const DETECT=.5,ANIMAL=.2,SIMILAR=.55;
let modelPromise,detectorPromise;const vectorCache=new Map();
// Model dosyaları (yaklaşık 31 MB) bir kez iner ve cihazda kalır; depolama yoksa normal indirme sürer
const platform=tf.env().platform,download=platform.fetch.bind(platform);
platform.fetch=async(url,init)=>{if(!globalThis.caches||!String(url).includes('/tfjs-models/savedmodel/'))return download(url,init);let box;try{box=await caches.open('patiz-model-1');const hit=await box.match(url);if(hit)return hit}catch{return download(url,init)}const res=await download(url,init);if(res.ok)await box.put(url,res.clone()).catch(()=>{});return res};
// Yükleme başarısız olursa sonraki denemede yeniden istensin
const loadModel=()=>modelPromise??=mobilenet.load({version:2,alpha:1.0,modelUrl:'https://storage.googleapis.com/tfjs-models/savedmodel/mobilenet_v2_1.0_224/model.json',inputRange:[-1,1]}).catch(e=>{modelPromise=null;throw e});
const loadDetector=()=>detectorPromise??=cocoSsd.load({base:'lite_mobilenet_v2'}).catch(e=>{detectorPromise=null;throw e});
async function imageElement(src){const image=new Image();image.crossOrigin='anonymous';image.src=src;await image.decode();return image}
async function petScores(model,source){const t=tf.tidy(()=>model.infer(source,false).softmax().flatten());try{const p=await t.data();let dog=0,cat=0;for(let i=151;i<=268;i++)dog+=p[i];for(let i=281;i<=285;i++)cat+=p[i];return {dog,cat}}finally{t.dispose()}}
function cropBox(image,[x,y,w,h]){const m=.08*Math.max(w,h),x0=Math.max(0,x-m),y0=Math.max(0,y-m),x1=Math.min(image.naturalWidth,x+w+m),y1=Math.min(image.naturalHeight,y+h+m),c=document.createElement('canvas');c.width=c.height=224;c.getContext('2d').drawImage(image,x0,y0,x1-x0,y1-y0,0,0,224,224);return c}
// Fotoğraftaki kedi veya köpeği bulur. Uzaktaki küçük hayvan başka bir hayvan sanılabildiği için kırpılıp yeniden bakılır.
async function findPet(image){
 const [model,detector]=await Promise.all([loadModel(),loadDetector()]);
 const seen=(await detector.detect(image,20,.15)).filter(d=>['cat','dog','sheep','cow','horse','bear','bird'].includes(d.class)).sort((a,b)=>b.score-a.score);
 const sure=seen.find(d=>(d.class==='cat'||d.class==='dog')&&d.score>=DETECT);
 if(sure)return {species:sure.class,crop:cropBox(image,sure.bbox)};
 if(seen[0]){const crop=cropBox(image,seen[0].bbox),s=await petScores(model,crop);if(s.dog+s.cat>=ANIMAL)return {species:s.dog>=s.cat?'dog':'cat',crop}}
 const s=await petScores(model,image);
 return s.dog+s.cat>=.5?{species:s.dog>=s.cat?'dog':'cat',crop:image}:null;
}
async function embed(source){const model=await loadModel(),features=model.infer(source,true);try{const values=Float32Array.from(await features.data());const norm=Math.sqrt(values.reduce((sum,v)=>sum+v*v,0));if(!norm)throw Error('Fotoğraf özellikleri okunamadı.');for(let i=0;i<values.length;i++)values[i]/=norm;return values}finally{features.dispose()}}
// İlan fotoğrafı: hayvan bulunursa yalnızca o bölge, bulunamazsa fotoğrafın tamamı
async function listingVector(src){if(vectorCache.has(src))return vectorCache.get(src);const image=await imageElement(src),pet=await findPet(image),values=await embed(pet?.crop||image);vectorCache.set(src,values);return values}
// Açılışta arka planda: modelleri hazırla ve ilan fotoğraflarının özelliklerini önceden çıkar,
// böylece BULDUM'dan sonra yalnızca çekilen fotoğraf işlenir.
export async function warmUp(sources=[]){await tf.ready();await Promise.all([loadModel(),loadDetector()]);for(const src of sources){if(!src)continue;try{await listingVector(src)}catch{}await tf.nextFrame()}}
// Çekilen fotoğrafta kedi ya da köpek yoksa null döner
export async function readPet(photo){await tf.ready();const pet=await findPet(await imageElement(photo));return pet&&{species:pet.species,vector:await embed(pet.crop)}}
export async function rankPhotos(query,dogs,onProgress=()=>{}){
 const ranked=[];let index=0,read=0;
 // This is generic visual similarity, never a calibrated identity probability.
 for(const dog of dogs){let best=-1;for(const source of [dog.front,dog.side]){if(!source)continue;try{const v=await listingVector(source);let score=0;for(let i=0;i<query.length;i++)score+=query[i]*v[i];best=Math.max(best,score)}catch{ /* one inaccessible listing photo must not stop the entire search */ }}if(best>=0)read++;if(best>=SIMILAR)ranked.push({dog,similarity:best});onProgress(++index,dogs.length);await tf.nextFrame()}
 if(dogs.length&&!read)throw Error('İlan fotoğrafları okunamadı.');
 return ranked.sort((a,b)=>b.similarity-a.similarity).slice(0,3);
}
