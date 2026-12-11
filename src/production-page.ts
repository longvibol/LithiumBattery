import {storage} from './local-storage';
import {Component,Input} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {estimate,fits} from './production';
interface RecordItem {id:string;name:string;model:string;source:string;notes:string;price:number;stock:number;status:string;date:string}
@Component({selector:'production-page',standalone:true,imports:[CommonModule,FormsModule],templateUrl:'./production.html'})
export class ProductionPage {
 private currentKind='Insulation paper'; @Input() set kind(v:string){this.currentKind=v;this.draft=null;this.query='';this.error=''} get kind(){return this.currentKind} query=''; error=''; draft:RecordItem|null=null; data:Record<string,RecordItem[]>={};
 qty=1;a=100;b=2;c=1000;price=0;pack=[70,40,150];box=[80,50,160];clearance=2;
 company='';model='';serial='';voltage=48;capacity=15;chemistry='LiFePO₄';
 constructor(){try{const x=JSON.parse(storage.getItem('lithium-production-v93')||'{}');if(x&&typeof x==='object'&&!Array.isArray(x))this.data=x}catch{this.error='Stored records could not be read.'}}
 get rows(){return (this.data[this.kind]||[]).filter(r=>Object.values(r).join(' ').toLowerCase().includes(this.query.toLowerCase()))}
 get result(){return estimate(this.kind,this.qty,this.a,this.b,this.c,this.price)}
 get fit(){return fits(this.pack,this.box,this.clearance)}
 get labels(){return this.kind==='Insulation paper'?['Area per piece (mm²)','Pieces per pack','Usable sheet area (mm²)']:this.kind==='Cell holders'?['Cells per pack','Positions per holder','Holder layers']:['Tape length per pass (mm)','Passes per pack','Roll length (mm)']}
 edit(r?:RecordItem){this.error='';this.draft=r?{...r}:{id:crypto.randomUUID(),name:'',model:'',source:'',notes:'',price:0,stock:0,status:'Pending',date:new Date().toISOString().slice(0,10)}}
 persist(rows:RecordItem[]){const next={...this.data,[this.kind]:rows};try{storage.setItem('lithium-production-v93',JSON.stringify(next));this.data=next;return true}catch{this.error='Unable to save to browser storage.';return false}}
 save(){const d=this.draft;if(!d)return;if(!d.name.trim()||![d.price,d.stock].every(v=>Number.isFinite(v)&&v>=0)||!Number.isInteger(d.stock)){this.error='Enter a name, valid price and whole stock quantity.';return}const rows=(this.data[this.kind]||[]).filter(r=>r.id!==d.id);if(this.persist([...rows,{...d}]))this.draft=null}
 remove(r:RecordItem){if(confirm('Delete this record?'))this.persist((this.data[this.kind]||[]).filter(x=>x.id!==r.id))}
 download(name:string,text:string,type:string){const u=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 export(){this.download('production-records.json',JSON.stringify(this.data,null,2),'application/json')}
 label(){if(!this.company.trim()||!this.serial.trim()||![this.voltage,this.capacity].every(v=>Number.isFinite(v)&&v>0)){this.error='Enter company, serial and positive ratings.';return}this.download('battery-label.txt',`${this.company}\n${this.model}\n${this.chemistry}\n${this.voltage} V nominal | ${this.capacity} Ah | ${this.voltage*this.capacity} Wh\nSerial: ${this.serial}\nDraft label — verify ratings and regulatory markings.`, 'text/plain')}
}
