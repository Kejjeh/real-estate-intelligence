const fs=require('node:fs');
const path=require('node:path');
const {rows,notes}=require('../site/registry.js');
const lines=['# Data sources and assumptions','','[Data Provided by Zillow Group.](https://www.zillow.com/research/data/) Housing market inputs also use the [Redfin Data Center](https://www.redfin.com/news/data-center/). Derived research estimates are subject to source terms.','',notes[0][1],'',
  'Start with the [warehouse guide](docs/warehouse.md) for Census geography, public refreshes, gaps and optional private inputs. The [benchmark audit](docs/audit.md) covers reconciliation, sample sizes, checks and limitations. Public sources may be revised. Preserve vintage metadata before updating.', '',
  '## Variable register','',
  '| Variable and source | Coverage | Classification | Construction and caveat |',
  '|---|---|---|---|'];
for(const [title,flag,date,body,links] of rows){
  const sources=links.map(([name,url])=>'['+name+']('+url+')').join(', ');
  lines.push('| **'+title+'** · '+sources+' | '+date+' | '+flag+' | '+body+' |');
}
lines.push('','## December 2026 benchmark','');
for(const [title,body] of notes.slice(1))lines.push('### '+title,'',body,'');
lines.push('This register is generated from [the source definitions](site/registry.js). Update them there and run '+String.fromCharCode(96)+'node legacy/registry.cjs'+String.fromCharCode(96)+' to keep the page and document aligned.','');
const document=lines.join('\n'),file=path.resolve(__dirname,'../DATA_SOURCES.md');
if(process.argv.includes('--check')){
  if(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')!==document)throw Error('Regenerate DATA_SOURCES.md from registry.js');
}else fs.writeFileSync(file,document);
console.log(rows.length+' source entries and '+notes.length+' assumption sections.');


