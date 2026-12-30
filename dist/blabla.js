import {CHARACTERS} from './data.js';
import {rankFor,setRank} from './collection.js';

// Numeric strings must remain strings: OpenIDs are longer than Number.MAX_SAFE_INTEGER.
// 29080 is the prefix verified with a Japan account. Full links retain their own prefix.
const DEFAULT_PREFIX='29080';
const accountPattern=/^[1-9][0-9]{13,23}$/;
const fullPattern=/^([1-9][0-9]{3,5})-([1-9][0-9]{13,23})$/;
const invalid='BlaBlaLinkの長い数字IDか、プロフィールの共有URLを入力してください。';
export function readProfile(input){
  let text=String(input).trim();
  if(!text||text.length>2048)throw Error(invalid);
  let encoded=false;
  if(/^https:/i.test(text)){
    let url;
    try{url=new URL(text);}catch{throw Error(invalid);}
    if(!['https://www.blablalink.com','https://blablalink.com'].includes(url.origin)||
       url.username||url.password||!/^\/(?:user\/?|shiftyspad(?:\/.*)?)$/.test(url.pathname)||
       url.searchParams.getAll('openid').length!==1)throw Error(invalid);
    text=url.searchParams.get('openid').replace(/ /g,'+');
    encoded=true;
  }else{
    text=text.normalize('NFKC').replace(/^(?:UID|ID)\s*[:：]?\s*/i,'').trim();
  }
  if(!encoded&&/^\d+$/.test(text)){
    if(!accountPattern.test(text))throw Error('ゲーム内のフレンド検索用IDは使えません。BlaBlaLinkの長い数字IDか共有URLをお使いください。');
    text=DEFAULT_PREFIX+'-'+text;
  }else if(encoded||!fullPattern.test(text)){
    try{
      text=decodeURIComponent(text);
      if(!/^[a-zA-Z0-9+/_-]{8,60}={0,2}$/.test(text))throw Error();
      text=text.replaceAll('_','/').replaceAll('-','+');
      const decoded=atob(text);
      if(btoa(decoded).replace(/=+$/,'')!==text.replace(/=+$/,''))throw Error();
      text=decoded;
    }catch{throw Error(invalid);}
  }
  const parts=text.match(fullPattern);
  if(!parts)throw Error(invalid);
  return {id:parts[2],prefix:parts[1],url:'https://www.blablalink.com/user?openid='+btoa(text)};
}

const allowedAreas=new Set(['','81','82','83','84','85']);
export function requestURL(id,area){
  if(typeof id!=='string'||!accountPattern.test(id)||!allowedAreas.has(area))throw Error(invalid);
  const endpoint=new URL('https://nikke-api.pages.dev/api/user/nikke');
  endpoint.searchParams.set('blablaid',id);
  endpoint.searchParams.set('fields','character.nameCode,character.name.ja,character.rarity,grade,core');
  if(area)endpoint.searchParams.set('area',area);
  return endpoint.href;
}

export async function requestRoster(id,area,signal){
  const response=await fetch(requestURL(id,area),{
    signal,mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'
  });
  if(!response.ok){
    const reason={
      400:'IDの形式とサーバーをご確認ください。',
      403:'照会が許可されませんでした。',
      404:'所持一覧が非公開か、アカウントが見つかりません。ID・公開範囲・サーバーをご確認ください。',
      409:'複数のサーバーに登録があります。プレイサーバーを選択してください。',
      429:'照会回数の上限です。時間を置いてお試しください。',
      502:'照会先がBlaBlaLinkから情報を取得できませんでした。',
      503:'照会サービスは現在利用できません。'
    };
    throw Error(reason[response.status]||'照会できませんでした。時間を置いてお試しください。');
  }
  return response.json();
}

// Name codes for the standard SSR catalog. New or ambiguous entries are never inferred.
const characterCodes=new Map([
  [5005, "elysion-1"],
  [5023, "elysion-2"],
  [5022, "elysion-3"],
  [5007, "elysion-4"],
  [5015, "elysion-5"],
  [5016, "elysion-6"],
  [5017, "elysion-7"],
  [5018, "elysion-8"],
  [5019, "elysion-9"],
  [5020, "elysion-10"],
  [5031, "elysion-11"],
  [5032, "elysion-12"],
  [5066, "elysion-13"],
  [1007, "elysion-14"],
  [5079, "elysion-15"],
  [5048, "elysion-16"],
  [5082, "elysion-17"],
  [5106, "elysion-18"],
  [5110, "elysion-19"],
  [5088, "elysion-20"],
  [5122, "elysion-21"],
  [5130, "elysion-22"],
  [5131, "elysion-23"],
  [5140, "elysion-24"],
  [5141, "elysion-25"],
  [5144, "elysion-26"],
  [5147, "elysion-27"],
  [5149, "elysion-28"],
  [5148, "elysion-29"],
  [5154, "elysion-30"],
  [5158, "elysion-31"],
  [5162, "elysion-32"],
  [5166, "elysion-33"],
  [5167, "elysion-34"],
  [5001, "missilis-1"],
  [5006, "missilis-2"],
  [5011, "missilis-3"],
  [5014, "missilis-4"],
  [5021, "missilis-5"],
  [5024, "missilis-6"],
  [5025, "missilis-7"],
  [5027, "missilis-8"],
  [5030, "missilis-9"],
  [5038, "missilis-10"],
  [1010, "missilis-11"],
  [1020, "missilis-12"],
  [5100, "missilis-13"],
  [5099, "missilis-14"],
  [5081, "missilis-15"],
  [5107, "missilis-16"],
  [5112, "missilis-17"],
  [5077, "missilis-18"],
  [5121, "missilis-19"],
  [5126, "missilis-20"],
  [1019, "missilis-21"],
  [5134, "missilis-22"],
  [5139, "missilis-23"],
  [5168, "missilis-24"],
  [5177, "missilis-25"],
  [5178, "missilis-26"],
  [5181, "missilis-27"],
  [5002, "tetra-1"],
  [5003, "tetra-2"],
  [5004, "tetra-3"],
  [5010, "tetra-4"],
  [5026, "tetra-5"],
  [5028, "tetra-6"],
  [5029, "tetra-7"],
  [5033, "tetra-8"],
  [5034, "tetra-9"],
  [5035, "tetra-10"],
  [5036, "tetra-11"],
  [5037, "tetra-12"],
  [5039, "tetra-13"],
  [5070, "tetra-14"],
  [5074, "tetra-15"],
  [5075, "tetra-16"],
  [1022, "tetra-17"],
  [5050, "tetra-18"],
  [5051, "tetra-19"],
  [5054, "tetra-20"],
  [1012, "tetra-21"],
  [5008, "tetra-22"],
  [5009, "tetra-23"],
  [5045, "tetra-24"],
  [5068, "tetra-25"],
  [5092, "tetra-26"],
  [1021, "tetra-27"],
  [5046, "tetra-28"],
  [5111, "tetra-29"],
  [5113, "tetra-30"],
  [5114, "tetra-31"],
  [5115, "tetra-32"],
  [5049, "tetra-33"],
  [3004, "tetra-34"],
  [5136, "tetra-35"],
  [5135, "tetra-36"],
  [5151, "tetra-37"],
  [5150, "tetra-38"],
  [5163, "tetra-39"],
  [5172, "tetra-40"],
  [5173, "tetra-41"],
  [5174, "tetra-42"],
  [5012, "pilgrim-1"],
  [5013, "pilgrim-2"],
  [5040, "pilgrim-3"],
  [5041, "pilgrim-4"],
  [5042, "pilgrim-5"],
  [5043, "pilgrim-6"],
  [5044, "pilgrim-7"],
  [5061, "pilgrim-8"],
  [5101, "pilgrim-9"],
  [5105, "pilgrim-10"],
  [5065, "pilgrim-11"],
  [5124, "pilgrim-12"],
  [5125, "pilgrim-13"],
  [5137, "pilgrim-14"],
  [5155, "pilgrim-15"],
  [5156, "pilgrim-16"],
  [5161, "pilgrim-17"],
  [5129, "overspec-1"],
  [5138, "overspec-2"],
  [5169, "overspec-3"],
  [5170, "overspec-4"],
  [5182, "missilis-guilty-bunny"],
  [5183, "missilis-sin-bunny"],
  [5184, "tetra-belorta-witch"],
  [5185, "pilgrim-marian-queen"],
  [5186, "pilgrim-scarlet-godslayer"],
  [5188, "elysion-sky"],
]);
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s：:・.]/g,'');
function rankOf(grade,core){
  if(!Number.isInteger(grade)||grade<0||grade>3||!Number.isInteger(core)||core<0||core>7||(core>0&&grade!==3))return null;
  return grade+core;
}
export function evaluateRoster(data,current){
  if(!Array.isArray(data?.nikkes)||data.nikkes.length>1000||data.nikkes.length!==data.count)
    throw Error('所持一覧の形式または件数が不正です。');
  if(!data.count)throw Error('所持一覧は空です。公開範囲とサーバーをご確認ください。');
  const catalog=new Map(CHARACTERS.filter(c=>c.since<=current.snapshot&&!current.excluded.includes(c.id)).map(c=>[c.id,c]));
  const seen=new Set(),items=[],held=[];
  for(const row of data.nikkes){
    const c=row?.character,code=c?.nameCode;
    if(c?.rarity!=='SSR')continue;
    const id=characterCodes.get(code),preset=catalog.get(id);
    if(!preset)continue;
    if(seen.has(id))throw Error('同じニケの記録が複数あるため、照会をやり直してください。');
    seen.add(id);
    const name=c.name?.ja,rank=rankOf(row.grade,row.core);
    if(typeof name!=='string'||normalize(name)!==normalize(preset.name)||rank===null){
      held.push(preset.name);continue;
    }
    const before=rankFor(current,id);
    items.push({id,name:preset.name,before,rank});
  }
  if(!items.length)throw Error('一致する恒常SSRがありません。IDと計算機の募集対象をご確認ください。');
  const changes=items.filter(r=>r.before<r.rank);
  const fresh=changes.filter(r=>r.before<0).length;
  return {total:data.count,items,changes,held,fresh,upgraded:changes.length-fresh,skipped:data.count-items.length};
}

export function mergeRoster(state,report,selected){
  const copy=structuredClone(state);
  for(const row of report.changes){
    if(selected.has(row.id)&&rankFor(copy,row.id)<row.rank)setRank(copy,row.id,row.rank);
  }
  return copy;
}

export function installBlabla({getState,commit,document}){
  const el=id=>document.getElementById(id);
  const dialog=el('blDialog'),field=el('blID'),server=el('blServer'),consent=el('blAgree');
  const owner=el('blOwner'),review=el('blReview');
  let inflight=null,result=null,selected=new Set(),source,approvedInput=null;
  const inputKey=()=>JSON.stringify([field.value,server.value]);
  const accepted=()=>owner.checked&&consent.checked&&approvedInput===inputKey();
  function revoke(){
    owner.checked=false;consent.checked=false;approvedInput=null;
  }
  function message(text,bad=false){
    el('blMessage').textContent=text;
    el('blMessage').classList.toggle('bl-error',bad);
  }
  function updateButton(){
    let valid=false;
    try{readProfile(field.value);valid=true;}catch{}
    owner.disabled=consent.disabled=!valid||!!inflight;
    el('blFetch').disabled=!valid||!accepted()||!!inflight;
    el('blFetch').textContent=inflight?'照会中…':'所持ニケを照会';
  }
  function clearResult(){
    const req=inflight;inflight=null;req?.abort();
    result=null;source=null;selected.clear();review.checked=false;
    el('blApply').disabled=true;
    for(const id of ['blAdd','blUp','blKeep','blInfo'])el(id).textContent='';
    el('blResult').hidden=true;el('blChanges').textContent='';el('blNames').textContent='';
    el('blAccount').textContent='';message('');
  }
  function edited(){
    clearResult();revoke();
    const profile=el('blProfile'),info=el('blHelp');
    el('blDigits').hidden=true;el('blValue').textContent='';el('blCopy').textContent='IDをコピー';
    el('blReveal').hidden=true;el('blReveal').textContent='数字IDを確認';
    el('blClear').hidden=!field.value;
    profile.hidden=true;
    info.textContent='';info.classList.remove('bl-error');
    if(field.value.trim()){
      try{
        const ref=readProfile(field.value);
        profile.hidden=false;
        info.textContent=ref.id.length+'桁のIDを認識しました。公式プロフィールを開くと、BlaBlaLinkにIDが渡ります。';
        el('blReveal').hidden=false;
      }catch(e){info.textContent=e.message;info.classList.add('bl-error');}
    }
    updateButton();
  }
  function reset(){field.value='';server.value='';edited();}
  function open(){reset();dialog.showModal();dialog.scrollTop=0;field.focus();}
  el('blOpen').onclick=open;el('blSettings').onclick=open;
  el('blClear').onclick=()=>{reset();field.focus();};
  el('blClose').onclick=el('blCancel').onclick=el('blManual').onclick=()=>{reset();dialog.close();};
  dialog.addEventListener('close',()=>{if(!dialog.open)reset();});
  document.defaultView?.addEventListener('pagehide',()=>{if(dialog.open){reset();dialog.close();}});
  el('blProfile').onclick=()=>{
    try{window.open(readProfile(field.value).url,'_blank','noopener,noreferrer');}
    catch{message('プロフィールの共有URLを確認してください。',true);}
  };
  field.oninput=server.onchange=edited;
  owner.onchange=consent.onchange=()=>{
    approvedInput=owner.checked&&consent.checked?inputKey():null;
    updateButton();
  };
  el('blReveal').onclick=()=>{
    const show=el('blDigits').hidden;
    el('blValue').textContent=show?readProfile(field.value).id:'';
    el('blDigits').hidden=!show;el('blReveal').textContent=show?'数字IDを隠す':'数字IDを確認';
    el('blCopy').textContent='IDをコピー';
  };
  el('blCopy').onclick=async()=>{
    try{await navigator.clipboard.writeText(el('blValue').textContent);el('blCopy').textContent='コピーしました';}
    catch{const range=document.createRange();range.selectNodeContents(el('blValue'));window.getSelection().removeAllRanges();window.getSelection().addRange(range);el('blCopy').textContent='選択したIDをコピーしてください';}
  };
  function updateChanges(){
    const btn=el('blApply');
    review.disabled=!selected.size;
    btn.disabled=!selected.size||!review.checked;
    btn.textContent=selected.size?selected.size+'人を反映する':'選択なし';
  }
  review.onchange=updateChanges;
  function choose(all){
    review.checked=false;
    selected.clear();
    for(const cb of el('blChanges').querySelectorAll('input')){
      cb.checked=all;if(all)selected.add(cb.value);
    }
    updateChanges();
  }
  el('blAll').onclick=()=>choose(true);
  el('blNone').onclick=()=>choose(false);
  function label(rank){return rank<0?'未所持':rank===0?'無凸':rank<=3?rank+'凸':'コア＋'+(rank-3);}
  function display(id){
    const r=result;
    el('blAccount').textContent='ID末尾 '+id.slice(-4);
    el('blInfo').textContent='全'+r.total+'人のうち、計算対象の恒常SSR '+r.items.length+'人が一致しました。対象外・保留は'+r.skipped+'人です。';
    el('blAdd').textContent=r.fresh;el('blUp').textContent=r.upgraded;
    el('blKeep').textContent=r.items.length-r.changes.length;
    el('blHeld').hidden=!r.held.length;el('blNames').textContent=r.held.join('、');
    el('blReviewRow').hidden=el('blSelection').hidden=el('blChanges').hidden=el('blAfter').hidden=el('blApply').hidden=!r.changes.length;
    for(const item of r.changes){
      const line=document.createElement('label'),box=document.createElement('input'),name=document.createElement('span'),rank=document.createElement('small');
      box.type='checkbox';box.checked=true;box.value=item.id;selected.add(item.id);
      box.onchange=()=>{review.checked=false;if(box.checked)selected.add(item.id);else selected.delete(item.id);updateChanges();};
      name.textContent=item.name;rank.textContent=label(item.before)+' → '+label(item.rank);
      line.append(box,name,rank);el('blChanges').append(line);
    }
    updateChanges();el('blResult').hidden=false;
    message(r.changes.length?'反映するニケを確認してください。':'新たに反映するニケはありません。');
    el('blResult').scrollIntoView({block:'start'});
  }
  el('blFetch').onclick=async()=>{
    if(inflight||!dialog.open||!accepted())return;
    let id;
    try{id=readProfile(field.value).id;}catch(e){message(e.message,true);return;}
    const key=inputKey();
    clearResult();revoke();
    const req=new AbortController();inflight=req;
    const timeout=setTimeout(()=>req.abort(),45000);
    updateButton();message('所持ニケを確認しています。データはまだ変更されません。');
    try{
      const raw=await requestRoster(id,server.value,req.signal);
      if(inflight!==req||!dialog.open||key!==inputKey())return;
      source=getState();result=evaluateRoster(raw,source);result.key=key;
      display(id);
    }catch(e){
      if(inflight!==req)return;
      message(req.signal.aborted?'時間内に応答がありませんでした。':e instanceof TypeError||e instanceof SyntaxError?'照会先から正常な応答を取得できませんでした。':e.message,true);
    }finally{
      clearTimeout(timeout);
      if(inflight===req){inflight=null;revoke();updateButton();}
    }
  };
  el('blApply').onclick=()=>{
    if(!result||!selected.size||!dialog.open||!review.checked||result.key!==inputKey())return;
    try{commit(source,mergeRoster(source,result,selected),selected.size);reset();dialog.close();}
    catch(e){clearResult();message(e.message,true);el('blMessage').scrollIntoView({block:'center'});}
  };
}
