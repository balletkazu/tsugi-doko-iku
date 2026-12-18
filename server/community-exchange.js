const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const badRequest=(message='内容を確認してください。')=>Object.assign(new Error(message),{status:400});
const identifier=value=>{
  if(typeof value!=='string'||!uuid.test(value))throw badRequest();
  return value.toLowerCase();
};
const rpc=(db,name,body={})=>db(`rpc/${name}`,{method:'POST',body});
const tripAction=name=>(db,_user,data)=>rpc(db,name,{item:identifier(data.id)});

export const exchangeActions={
  async exchangeState(db){
    const [connections,trips]=await Promise.all([
      rpc(db,'travel_exchange_connections'),rpc(db,'travel_exchange_trips')
    ]);
    return {...connections,trips};
  },
  exchangeFriendCode(db,_user,data){
    if(!['create','renew','revoke'].includes(data.change))throw badRequest();
    return rpc(db,'travel_friend_code',{change_code:data.change});
  },
  exchangeRequest:(db,_user,data)=>rpc(db,'travel_request_friend_code',{invitation:identifier(data.code)}),
  exchangeRespond(db,_user,data){
    if(typeof data.accept!=='boolean')throw badRequest();
    return rpc(db,'travel_respond_friendship',{request:identifier(data.id),accept_request:data.accept});
  },
  exchangeRemove:(db,_user,data)=>rpc(db,'travel_remove_friendship',{other:identifier(data.id)}),
  exchangeTripCreate(db,_user,data){
    if(typeof data.prefecture!=='string'||!/^JP-(?:0[1-9]|[1-3][0-9]|4[0-7])$/.test(data.prefecture)
      ||typeof data.date!=='string'||!/^20\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(data.date)
      ||new Date(`${data.date}T00:00:00Z`).toISOString().slice(0,10)!==data.date)throw badRequest('日付と都道府県を確認してください。');
    return rpc(db,'travel_create_friend_trip',{item:identifier(data.id),day:data.date,prefecture:data.prefecture});
  },
  exchangeTripJoin:tripAction('travel_join_companion'),
  exchangeTripLeave:tripAction('travel_leave_companion'),
  exchangeTripCancel:tripAction('travel_cancel_companion_trip')
};
