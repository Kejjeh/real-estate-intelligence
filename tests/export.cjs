const assert = require('node:assert/strict');
require('../site/export.js');
const {csv, workbook} = globalThis.Exports;
const rows = [['Place', 'Number', 'Text', 'Missing'],['Albany, "NY"', -5.25, '=2+2', NaN],['A&B <C>', 0, '   -x', null]];
assert.equal(csv(rows), '\uFEFF"Place","Number","Text","Missing"\r\n"Albany, ""NY""",-5.25,"\'=2+2",""\r\n"A&B <C>",0,"\'   -x",""');
assert.throws(()=>workbook([['x'.repeat(32768)]]), RangeError);
assert.throws(()=>workbook([Array(16385)]), RangeError);
async function test(){
 const x=workbook(rows);
 assert.match(x.type,/spreadsheetml.sheet$/);
 const buf=Buffer.from(await x.arrayBuffer());
 assert.equal(buf.readUInt32LE(0),0x04034b50);
 assert.equal(buf.readUInt32LE(buf.length-22),0x06054b50);
 const n=buf.readUInt16LE(buf.length-12);
 assert.equal(n,5);
 let p=buf.readUInt32LE(buf.length-6);
 let sheet;
 for(let k=0;k<n;k++){
  assert.equal(buf.readUInt32LE(p),0x02014b50);
  const length=buf.readUInt16LE(p+28),offset=buf.readUInt32LE(p+42);
  const path=buf.toString('utf8',p+46,p+46+length);
  assert.equal(buf.readUInt32LE(offset),0x04034b50);
  assert.equal(path,buf.toString('utf8',offset+30,offset+30+length));
  const start=offset+30+length,data=buf.subarray(start,start+buf.readUInt32LE(p+20));
  let crc=0xffffffff;
  for(const v of data){
   crc ^= v;
   for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  assert.equal((~crc)>>>0,buf.readUInt32LE(p+16));
  if(path==='xl/worksheets/sheet1.xml')sheet=data.toString('utf8');
  p+=46+length;
 }
 assert.equal(p,buf.length-22);
 assert.match(sheet,/<autoFilter ref="A1:D3"\/>/);
 assert.match(sheet,/<c r="B2"><v>-5\.25<\/v><\/c>/);
 assert.match(sheet,/<c r="C2" t="inlineStr"><is><t xml:space="preserve">=2\+2/);
 assert.match(sheet,/A&amp;B &lt;C&gt;/);
 assert(!sheet.includes('<f>'));
 console.log('Export checks passed. CSV escaping, Excel ZIP directory, CRCs, literal strings and numbers reconciled.');
}
test().catch(e=>{console.error(e);process.exitCode=1});

