import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const dist=process.env.TEST_DIST?pathToFileURL(resolve(process.env.TEST_DIST)+'/'):new URL('../dist/',import.meta.url);
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.json':'application/json'};
const server=createServer(async(req,res)=>{
  try{
    const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
    const body=await readFile(new URL(name,dist));
    res.writeHead(200,{'Content-Type':mime[extname(name)]??'application/octet-stream'}).end(body);
  }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??undefined});
const origin=`http://127.0.0.1:${server.address().port}/`;
const friend={id:'12345678-1234-4000-8000-123456789abc',display_name:'湖辺の旅人'};
const me={id:'12345678-1234-4000-8000-123456789abd',display_name:'町歩きの旅人'};
let draft,asked,status='private';
const samples=[];
const notebookCopies=new Map();
function routeFor(user){
  let signedIn=false;
  return route=>{
    const {action,data}=route.request().postDataJSON();
    assert.equal(route.request().headers()['x-travel-action'],'1');
    samples.push([user.id,action,data]);
    let result=null;
    switch(action){
      case 'session':result={signedIn};break;
      case 'login':signedIn=true;result={signedIn};break;
      case 'logout':signedIn=false;result={signedIn};break;
      case 'timeline':{
        const mine=user===me;
        const post=draft&&{id:draft.id,author:me.id,name:me.display_name,kind:draft.kind,title:draft.title,
          body:draft.body,created_at:'2026-12-18T08:00:00Z',visibility:status,requested_visibility:status==='pending'?'restricted':null,
          published_at:status==='restricted'?'2026-12-18T08:00:00Z':null,photo:!!draft.photo,alt:draft.photo?.alt};
        result={profile:user.display_name,feed:!mine&&status==='restricted'?[post]:[],drafts:mine&&post?[post]:[],blocks:[],friends:[]};break;
      }
      case 'exchangeState':result={code:null,requests:[],friends:[user===me?friend:me],trips:[]};break;
      case 'draft':assert.equal(user,me);draft=data;result=draft.id;break;
      case 'publish':assert.equal(user,me);asked=data.friend;status='pending';result='review';break;
      case 'photo':assert.equal(data.id,draft.id);assert.ok(user===me||status==='restricted');result=draft.photo.jpeg;break;
      case 'reaction':assert.equal(user,friend);assert.equal(data.active,true);break;
      case 'report':assert.equal(data.reason,'写り込みの確認をお願いします');break;
      case 'withdraw':assert.equal(user,me);status='private';result=true;break;
      case 'syncList':result=notebookCopies.has(user.id)?[notebookCopies.get(user.id)]:[];break;
      case 'syncSave':
        assert.equal(user,me);
        assert.equal(data.revision,0);
        notebookCopies.set(user.id,{item:data.item,kind:data.kind,contents:data.contents,revision:1,updated_at:'2026-12-18T09:00:00Z'});
        result={status:'saved',revision:1};break;
      case 'syncRemove':result=notebookCopies.delete(user.id);break;
      default:throw new Error('Unrecognized account test action '+action);
    }
    return route.fulfill({json:{result},headers:{'Cache-Control':'private, no-store'}});
  };
}
async function open(user,width){
  const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await context.addInitScript(()=>sessionStorage.setItem('tsugi-opening-seen','1'));
  const page=await context.newPage();
  page.on('pageerror',error=>{throw error;});
  await page.route('**/api/community',routeFor(user));
  await page.goto(origin+'#home');
  await page.getByRole('link',{name:'旅仲間の広場'}).tap();
  await page.waitForURL(/#exchange$/);
  await page.getByLabel('メールアドレス').fill('invited@example.com');
  await page.getByLabel('パスワード').fill('local-browser-fixture');
  await page.getByRole('button',{name:'ログイン',exact:true}).tap();
  await page.getByRole('heading',{name:'自分の投稿'}).waitFor();
  return {page,context};
}
const capture=(page,name)=>process.env.ARTIFACT_DIR&&page.screenshot({path:resolve(process.env.ARTIFACT_DIR,`account-${name}.png`),scale:'css'});
try{
  const writer=await open(me,390),reader=await open(friend,320);
  const page=writer.page;
  await page.getByText('投稿の下書きを作る',{exact:true}).tap();
  await page.getByLabel('種類',{exact:true}).selectOption('photo');
  await page.getByLabel('タイトル',{exact:true}).fill('元滝伏流水の木漏れ日');
  await page.getByLabel('本文',{exact:true}).fill('プレビュー用の写真。Hiroaki Kaneko、CC BY-SA 3.0。');
  const sourcePhoto=await readFile(new URL('assets/photos/mototaki.webp',dist));
  await page.getByLabel('写真を添える').setInputFiles({name:'mototaki.webp',mimeType:'image/webp',buffer:sourcePhoto});
  await page.getByLabel('写真の説明').fill('苔の岩肌を流れる元滝伏流水');
  await page.getByRole('button',{name:'非公開の下書きを保存'}).click();
  await page.getByText('添付写真の共有について確認してください。').waitFor();
  assert.equal(draft,undefined);
  await page.getByLabel('添付写真を共有する権利').check();
  await page.getByRole('button',{name:'非公開の下書きを保存'}).click();
  await page.getByRole('heading',{name:'元滝伏流水の木漏れ日'}).waitFor();
  assert.ok(draft.photo.width<=1200&&draft.photo.height<=1200);
  const jpg=Buffer.from(draft.photo.jpeg,'base64');
  assert.equal(jpg.subarray(0,2).toString('hex'),'ffd8');
  assert.equal(jpg.subarray(-2).toString('hex'),'ffd9');
  assert.ok(!jpg.includes(Buffer.from('Exif')));
  await page.getByRole('button',{name:'写真を表示'}).tap();
  const picture=page.getByRole('img',{name:'苔の岩肌を流れる元滝伏流水'});
  await picture.evaluate(image=>image.decode());
  await page.getByText('公開範囲を選ぶ',{exact:true}).tap();
  const audience=page.getByLabel('公開先',{exact:true});
  assert.equal(await audience.inputValue(),'');
  await audience.selectOption(friend.id);
  await capture(page,'draft');
  await page.getByRole('button',{name:'この範囲で掲載を申請'}).tap();
  await page.getByText('掲載を申請しました。承認されるまで自分だけに表示します。').waitFor();
  assert.equal(asked,friend.id);
  await reader.page.getByRole('button',{name:'投稿を更新'}).tap();
  await reader.page.getByText('閲覧できる投稿はまだありません。').waitFor();
  status='restricted';
  await reader.page.getByRole('button',{name:'投稿を更新'}).tap();
  await reader.page.getByRole('heading',{name:'元滝伏流水の木漏れ日'}).waitFor();
  await reader.page.getByRole('button',{name:'写真を表示'}).tap();
  await reader.page.getByRole('img',{name:'苔の岩肌を流れる元滝伏流水'}).evaluate(image=>image.decode());
  await reader.page.getByRole('button',{name:'ありがとう',exact:true}).tap();
  await reader.page.getByRole('button',{name:'ありがとう済み'}).waitFor();
  await reader.page.getByText('投稿を通報する',{exact:true}).tap();
  await reader.page.getByLabel('理由',{exact:true}).fill('写り込みの確認をお願いします');
  await reader.page.getByRole('button',{name:'運営に通報を送る'}).tap();
  await reader.page.getByText('通報を送りました。').waitFor();
  assert.equal(await reader.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await reader.page.getByRole('heading',{name:'元滝伏流水の木漏れ日'}).evaluate(element=>element.scrollIntoView({block:'start'}));
  await capture(reader.page,'reading');
  await page.getByRole('button',{name:'自分だけに戻す'}).tap();
  await page.getByText('掲載を申請しました。', {exact:false}).waitFor({state:'hidden'});
  await page.getByText('公開範囲を選ぶ',{exact:true}).waitFor();
  await reader.page.getByRole('button',{name:'投稿を更新'}).tap();
  await reader.page.getByText('閲覧できる投稿はまだありません。').waitFor();
  await page.goto(origin+'#journal/new');
  await page.getByLabel('タイトル',{exact:true}).fill('公開先を決める前の自分の日記');
  await page.getByLabel('日記の本文',{exact:true}).fill('記録を選んだときだけコピーする');
  await page.getByRole('button',{name:'保存する',exact:true}).tap();
  await page.getByRole('link',{name:'公開用の下書きを作る'}).tap();
  await page.getByText('この端末の記録からタイトルと本文を写しています。',{exact:false}).waitFor();
  assert.equal(await page.getByLabel('タイトル',{exact:true}).inputValue(),'公開先を決める前の自分の日記');
  assert.equal(await page.getByLabel('本文',{exact:true}).inputValue(),'記録を選んだときだけコピーする');
  assert.equal(samples.filter(([,action])=>action==='draft').length,1);
  await page.goto(origin+'#exchange?panel=sync');
  const local=page.getByLabel('この端末の記録',{exact:true});
  await local.selectOption({label:'旅日記 · 公開先を決める前の自分の日記'});
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'選んだ記録の控えを保存'}).tap();
  await page.getByText('控えを保存しました。',{exact:true}).waitFor();
  const carried=notebookCopies.get(me.id);
  assert.equal(carried.contents.body,'記録を選んだときだけコピーする');
  assert.deepEqual(Object.keys(carried.contents).sort(),['body','date','mood','place','title','transport']);
  await reader.page.goto(origin+'#exchange?panel=sync');
  await reader.page.getByText('同期用の控えはまだありません。').waitFor();
  const second=await open(me,320);
  await second.page.evaluate(async item=>{
    const {update}=await import('/storage.js');
    await update('records',()=>({trips:[],journals:[{id:item,title:'端末側の日記',body:'すでにある文章',photos:[],updatedAt:1}]}));
  },carried.item);
  await second.page.goto(origin+'#exchange?panel=sync');
  const receive=second.page.getByRole('button',{name:'この端末に取り込む'});
  await receive.tap();
  await second.page.getByText('既存の記録を残し、別の記録として取り込みました。').waitFor();
  await capture(second.page,'sync');
  await receive.tap();
  await second.page.getByText('同じ内容がこの端末にあります。').waitFor();
  await second.page.getByRole('link',{name:'旅の計画',exact:true}).tap();
  await second.page.getByRole('link',{name:'自分の旅日記',exact:true}).tap();
  await second.page.getByRole('heading',{name:'公開先を決める前の自分の日記'}).waitFor();
  const journalNames=await second.page.evaluate(async()=>{
    const {read}=await import('/storage.js');
    return (await read('records')).journals.map(journal=>journal.title);
  });
  assert.deepEqual(journalNames,['公開先を決める前の自分の日記','端末側の日記']);
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'同期用の控えを削除'}).tap();
  await page.getByText('同期用の控えを削除しました。').waitFor();
  await page.getByRole('button',{name:'ログアウト'}).tap();
  await page.getByRole('heading',{name:'招待アカウントでログイン'}).waitFor();
  assert.ok(!samples.some(([,action,data])=>action!=='login'&&Object.hasOwn(data,'password')));
  const disabled=await browser.newPage({viewport:{width:320,height:844}});
  await disabled.goto(origin+'#exchange');
  await disabled.getByRole('heading',{name:'アカウント接続の準備中'}).waitFor();
  await disabled.getByRole('link',{name:'招待リンクのおとも旅'}).waitFor();
  console.log('PASS mobile account, private photo and audience, disclosure controls, two-device notebook copy and merge, other-account isolation, and disabled fallback.');
}finally{await browser.close();server.close();}
