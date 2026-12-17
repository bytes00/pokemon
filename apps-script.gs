// Sheet > Extensions > Apps Script. Set SECRET, then Deploy > Web app (execute as Me, access: Anyone).
const SECRET='change-me';
function doPost(e){
  const d=JSON.parse(e.postData.contents);
  const out=o=>ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  if(d.secret!==SECRET)return out({ok:false,error:'Bad secret'});
  const s=SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if(!s.getLastRow())s.appendRow(['Timestamp','Game','Card Name','Set & Code','Language','Rarity','Raw Market Price (USD)','PSA 9 Price (USD)','PSA 10 Price (USD)','Source URL','Notes']);
  s.appendRow(d.row.map(v=>/^[=+\-@]/.test(v)?"'"+v:v));
  return out({ok:true});
}
