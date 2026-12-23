// Harita zemini: OpenFreeMap (ücretsiz, anahtarsız, ticari kullanıma açık).
// Yalnızca bir harita ekranı açılınca indirilir. WebGL yoksa hata verir; çağıran yedek haritaya geçer.
import maplibregl from 'maplibre-gl';
import '@maplibre/maplibre-gl-leaflet';
export const attribution='<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> katkıcıları';
export function vectorLayer(){
 const c=document.createElement('canvas');
 if(!(c.getContext('webgl2')||c.getContext('webgl')))throw Error('WebGL yok');
 return window.L.maplibreGL({style:'https://tiles.openfreemap.org/styles/bright',attributionControl:false,maplibregl});
}
