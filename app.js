import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Configure estes dois valores com os dados do seu projeto Supabase.
const SUPABASE_URL = "https://xtofkqlvkgeeockmfder.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_ghBzme8v1ZvH-4-LrhVKcA_baKgdkHH";
const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("COLE_AQUI");
const $ = id => document.getElementById(id);
const brl = n => Number(n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
let supabase = configured ? createClient(SUPABASE_URL,SUPABASE_ANON_KEY) : null;
let records = [];
const today = new Date().toLocaleDateString("en-CA");
$("date").value = today;
function msg(id,text){$(id).textContent=text}
function showAuth(){ $("auth").hidden=false; $("app").hidden=true; }
function showApp(user){ $("auth").hidden=true; $("app").hidden=false; $("userEmail").textContent=user.email; loadRecords(); }
if(!configured){msg("authMsg","Configuração pendente: siga o GUIA-INSTALACAO para conectar o Supabase.");}
$("signup").onclick=async()=>{
 if(!supabase)return msg("authMsg","Configure o Supabase primeiro.");
 const email=$("email").value.trim(),password=$("password").value;
 if(!email||password.length<8)return msg("authMsg","Informe um e-mail válido e senha com pelo menos 8 caracteres.");
 const {error}=await supabase.auth.signUp({email,password});
 msg("authMsg",error?error.message:"Conta criada! Confira seu e-mail para confirmar o cadastro, se a confirmação estiver ativada.");
};
$("login").onclick=async()=>{
 if(!supabase)return msg("authMsg","Configure o Supabase primeiro.");
 const {data,error}=await supabase.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
 if(error)return msg("authMsg",error.message);
 showApp(data.user);
};
$("logout").onclick=async()=>{await supabase.auth.signOut();showAuth()};
function values(){return {user_id:null,work_date:$("date").value,income:Number($("income").value)||0,km:Number($("km").value)||0,hours:Number($("hours").value)||0,fuel:Number($("fuel").value)||0,other:Number($("other").value)||0,reserve:Number($("reserve").value)||0,notes:$("notes").value.trim()}}
function calc(){const v=values();$("preview").textContent=brl(v.income-v.fuel-v.other-v.reserve)}
["income","fuel","other","reserve"].forEach(id=>$(id).addEventListener("input",calc));
async function loadRecords(){
 const {data,error}=await supabase.from("daily_entries").select("*").order("work_date",{ascending:false});
 if(error){msg("entryMsg","Não foi possível carregar: "+error.message);return}
 records=data||[];render();
}
function render(){
 const sum=records.reduce((a,r)=>({income:a.income+Number(r.income),expenses:a.expenses+Number(r.fuel)+Number(r.other)+Number(r.reserve),km:a.km+Number(r.km)}),{income:0,expenses:0,km:0});
 $("profit").textContent=brl(sum.income-sum.expenses);$("incomeTotal").textContent=brl(sum.income);$("expenseTotal").textContent=brl(sum.expenses);$("kmTotal").textContent=sum.km.toLocaleString("pt-BR")+" km";$("dayTotal").textContent=records.length;
 $("history").innerHTML=records.length?records.map(r=>`<div class="history-item" style="flex-wrap:wrap"><div><b>${new Date(r.work_date+"T12:00:00").toLocaleDateString("pt-BR")}</b><small>${Number(r.km)} km · ${Number(r.hours)} h${r.notes?" · "+escapeHtml(r.notes):""}</small></div><div style="text-align:right"><b>${brl(Number(r.income)-Number(r.fuel)-Number(r.other)-Number(r.reserve))}</b><button type="button" class="secondary small" data-delete="${r.id}" style="margin-top:6px">Apagar</button></div><button type="button" class="secondary small" data-report="${r.id}">Relatório</button><div hidden style="width:100%"><pre style="white-space:pre-wrap;font:inherit;background:#edf5ff;border-radius:12px;padding:14px">${escapeHtml(report(r))}</pre><button type="button" class="small" data-share="${r.id}">Compartilhar</button></div></div>`).join(""):'<p class="muted">Nenhum fechamento salvo ainda.</p>';
}
$("history").addEventListener("click",async e=>{
 const button=e.target.closest("[data-delete]");if(!button)return;
 const r=records.find(x=>String(x.id)===button.dataset.delete);if(!r)return;
 if(!confirm("Apagar o fechamento de "+new Date(r.work_date+"T12:00:00").toLocaleDateString("pt-BR")+"? Não dá para desfazer."))return;
 button.disabled=true;
 const {error}=await supabase.from("daily_entries").delete().eq("id",r.id);
 if(error){button.disabled=false;return alert("Erro ao apagar: "+error.message)}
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
 const share=e.target.closest("[data-share]");if(!share)return;
 const r=records.find(x=>String(x.id)===share.dataset.share);if(!r)return;
 try{
  if(navigator.share)await navigator.share({text:report(r)});
  else{await navigator.clipboard.writeText(report(r));share.textContent="Copiado!"}
 }catch(err){if(err.name!=="AbortError")alert("Não foi possível compartilhar.")}
});
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
let saving=false;
$("entry").onsubmit=async e=>{
 e.preventDefault();if(!supabase||saving)return;
 const v=values();if(!v.work_date||v.km<0)return msg("entryMsg","Confira a data e os quilômetros.");
 const button=$("entry").querySelector('button[type="submit"]');
 saving=true;button.disabled=true;button.textContent="Salvando...";
 try{
 const {data:{user}}=await supabase.auth.getUser();v.user_id=user.id;
 const {error}=await supabase.from("daily_entries").insert(v);
 if(error)return msg("entryMsg","Erro ao salvar: "+error.message);
 msg("entryMsg","Fechamento salvo na nuvem!");
 $("entry").reset();$("date").value=today;["fuel","other","reserve"].forEach(id=>$(id).value=0);calc();await loadRecords();
 }finally{saving=false;button.disabled=false;button.textContent="Salvar fechamento";}
};
if(supabase){supabase.auth.getSession().then(({data})=>{if(data.session)showApp(data.session.user)});supabase.auth.onAuthStateChange((_event,session)=>{if(session)showApp(session.user);else showAuth()})}
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));