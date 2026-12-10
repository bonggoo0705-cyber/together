export function gender(value){const s=String(value??'').trim().toLowerCase();return ['여','여성','여자','f','female'].includes(s)?'F':['남','남성','남자','m','male'].includes(s)?'M':'U';}
export function participants(rows,nameIndex,columnIndex,genderIndex=-1){return rows.slice(1).filter(r=>String(r[columnIndex]??'').trim()==='1').map((r,i)=>({id:'excel-'+i,name:String(r[nameIndex]??'').trim(),gender:gender(r[genderIndex])})).filter(p=>p.name);}
export function rules(text,people){const byName=new Map();people.forEach(p=>{if(byName.has(p.name))throw Error('동명이인이 있습니다. 명단에서 이름을 구분해 주세요: '+p.name);byName.set(p.name,p.id);});return text.split(/\r?\n/).filter(s=>s.trim()).map(line=>{const names=line.split(/[,，]/).map(s=>s.trim()).filter(Boolean);if(names.length<2)throw Error('조건은 한 줄에 2명 이상 입력해 주세요: '+line);return [...new Set(names.map(n=>{if(!byName.has(n))throw Error('참여 명단에 없는 이름입니다: '+n);return byName.get(n);} ))];});}
export function arrange(people,count,together=[],apart=[],random=Math.random){
 if(!people.length)throw Error('참여자를 먼저 추가해 주세요.');
 if(!Number.isInteger(count)||count<1||count>people.length)throw Error('조 개수는 1부터 참여자 수 사이의 정수여야 합니다.');
 if(people.some(p=>!['F','M'].includes(p.gender)))throw Error('모든 참여자의 성별을 지정해 주세요.');
 const parent=new Map(people.map(p=>[p.id,p.id]));if(parent.size!==people.length)throw Error('참여자 ID가 중복됩니다.');
 const find=x=>{if(!parent.has(x))throw Error('조건에 없는 참여자가 포함되어 있습니다.');return parent.get(x)===x?x:find(parent.get(x));};
 together.forEach(row=>row.slice(1).forEach(x=>parent.set(find(x),find(row[0]))));
 const blocks=new Map();people.forEach(p=>{let root=find(p.id);if(!blocks.has(root))blocks.set(root,{id:root,people:[],female:0,avoid:new Set()});let b=blocks.get(root);b.people.push(p);b.female+=p.gender==='F'?1:0;});
 apart.forEach(row=>{for(let i=0;i<row.length;i++)for(let j=i+1;j<row.length;j++){let a=find(row[i]),b=find(row[j]);if(a===b)throw Error('같은 조와 다른 조 조건이 서로 충돌합니다.');blocks.get(a).avoid.add(b);blocks.get(b).avoid.add(a);}});
 const female=people.filter(p=>p.gender==='F').length;
 if(Math.ceil(female/2)>count)throw Error('여성 2명씩 배정하려면 최소 '+Math.ceil(female/2)+'개 조가 필요합니다.');
 const min=Math.floor(people.length/count),max=Math.ceil(people.length/count);
 const list=[...blocks.values()].map(b=>({...b,tie:random()})).sort((a,b)=>b.people.length-a.people.length||b.avoid.size-a.avoid.size||b.female-a.female||a.tie-b.tie);
 if(list.some(b=>b.people.length>max))throw Error('같은 조로 묶인 인원이 한 조의 최대 인원('+max+'명)을 초과합니다.');
 const teams=Array.from({length:count},()=>({people:[],female:0,ids:new Set()}));let nodes=0,limited=false;
 function visit(index){const remaining=list.slice(index);if(teams.filter(t=>t.female===1).length>remaining.reduce((n,b)=>n+b.female,0)+female%2)return false;if(teams.reduce((n,t)=>n+Math.max(0,min-t.people.length),0)>remaining.reduce((n,b)=>n+b.people.length,0))return false;if(++nodes>400000){limited=true;return false;}if(index===list.length){let singles=teams.filter(t=>t.female===1).length;return teams.every(t=>t.people.length>=min)&&singles===female%2;}
 const b=list[index];const order=teams.map((t,i)=>({t,i,tie:random()})).sort((a,c)=>(b.female===1?Number(c.t.female===1)-Number(a.t.female===1):0)||a.t.people.length-c.t.people.length||a.tie-c.tie);let empty=false;
 for(const {t} of order){if(!t.people.length){if(empty)continue;empty=true;}if(t.people.length+b.people.length>max||t.female+b.female>2||[...b.avoid].some(id=>t.ids.has(id)))continue;
 t.people.push(...b.people);t.female+=b.female;t.ids.add(b.id);if(visit(index+1))return true;t.people.splice(t.people.length-b.people.length);t.female-=b.female;t.ids.delete(b.id);if(limited)return false;}return false;}
 if(!visit(0))throw Error(limited?'조건 탐색 한도에 도달했습니다. 조건을 줄이거나 다시 시도해 주세요.':'조 인원 균등 배정·성별 배정·지정 조건을 동시에 만족할 수 없습니다. 조 개수나 조건을 변경해 주세요.');
 return teams.map(t=>t.people.sort((a,b)=>a.gender.localeCompare(b.gender,'en')));
}
