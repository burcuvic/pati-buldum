import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';
export const isNative=()=>Capacitor.isNativePlatform();
export async function nativePhoto(from='prompt'){
 const source=from==='camera'?CameraSource.Camera:from==='gallery'?CameraSource.Photos:CameraSource.Prompt;
 const photo=await Camera.getPhoto({source,promptLabelHeader:'Fotoğraf',promptLabelPhoto:'Galeriden seç',promptLabelPicture:'Fotoğraf çek',promptLabelCancel:'Vazgeç',resultType:CameraResultType.Uri,quality:90,correctOrientation:true,width:1600});
 const response=await fetch(photo.webPath);const blob=await response.blob();
 return new File([blob],'pawlo-camera.jpg',{type:blob.type||'image/jpeg'});
}
export const nativePosition=()=>Geolocation.getCurrentPosition({enableHighAccuracy:true,timeout:10000,maximumAge:0});
// Android uygulamada anlık bildirim (Firebase yapılandırılmışsa)
export async function nativePushRegister(onTap){
 const { PushNotifications } = await import('@capacitor/push-notifications');
 let perm=await PushNotifications.checkPermissions();
 if(perm.receive!=='granted')perm=await PushNotifications.requestPermissions();
 if(perm.receive!=='granted')throw Error('İzin verilmedi');
 const token=await new Promise((resolve,reject)=>{PushNotifications.addListener('registration',t=>resolve(t.value));PushNotifications.addListener('registrationError',e=>reject(Error(e.error||'Kayıt hatası')));PushNotifications.register()});
 PushNotifications.addListener('pushNotificationActionPerformed',a=>onTap?.(a.notification?.data?.petId));
 return token;
}
