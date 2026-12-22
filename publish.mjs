import fs from 'node:fs';
const src='site/';
const read=file=>fs.readFileSync(src+file,'utf8');
const previous=JSON.parse(read('prices.json'));
const data=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
if(!data||typeof data.checkedAt!=='string'||new Date(data.checkedAt).toISOString()!==data.checkedAt||
 data.checkedAt<previous.checkedAt||Date.parse(data.checkedAt)>Date.now()+600000||Date.now()-Date.parse(data.checkedAt)>86400000||
 !Array.isArray(data.rows)||data.rows.length!==47||
 data.rows.some((row,i)=>!Array.isArray(row)||row.length!==5||row[0]!==previous.rows[i][0]||
 row.slice(1).some(n=>!Number.isSafeInteger(n)||n<=0||n>30000)))throw Error('Cannot confirm the customer price list. Keeping the last publication.');
const html=read('index.html');
const find=/window\.tariff=(\{[\s\S]*?\});/;
const t=JSON.parse(html.match(find)[1]);
for(const [i,row] of t.rates.entries()){
 if(row[0]!==data.rows[i][0])throw Error('Unexpected market');
 row.splice(3,4,...data.rows[i].slice(1));
}
const page=html.replace(find,()=> 'window.tariff='+JSON.stringify(t)+';')
 .replace(/let verifiedAt="[^"]+"/,()=> 'let verifiedAt="'+data.checkedAt+'"');
if(!page.includes('let verifiedAt="'+data.checkedAt+'"'))throw Error('Missing version');
fs.writeFileSync(src+'index.html',page);
fs.writeFileSync(src+'prices.json',JSON.stringify({checkedAt:data.checkedAt,rows:data.rows}));
console.log('Checked 47 markets / 188 customer rates',data.checkedAt);
