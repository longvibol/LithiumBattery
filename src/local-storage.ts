const prefix='lithium-';
function status(message:string){const el=document.getElementById('sync-status');if(el)el.textContent=message;}
export const storage={
 getItem(key:string):string|null {try{return localStorage.getItem(key)}catch{return null}},
 setItem(key:string,value:string){try{localStorage.setItem(key,value);status('Saved on this browser')}catch{status('SAVE FAILED — browser storage unavailable or full');alert('Could not save. Browser storage is unavailable or full. Keep this page open and export any available records.');}}
};
export function backup(){try{const records:Record<string,string>=Object.create(null);for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith(prefix)){const value=localStorage.getItem(key);if(value!==null)records[key]=value;}}const url=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='lithium-community-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{alert('Could not export browser storage.');}}
