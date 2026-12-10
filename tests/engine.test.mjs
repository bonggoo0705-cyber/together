import test from 'node:test';
import assert from 'node:assert/strict';
import {arrange,participants,rules,gender} from '../engine.js';
const roster=(n,f)=>Array.from({length:n},(_,i)=>({id:String(i),name:'참여자'+i,gender:i<f?'F':'M'}));
function check(result,people,count){assert.equal(result.length,count);assert.equal(new Set(result.flat().map(p=>p.id)).size,people.length);assert.equal(result.flat().length,people.length);assert.ok(Math.max(...result.map(g=>g.length))-Math.min(...result.map(g=>g.length))<=1);const f=result.map(g=>g.filter(p=>p.gender==='F').length);assert.ok(f.every(n=>n<=2));assert.equal(f.filter(n=>n===1).length,people.filter(p=>p.gender==='F').length%2);}
test('참여 열은 숫자 1과 문자열 1만 선택한다',()=>{const p=participants([['이름','12월','성별'],['가',1,'여'],['나','1','남'],['다',0,'여'],['라','','']],0,1,2);assert.deepEqual(p.map(x=>[x.name,x.gender]),[['가','F'],['나','M']]);assert.equal(gender('female'),'F');});
test('짝수·홀수 여성과 균등 배정: 여러 인원 구성 반복',()=>{for(let n=1;n<=28;n++)for(let count=1;count<=Math.min(n,7);count++)for(let f=0;f<=Math.min(n,count*2);f++){const people=roster(n,f);let r;try{r=arrange(people,count);}catch(e){assert.match(e.message,/동시에 만족/);continue;}check(r,people,count);}});
test('같은 조 전이 관계와 다른 조 조건을 모두 지킨다',()=>{const p=roster(16,4);for(let i=0;i<20;i++){const r=arrange(p,4,[['0','4'],['4','5']],[['0','1','6']]);check(r,p,4);const team=id=>r.findIndex(g=>g.some(p=>p.id===id));assert.equal(team('0'),team('5'));assert.notEqual(team('0'),team('1'));assert.notEqual(team('1'),team('6'));}});
test('상충하는 조건은 명확히 거부한다',()=>assert.throws(()=>arrange(roster(6,2),2,[['0','2'],['2','3']],[['0','3']]),/충돌/));
test('성별 미지정과 불가능한 조 크기를 거부한다',()=>{assert.throws(()=>arrange([{id:'a',name:'가',gender:'U'}],1),/성별/);assert.throws(()=>arrange(roster(8,6),2),/최소 3개/);assert.throws(()=>arrange(roster(6,2),3,[['0','2','3']]),/최대 인원/);});
test('모든 인원을 서로 다른 조로 배치하는 조건',()=>{assert.throws(()=>arrange(roster(6,2),2,[],[['0','1','2']]),/동시에 만족/);});
test('이름 조건 검증',()=>{const p=roster(4,2);assert.deepEqual(rules('참여자0, 참여자1',p),[['0','1']]);assert.throws(()=>rules('참여자0, 없음',p),/없는 이름/);assert.throws(()=>rules('참여자0',p),/2명/);assert.throws(()=>rules('',[...p,{...p[0],id:'other'}]),/동명이인/);});


