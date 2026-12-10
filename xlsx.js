// Local XLSX reader: ZIP central directory + native deflate + namespace-aware XML.
const xml=s=>{const d=new DOMParser().parseFromString(s,'application/xml');if(d.getElementsByTagName('parsererror').length)throw Error('엑셀 XML 형식을 읽을 수 없습니다.');return d;};
const els=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
export async function readWorkbook(buffer){
 const view=new DataView(buffer),bytes=new Uint8Array(buffer),files=new Map();let end=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(view.getUint32(i,true)===0x06054b50){end=i;break;}
 if(end<0)throw Error('올바른 .xlsx 파일이 아닙니다. .xls 파일은 .xlsx로 저장해 주세요.');
 let pos=view.getUint32(end+16,true),total=0;
 for(let i=0;i<view.getUint16(end+10,true);i++){
 if(view.getUint32(pos,true)!==0x02014b50)throw Error('손상된 ZIP 파일입니다.');
 const method=view.getUint16(pos+10,true),size=view.getUint32(pos+20,true),unpacked=view.getUint32(pos+24,true),nl=view.getUint16(pos+28,true),extra=view.getUint16(pos+30,true),comment=view.getUint16(pos+32,true),offset=view.getUint32(pos+42,true);total+=unpacked;
 if(total>60*1024*1024)throw Error('압축 해제된 엑셀 데이터는 60MB 이하만 지원합니다.');
 const name=new TextDecoder().decode(bytes.slice(pos+46,pos+46+nl));const start=offset+30+view.getUint16(offset+26,true)+view.getUint16(offset+28,true);
 files.set(name,async()=>{const data=bytes.slice(start,start+size);if(method===0)return new TextDecoder().decode(data);if(method!==8)throw Error('지원하지 않는 엑셀 압축 방식입니다.');const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return new Response(stream).text();});pos+=46+nl+extra+comment;
 }
 const read=async name=>{if(!files.has(name))throw Error('엑셀 구성 파일이 없습니다: '+name);return xml(await files.get(name)());};
 const shared=files.has('xl/sharedStrings.xml')?els(await read('xl/sharedStrings.xml'),'si').map(si=>els(si,'t').map(t=>t.textContent).join('')):[];
 const book=await read('xl/workbook.xml'),rels=await read('xl/_rels/workbook.xml.rels');const targets=new Map(els(rels,'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
 const sheets=[];for(const sheet of els(book,'sheet')){
 const target=targets.get(sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'));if(!target)continue;
 const filename=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'');const doc=await read(filename);const rows=[];
 for(const row of els(doc,'row')){const result=[];for(const c of els(row,'c')){const letters=(c.getAttribute('r')||'').replace(/\d/g,'');let col=0;for(const ch of letters)col=col*26+ch.charCodeAt(0)-64;const type=c.getAttribute('t'),v=els(c,'v')[0]?.textContent??'';result[col-1]=type==='s'?shared[Number(v)]??'':type==='inlineStr'?els(c,'t').map(t=>t.textContent).join(''):v;}rows.push(result);}
 sheets.push({name:sheet.getAttribute('name'),rows});}return sheets;
}
