const assert=require('node:assert/strict'),fs=require('node:fs');
global.window={};require('../assets/model.js');
const {calculate,generate}=require('../assets/report.js');
const month='2026-11',end='2026-12-01 00:00:00';
const base={id:1,priority:5,opened:'2026-11-30 08:00:00',started:'2026-11-30 09:00:00',own:'2026-11-30 09:00:00',due:'2026-11-30 12:00:00',category:'A & B <teste>',paused:0};
const rows=[{...base,solved:base.due,reopened:'2026-12-02 10:00:00',answered:end,score:4},
 {...base,id:2,solved:end},{...base,id:3,priority:4,solved:base.due,answered:base.due,score:3},
 {...base,id:4,priority:3,solved:base.due,answered:base.due,score:5},
 {...base,id:5,priority:2,solved:base.due}];
const calc=(r,d)=>calculate(month,end,r,d);
const m=calc([...rows,rows[0]]);
assert.deepEqual(m.metrics.map(r=>r.slice(3,5)),[[1,2],[1,1],[1,1],[1,1],['—',4],[1,2]]);
assert.equal(m.metrics[4][6],'Em revisão');
assert.equal(calc(rows,{1:{reason:'sim',note:'x'}}).metrics[4][3],1);
assert.equal(calc(rows,{1:{reason:'nao',note:'x'}}).metrics[4][3],0);
const next=calculate('2026-12','2027-01-01 00:00:00',rows);
assert.equal(next.metrics[0][4],0);assert.equal(next.metrics[4][4],1);assert.equal(next.metrics[5][3],1);
assert.equal(calc([]).metrics[0][6],'Sem base');
assert.equal(calc([{...base,due:null}]).details.length,1);
assert.equal(calc([{...base,priority:6}]).metrics[0][4],0);
assert.deepEqual(m.starts[0],[2,0,0]);
const twenty=Array.from({length:20},(_,i)=>({...base,id:i+1,solved:i<18?base.due:'2026-11-30 12:00:01',score:i<16?4:1,answered:base.due,refused:i===0}));
const exact=calc(twenty,{1:{reason:'sim',note:'x'}});
for(const i of [0,4,5])assert.equal(exact.metrics[i][6],'Atingida');
console.log('OK');
if(process.argv[2]) (async()=>{
 m.demo=true;
 for(const i of [0,1]){
 const b=generate(window.ufModels[i],m,month,end,i);
 fs.writeFileSync(process.argv[2]+(i?'.xlsx':'.docx'),Buffer.from(await b.arrayBuffer()));
 }
})();

// Export edge cases with fictional data only.
const sample={...base,category:'Entidade > Sistema A > Login',solved:'2026-11-30 12:00:01',
 last_solution:'2026-11-30 12:00:01',start_sec:3600,solve_sec:14401,late_sec:1,
 title:'=TESTE <exemplo>',technicians:'Técnico A, Técnico B',teams:'Grupo A',paused:60};
const testExports=async()=>{
 for(const input of [[],[sample],[sample,{...sample,id:2,solved:null,late_sec:90000}]]){
  const report=calc(input);
  const doc=await generate(window.ufModels[0],report,month,end,0).text();
  const wb=await generate(window.ufModels[1],report,month,end,1).text();
  assert.ok(doc.includes('word/charts/chart3.xml'));
  assert.ok(wb.includes('sheet15.xml'));
  assert.ok(!doc.includes('{{')&&!wb.includes('{{'));
  if(input.length){
   assert.ok(wb.includes('00:00:01')&&wb.includes('04:00:01'));
   assert.ok(wb.includes('<t>=TESTE &lt;exemplo&gt;</t>'));
   assert.equal(report.metrics[0][3],0);
   assert.equal(report.metrics[0][4],input.length);
  }
  if(input.length===2)assert.ok(wb.includes('25:00:00'));
 }
 console.log('OK: exportações, atraso, nomes e títulos');
};
testExports().catch(e=>{console.error(e);process.exitCode=1;});
