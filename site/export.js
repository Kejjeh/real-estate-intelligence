/* Dependency-free exports. Preserve numeric cells and encode all strings as literal text. */
(function (root) {
  'use strict';
  const numeric=v=>typeof v==="number"&&Number.isFinite(v);
  const clean=v=>v==null||typeof v==="number"&&!numeric(v)?"":String(v);
  const text=v=>clean(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').replace(/_x([\da-fA-F]{4})_/g,'_x005F_x$1_').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  function csv(rows) {
    return '\uFEFF'+rows.map(row=>row.map(v=>{
      if(numeric(v))return v;
      let s=clean(v);
      if(/^(?:[\t\r\n]|\s*[+\-=@])/u.test(s))s="'"+s;
      return '"'+s.replaceAll('"','""')+'"';
    }).join(',')).join('\r\n');
  }
  const crcTable=new Uint32Array(256);
  for(let n=0;n<256;n++){
    let t=n;
    for(let j=0;j<8;j++)t=(t>>>1)^((t&1)?0xedb88320:0);
    crcTable[n]=t;
  }
  function crc32(data){
    let n=0xffffffff;
    for(const byte of data)n=(n>>>8)^crcTable[(n^byte)&255];
    return (n^0xffffffff)>>>0;
  }
  function archive(files) {
    const encode=s=>new TextEncoder().encode(s);
    const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)];
    let offset=0,centralSize=0;
    const contents=[],central=[];
    for(const [path,xml] of Object.entries(files)) {
      const file=encode(path),data=encode(xml),size=data.byteLength;
      const common=[...u16(20),...u16(0),...u16(0),...u16(0),...u16(33),...u32(crc32(data)),...u32(size),...u32(size),...u16(file.length),...u16(0)];
      const entry=new Uint8Array([...u32(0x04034b50),...common,...file]);
      const ref=new Uint8Array([...u32(0x02014b50),...u16(20),...common,...Array(10).fill(0),...u32(offset),...file]);
      contents.push(entry,data);central.push(ref);
      offset+=entry.length+size;centralSize+=ref.length;
    }
    const end=new Uint8Array([...u32(0x06054b50),...u32(0),...u16(central.length),...u16(central.length),...u32(centralSize),...u32(offset),...u16(0)]);
    return new Blob([...contents,...central,end],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
  }
  function column(i) {
    let s='';
    for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;
    return s;
  }
  function workbook(rows) {
    const ss='http://schemas.openxmlformats.org/spreadsheetml/2006/main',doc='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006';
    const rel=(type,path)=>'<Relationships xmlns="'+pkg+'/relationships"><Relationship Id="rId1" Type="'+doc+'/'+type+'" Target="'+path+'"/></Relationships>';
    const width=rows.reduce((m,r)=>Math.max(m,r.length),1);
    if(rows.length>1048576||width>16384)throw new RangeError("Sheet exceeds Excel row or column limit.");
    const data=rows.map((row,y)=>'<row r="'+(y+1)+'">'+row.map((v,x)=>{
      const start='<c r="'+column(x)+(y+1)+'"';
      if(numeric(v))return start+'><v>'+v+'</v></c>';
      if(clean(v).length>32767)throw new RangeError('Text exceeds Excel cell size.');
      return start+' t="inlineStr"><is><t xml:space="preserve">'+text(v)+'</t></is></c>';
    }).join('')+'</row>').join('');
    return archive({
      '[Content_Types].xml':'<Types xmlns="'+pkg+'/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      '_rels/.rels':rel('officeDocument','xl/workbook.xml'),
      'xl/_rels/workbook.xml.rels':rel('worksheet','worksheets/sheet1.xml'),
      'xl/workbook.xml':'<workbook xmlns="'+ss+'" xmlns:r="'+doc+'"><sheets><sheet name="Research" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+ss+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="'+width+'" width="22" customWidth="1"/></cols><sheetData>'+data+'</sheetData><autoFilter ref="A1:'+column(width-1)+Math.max(1,rows.length)+'"/></worksheet>'
    });
  }
  function save(name,rows,xlsx=false) {
    const blob=xlsx?workbook(rows):new Blob([csv(rows)],{type:"text/csv;charset=utf-8"});
    const link=document.createElement('a');
    link.download=name.replace(/\.(csv|xlsx)$/i,'')+(xlsx?'.xlsx':'.csv');
    link.href=URL.createObjectURL(blob);
    document.body.appendChild(link);
    link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),10000);
  }
  root.Exports={save,workbook,csv};
})(typeof window==='undefined'?globalThis:window);

