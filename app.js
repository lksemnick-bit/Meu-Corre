import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Configure estes dois valores com os dados do seu projeto Supabase.
const SUPABASE_URL = "https://xtofkqlvkgeeockmfder.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_ghBzme8v1ZvH-4-LrhVKcA_baKgdkHH";
const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("COLE_AQUI");
const $ = id => document.getElementById(id);
const brl = n => Number(n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const linkInfo=location.hash;
let recovering=linkInfo.includes("type=recovery");
function showTab(name){
 document.querySelectorAll("[data-view]").forEach(v=>v.hidden=v.dataset.view!==name);
 document.querySelectorAll("nav [data-tab]").forEach(b=>b.dataset.tab===name?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));
 window.scrollTo(0,0);
}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
function pt(error){
 const m=String(error?.message||"").toLowerCase();
 const list=[["invalid login","E-mail ou senha incorretos."],["not confirmed","Confirme seu e-mail antes de entrar."],["already registered","Este e-mail já tem conta."],["rate limit","Muitas tentativas. Espere um pouco e tente de novo."],["security purposes","Espere um minuto antes de tentar de novo."],["different from the old","A nova senha precisa ser diferente da anterior."],["password should","Senha fraca. Use pelo menos 8 caracteres."],["easy to guess","Senha fácil de adivinhar. Misture letras e números."],["weak","Senha fraca. Misture letras e números."],["invalid format","E-mail inválido."],["is invalid","E-mail inválido."],["session missing","O link expirou. Peça um novo."],["fetch","Sem conexão. Verifique sua internet."]];
 return (list.find(([k])=>m.includes(k))||[0,"Não foi possível concluir. Tente novamente."])[1];
}
let supabase = configured ? createClient(SUPABASE_URL,SUPABASE_ANON_KEY) : null;
let records = [];
const today = new Date().toLocaleDateString("en-CA");
$("date").value = today;
function msg(id,text){$(id).textContent=text}
function showAuth(){ showTab("home"); $("newpass").hidden=true; $("auth").hidden=false; $("app").hidden=true; }
function showApp(user){ if(recovering){$("auth").hidden=true;$("app").hidden=true;$("newpass").hidden=false;return} $("newpass").hidden=true; $("auth").hidden=true; $("app").hidden=false; $("userEmail").textContent=user.email; loadRecords(); }
if(!configured){msg("authMsg","Configuração pendente: siga o GUIA-INSTALACAO para conectar o Supabase.");}
$("signup").onclick=async()=>{
 if(!supabase)return msg("authMsg","Configure o Supabase primeiro.");
 const email=$("email").value.trim(),password=$("password").value;
 if(!email||password.length<8)return msg("authMsg","Informe um e-mail válido e senha com pelo menos 8 caracteres.");
 const {error}=await supabase.auth.signUp({email,password});
 msg("authMsg",error?pt(error):"Conta criada! Confira seu e-mail para confirmar o cadastro, se a confirmação estiver ativada.");
};
$("login").onclick=async()=>{
 if(!supabase)return msg("authMsg","Configure o Supabase primeiro.");
 const {data,error}=await supabase.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
 if(error)return msg("authMsg",pt(error));
 showApp(data.user);
};
$("logout").onclick=async()=>{await supabase.auth.signOut();showAuth()};
function values(){return {user_id:null,work_date:$("date").value,income:Number($("income").value)||0,km:Number($("km").value)||0,hours:Number($("hours").value)||0,fuel:Number($("fuel").value)||0,other:Number($("other").value)||0,reserve:Number($("reserve").value)||0,notes:$("notes").value.trim()}}
function calc(){const v=values();$("preview").textContent=brl(v.income-v.fuel-v.other-v.reserve)}
["income","fuel","other","reserve"].forEach(id=>$(id).addEventListener("input",calc));
async function loadRecords(){
 const {data,error}=await supabase.from("daily_entries").select("*").order("work_date",{ascending:false});
 if(error){msg("entryMsg","Não foi possível carregar: "+pt(error));return}
 records=data||[];render();renderPeriod();renderHome();
}
function render(){
 const sum=records.reduce((a,r)=>({income:a.income+Number(r.income),expenses:a.expenses+Number(r.fuel)+Number(r.other)+Number(r.reserve),km:a.km+Number(r.km)}),{income:0,expenses:0,km:0});
 $("profit").textContent=brl(sum.income-sum.expenses);$("incomeTotal").textContent=brl(sum.income);$("expenseTotal").textContent=brl(sum.expenses);$("kmTotal").textContent=sum.km.toLocaleString("pt-BR")+" km";$("dayTotal").textContent=records.length;
 $("history").innerHTML=records.length?records.map(r=>`<div class="history-item"><div class="head"><b>${new Date(r.work_date+"T12:00:00").toLocaleDateString("pt-BR")}</b><strong>${brl(net(r))}</strong></div><small>${Number(r.km).toLocaleString("pt-BR")} km, ${Number(r.hours).toLocaleString("pt-BR")} h${r.notes?", "+escapeHtml(r.notes):""}</small><div class="tools"><button type="button" class="secondary small" data-report="${r.id}">Relatório</button><div hidden><pre>${escapeHtml(report(r))}</pre><button type="button" class="small" data-share="${r.id}">Compartilhar</button></div><button type="button" class="secondary small" data-edit="${r.id}">Editar</button><button type="button" class="secondary small" data-delete="${r.id}">Apagar</button></div></div>`).join(""):"<p>Nenhum fechamento ainda. Toque em Novo para salvar o primeiro.</p>";
}
$("history").addEventListener("click",async e=>{
 const button=e.target.closest("[data-delete]");if(!button)return;
 const r=records.find(x=>String(x.id)===button.dataset.delete);if(!r)return;
 if(!confirm("Apagar o fechamento de "+new Date(r.work_date+"T12:00:00").toLocaleDateString("pt-BR")+"? Não dá para desfazer."))return;
 button.disabled=true;
 const {error}=await supabase.from("daily_entries").delete().eq("id",r.id);
 if(error){button.disabled=false;return alert("Erro ao apagar: "+pt(error))}
 if(editingId===r.id){setEditing(null);clearForm()}
 await loadRecords();
});
function report(r){
 const income=Number(r.income),km=Number(r.km),hours=Number(r.hours);
 const result=income-Number(r.fuel)-Number(r.other)-Number(r.reserve);
 return ["FECHAMENTO UBER",
  "Data: "+new Date(r.work_date+"T12:00:00").toLocaleDateString("pt-BR"),
  "Ganhos: "+brl(income),
  "Km: "+km.toLocaleString("pt-BR"),
  "Horas: "+hours.toLocaleString("pt-BR"),
  "Combustível: "+brl(r.fuel),
  "Outros gastos: "+brl(r.other),
  "Reserva: "+brl(r.reserve),
  "Resultado: "+brl(result),
  "Faturamento/km: "+(km>0?brl(income/km):"-"),
  "Faturamento/hora: "+(hours>0?brl(income/hours):"-")
 ].join("\n");
}
$("history").addEventListener("click",async e=>{
 const open=e.target.closest("[data-report]");
 if(open){const box=open.nextElementSibling;box.hidden=!box.hidden;return}
 const edit=e.target.closest("[data-edit]");
 if(edit){const item=records.find(x=>String(x.id)===edit.dataset.edit);if(item&&!saving)startEdit(item);return}
 const share=e.target.closest("[data-share]");if(!share)return;
 const r=records.find(x=>String(x.id)===share.dataset.share);if(!r)return;
 try{
  if(navigator.share)await navigator.share({text:report(r)});
  else{await navigator.clipboard.writeText(report(r));share.textContent="Copiado!"}
 }catch(err){if(err.name!=="AbortError")alert("Não foi possível compartilhar.")}
});
const periodPanel=document.createElement("section");
periodPanel.className="panel";
periodPanel.innerHTML='<h2>Relatório do período</h2><select id="period" style="width:100%;padding:12px;border-radius:10px;font:inherit"><option value="w0">Esta semana</option><option value="w1">Semana passada</option><option value="m0">Este mês</option><option value="m1">Mês passado</option></select><pre id="periodText" style="white-space:pre-wrap;font:inherit;background:#edf5ff;border-radius:12px;padding:14px"></pre><button type="button" id="periodShare" class="small">Compartilhar</button>';
$("tab-reports").append(periodPanel);
function periodRange(key,now=new Date()){
 const y=now.getFullYear(),m=now.getMonth(),d=now.getDate(),back=Number(key[1]);
 let start,end;
 if(key[0]==="w"){const monday=d-(now.getDay()+6)%7-7*back;start=new Date(y,m,monday);end=new Date(y,m,monday+6)}
 else{start=new Date(y,m-back,1);end=new Date(y,m-back+1,0)}
 return [start.toLocaleDateString("en-CA"),end.toLocaleDateString("en-CA")];
}
function periodReport(){
 const key=$("period").value,[start,end]=periodRange(key);
 const list=records.filter(r=>r.work_date>=start&&r.work_date<=end);
 const br=d=>new Date(d+"T12:00:00").toLocaleDateString("pt-BR");
 const title=(key[0]==="w"?"RELATÓRIO SEMANAL":"RELATÓRIO MENSAL")+"\n"+br(start)+" a "+br(end);
 if(!list.length)return title+"\nNenhum fechamento neste período.";
 const total=f=>list.reduce((a,r)=>a+Number(r[f]),0);
 const income=total("income"),km=total("km"),hours=total("hours");
 const result=income-total("fuel")-total("other")-total("reserve");
 const days=new Set(list.map(r=>r.work_date)).size;
 return [title,
  "Dias trabalhados: "+days,
  "Ganhos: "+brl(income),
  "Km: "+km.toLocaleString("pt-BR"),
  "Horas: "+hours.toLocaleString("pt-BR"),
  "Combustível: "+brl(total("fuel")),
  "Outros gastos: "+brl(total("other")),
  "Reserva: "+brl(total("reserve")),
  "Resultado: "+brl(result),
  "Média por dia: "+brl(result/days),
  "Faturamento/km: "+(km>0?brl(income/km):"-"),
  "Faturamento/hora: "+(hours>0?brl(income/hours):"-")
 ].join("\n");
}
function renderPeriod(){$("periodText").textContent=periodReport();$("periodShare").textContent="Compartilhar"}
$("period").onchange=renderPeriod;
$("periodShare").onclick=async()=>{
 try{
  if(navigator.share)await navigator.share({text:periodReport()});
  else{await navigator.clipboard.writeText(periodReport());$("periodShare").textContent="Copiado!"}
 }catch(err){if(err.name!=="AbortError")alert("Não foi possível compartilhar.")}
};
function net(r){return Number(r.income)-Number(r.fuel)-Number(r.other)-Number(r.reserve)}
function renderHome(){
 const [start,end]=periodRange("w0"),sum=list=>brl(list.reduce((a,r)=>a+net(r),0));
 $("todayResult").textContent=sum(records.filter(r=>r.work_date===today));
 $("weekResult").textContent=sum(records.filter(r=>r.work_date>=start&&r.work_date<=end));
}
$("forgot").onclick=async()=>{
 const email=$("email").value.trim();
 if(!email)return msg("authMsg","Digite seu e-mail acima e toque de novo.");
 const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.origin});
 msg("authMsg",error?pt(error):"Se houver uma conta com esse e-mail, você receberá o link. Veja também o spam.");
};
$("savePassword").onclick=async()=>{
 const password=$("newPassword").value;
 if(password.length<8)return msg("passMsg","Use pelo menos 8 caracteres.");
 const {data,error}=await supabase.auth.updateUser({password});
 if(error)return msg("passMsg",pt(error));
 recovering=false;$("newPassword").value="";showApp(data.user);
};
["login","signup","savePassword","forgot"].forEach(id=>{
 const button=$(id),action=button.onclick,out=id==="savePassword"?"passMsg":"authMsg";
 button.onclick=async e=>{
  document.activeElement?.blur();button.disabled=true;msg(out,"Aguarde...");
  try{await action(e);if($(out).textContent==="Aguarde...")msg(out,"")}
  catch(error){msg(out,pt(error))}
  finally{button.disabled=false}
 };
});
if(linkInfo.includes("error_code"))msg("authMsg","O link expirou ou já foi usado. Peça um novo.");
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
let saving=false,editingId=null;
const saveButton=$("entry").querySelector('button[type="submit"]');
const cancelEdit=document.createElement("button");
cancelEdit.type="button";cancelEdit.className="secondary";cancelEdit.textContent="Cancelar edição";cancelEdit.hidden=true;cancelEdit.style.marginLeft="8px";
saveButton.after(cancelEdit);
function clearForm(){$("entry").reset();$("date").value=today;["fuel","other","reserve"].forEach(id=>$(id).value=0);calc()}
function setEditing(id){
 editingId=id;cancelEdit.hidden=id===null;
 $("entry").querySelector("h2").textContent=id===null?"Novo fechamento":"Editar fechamento";
 saveButton.textContent=id===null?"Salvar fechamento":"Salvar alterações";
}
function startEdit(r){
 setEditing(r.id);
 $("date").value=r.work_date;
 ["income","km","hours","fuel","other","reserve"].forEach(f=>$(f).value=Number(r[f]));
 $("notes").value=r.notes||"";
 msg("entryMsg","");calc();showTab("new");
}
cancelEdit.onclick=()=>{setEditing(null);clearForm();msg("entryMsg","")};
$("entry").onsubmit=async e=>{
 e.preventDefault();if(!supabase||saving)return;
 const v=values();if(!v.work_date||v.km<0)return msg("entryMsg","Confira a data e os quilômetros.");
 const button=$("entry").querySelector('button[type="submit"]');
 saving=true;button.disabled=true;button.textContent="Salvando...";
 try{
 const {data:{user}}=await supabase.auth.getUser();v.user_id=user.id;
 const id=editingId,table=supabase.from("daily_entries");
 const {error}=await(id===null?table.insert(v):table.update(v).eq("id",id));
 if(error)return msg("entryMsg","Erro ao salvar: "+pt(error));
 msg("entryMsg",id===null?"Fechamento salvo na nuvem!":"Fechamento atualizado!");
 setEditing(null);
 clearForm();await loadRecords();
 }finally{saving=false;button.disabled=false;setEditing(editingId);}
};
if(supabase){supabase.auth.getSession().then(({data})=>{if(data.session)showApp(data.session.user)});supabase.auth.onAuthStateChange((_event,session)=>{if(_event==="PASSWORD_RECOVERY")recovering=true;if(session)showApp(session.user);else showAuth()})}
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));