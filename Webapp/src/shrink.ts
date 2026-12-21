export function shrinkPlan(w:number,h:number,l:number,allow:number,extra:number,ratio:number,mode:string,sizes:number[],price:number){
 if(![w,h,l].every(v=>Number.isFinite(v)&&v>0)||!Number.isFinite(allow)||allow<5||allow>10||!Number.isFinite(extra)||extra<20||extra>40||!Number.isFinite(ratio)||ratio<=0||ratio>=100||!Number.isFinite(price)||price<0)return null;
 const flat=(w+h)*(1+allow/100),cut=l+extra;
 const selected=sizes.filter(v=>Number.isFinite(v)&&v>=flat-1e-9).sort((a,b)=>a-b)[0]??null;
 const retained=mode==='reduction'?1-ratio/100:ratio/100;
 return {flat,cut,selected,shrunk:selected===null?null:selected*retained,cost:selected===null?null:cut/1000*price};
}
