export function estimate(kind:string, qty:number, a:number,b:number,c:number,price:number){
 if(![qty,a,b,c,price].every(Number.isFinite)||!Number.isInteger(qty)||qty<1||a<=0||b<=0||c<=0||price<0)return null;
 let units=0;let detail='';
 switch(kind){case 'Insulation paper': units=Math.ceil(qty*a*b/c);detail='Sheets (area-only lower bound; cutting layout not checked)';break;
 case 'Cell holders': units=qty*Math.ceil(a/b)*Math.ceil(c);detail='Holder pieces (positions per holder; verify geometry)';break;
 case 'Insulation tape': units=Math.ceil(qty*a*b/c);detail='Rolls (length estimate; no cutting losses)';break;
 case 'Battery enclosures': units=qty;detail='Enclosures';break;
 default:return null;}return {units,detail,cost:units*price};
}
export function fits(pack:number[],box:number[],clearance:number){return pack.length===3&&box.length===3&&[...pack,...box].every(x=>Number.isFinite(x)&&x>0)&&Number.isFinite(clearance)&&clearance>=0&&pack.every((x,i)=>x+2*clearance<=box[i]);}
