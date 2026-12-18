// Optional PostgreSQL/RLS integration. Set PGLITE_MODULE to an installed PGlite entrypoint.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';

const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite();
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const [author,reader,stranger,draftId,textId,rejectedId]=[1,2,3,4,5,6].map(id);
const sample='/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCAAGAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAL/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCQCk9//9k=';
const jpeg=Buffer.from(sample,'base64');
const value=async (sql,args=[])=>Object.values((await db.query(sql,args)).rows[0])[0];
const use=async(role,user='')=>{
  await db.exec('reset role');
  await value("select set_config('request.jwt.claim.sub',$1,false)",[user]);
  await db.exec({authenticated:'set role authenticated',service_role:'set role service_role',anon:'set role anon'}[role]);
};
const save=(item=draftId,image=sample,width=8,height=6,kind='photo',title='旅先の写真',caption='水色の風景')=>
  value('select travel_create_draft($1,$2,$3,$4,$5,$6,$7,$8)',[item,kind,title,'旅の思い出',image,width,height,caption]);
const photo=(item=draftId)=>value('select travel_read_post_photo($1)',[item]);
const request=scope=>value('select travel_request_publication($1,$2)',[draftId,scope]);
const review=(token,approved=true)=>value('select travel_review_publication($1,$2,$3)',[draftId,token,approved]);

try{
  await db.exec(`create role anon;create role authenticated;create role service_role;
    create schema auth;create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated,anon;
    insert into auth.users values ('${author}'),('${reader}'),('${stranger}');`);
  const migrations=new URL('../database/',import.meta.url);
  for(const migration of (await readdir(migrations)).filter(name=>/^00[1-7]_.*\.sql$/.test(name)).sort()){
    await db.exec(await readFile(new URL(migration,migrations),'utf8'));
  }
  for(const user of [author,reader,stranger]){
    await use('authenticated',user);
    await db.query("insert into travel_profiles(id,display_name) values($1,'旅人')",[user]);
  }

  await use('authenticated',author);
  assert.equal(await save(),draftId);
  assert.equal(await save(),draftId);
  assert.equal(await photo(),sample);
  assert.equal(await value('select count(*)::int from travel_post_photos where post_id=$1',[draftId]),1);
  assert.equal(await value('select description from travel_post_photos where post_id=$1',[draftId]),'水色の風景');
  assert.equal(await save(textId,null,null,null,'journal','歩いた日',''),textId);
  assert.equal(await photo(textId),null);
  await assert.rejects(save(draftId,sample,8,6,'photo','別の写真'),/could not be saved/);
  await assert.rejects(db.query('select jpeg from travel_private.post_photo_content'),/permission denied/);

  const exif=Buffer.from('ffe10008457869660000','hex');
  const jpgWithExif=Buffer.concat([jpeg.subarray(0,2),exif,jpeg.subarray(2)]).toString('base64');
  const jpgWithLateExif=Buffer.concat([jpeg.subarray(0,-2),exif,jpeg.subarray(-2)]).toString('base64');
  const trailing=Buffer.concat([jpeg,Buffer.from('unwanted')]).toString('base64');
  const oversize=Buffer.alloc(245761).toString('base64');
  for(const image of [jpgWithExif,jpgWithLateExif,trailing,oversize,'dGVzdA==','data:image/jpeg;base64,'+sample]){
    await assert.rejects(save(rejectedId,image),/Invalid JPEG/);
  }
  await assert.rejects(save(rejectedId,sample,16,12),/Invalid JPEG/);
  assert.equal(await value('select count(*)::int from travel_posts where id=$1',[rejectedId]),0);

  await use('authenticated',reader);
  assert.equal(await photo(),null);
  await assert.rejects(save(),/could not be saved/);
  await use('anon');
  await assert.rejects(photo(),/permission denied/);
  await assert.rejects(save(),/permission denied/);

  await use('authenticated',author);
  await db.query('insert into travel_post_viewers(post_id,viewer) values($1,$2)',[draftId,reader]);
  const ticket=await request('restricted');
  assert.ok(ticket);
  await assert.rejects(db.query("update travel_post_photos set description='変更' where post_id=$1",[draftId]),/Withdraw/);
  await use('authenticated',reader);
  assert.equal(await photo(),null);
  await use('service_role');
  assert.equal(await review(ticket),true);
  await use('authenticated',reader);
  assert.equal(await photo(),sample);
  await use('authenticated',stranger);
  assert.equal(await photo(),null);

  await use('authenticated',author);
  await db.query('insert into travel_blocks(actor,target) values($1,$2)',[author,reader]);
  await use('authenticated',reader);
  assert.equal(await photo(),null);
  await use('authenticated',author);
  await db.query('delete from travel_blocks where target=$1',[reader]);
  await db.query('delete from travel_post_viewers where post_id=$1 and viewer=$2',[draftId,reader]);
  await use('authenticated',reader);
  assert.equal(await photo(),null);

  await use('authenticated',author);
  assert.equal(await value('select travel_withdraw_publication($1)',[draftId]),true);
  const publicTicket=await request('public');
  await use('service_role');
  assert.equal(await review(publicTicket),true);
  await use('authenticated',stranger);
  assert.equal(await photo(),sample);
  await use('authenticated',author);
  assert.equal(await value('select travel_withdraw_publication($1)',[draftId]),true);
  await use('authenticated',stranger);
  assert.equal(await photo(),null);

  await use('authenticated',author);
  assert.equal(await photo(),sample);
  await db.query('delete from travel_posts where id=$1',[draftId]);
  assert.equal(await photo(),null);
  await db.exec('reset role');
  assert.equal(await value('select count(*)::int from travel_private.post_photo_content'),0);
  console.log('PASS private JPEG upload, idempotence, metadata rejection, review, restricted visibility, blocking, withdrawal, and deletion.');
}finally{await db.close();}
