import {notebookId,notebookText,validNotebookKind} from '../public/notebook-copy.js';

const bad=()=>Object.assign(new Error('Invalid notebook copy'),{status:400});
const rpc=(db,name,body)=>db('rpc/'+name,{method:'POST',body});
function target(data){
  if(typeof data.item!=='string'||!notebookId.test(data.item)||!validNotebookKind(data.kind)||
    !Number.isInteger(data.revision)||data.revision<0||data.revision>2147483647)throw bad();
  return {target:data.item,entry_kind:data.kind,expected:data.revision};
}

export const syncActions={
  syncList:db=>rpc(db,'travel_notebook_copies',{}),
  syncSave(db,_user,data){
    const key=target(data);
    let payload;
    try{payload=notebookText(data.kind,data.contents);}catch{throw bad();}
    return rpc(db,'travel_save_notebook_copy',{...key,payload});
  },
  syncRemove:(db,_user,data)=>rpc(db,'travel_delete_notebook_copy',target(data))
};
