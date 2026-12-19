const kinds={trip:'trips',journal:'journals'};
const limits={title:100,date:10,place:120,body:4000,transport:2000,mood:30};
export const notebookId=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export const validNotebookKind=value=>Object.hasOwn(kinds,value);

export function notebookText(kind,record){
  if(!validNotebookKind(kind)||!record||typeof record!=='object')throw new Error('記録を選び直してください。');
  const contents=Object.fromEntries(Object.entries(limits).map(([key,max])=>{
    const value=record[key]??'';
    if(typeof value!=='string'||value.includes('\0')||value.length>max)throw new Error('この記録の文章の長さと内容を確認してください。');
    return [key,value.trim()];
  }));
  if(!contents.title)throw new Error('タイトルを入力してください。');
  if(contents.date){
    const date=new Date(contents.date+'T00:00:00Z');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(contents.date)||contents.date.startsWith('0000')||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==contents.date)
      throw new Error('記録の日付を確認してください。');
  }
  if(kind==='trip')contents.mood='';
  else contents.transport='';
  return contents;
}

export function sameNotebookText(first,second){
  return Object.keys(limits).every(key=>first[key]===second[key]);
}

export function addNotebookCopy(records,copy,{newId,now}){
  const {kind,item}=copy;
  if(typeof item!=='string'||!notebookId.test(item))throw new Error('取り込む記録が見つかりません。');
  const contents=notebookText(kind,copy.contents);
  const group=kinds[kind],values=records[group]??[];
  const related=values.filter(record=>record.id===item||record.notebookCopyOf===item);
  if(related.some(record=>{
    try{return sameNotebookText(notebookText(kind,record),contents);}catch{return false;}
  }))return {records,result:'already'};
  const conflict=related.length>0;
  const imported={id:conflict?newId:item,...contents,notebookCopyOf:item,photos:[],updatedAt:now};
  return {records:{...records,[group]:[imported,...values]},result:conflict?'copy':'added'};
}
