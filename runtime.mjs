// One API contract for a standalone installation and a hosted Supabase workspace.
const publicConfig = globalThis.COURSEFORGE_CONFIG || {};
export const runtime = {apiBase:publicConfig.apiBase||'',mode:'local',authentication_required:false,supabase_url:publicConfig.supabaseUrl||'',supabase_publishable_key:publicConfig.supabasePublishableKey||'',session:null,connected:false,error:''};
let refreshTask=null;
export function setApiBase(value){
  const input=String(value||'').trim().replace(/\/$/,'');
  if(input){const u=new URL(input);if(u.username||u.password||u.search||u.hash||u.pathname!=='/'&&u.pathname!==''||!(u.protocol==='https:'||u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname)))throw new Error('Use an HTTPS API origin, such as https://api.example.com, or a local HTTP address.');}
  runtime.apiBase=input;runtime.session=null;runtime.connected=false;
}
export function endpoint(path){return runtime.apiBase+path;}
async function result(response){const data=await response.json().catch(()=>({error:`Server returned HTTP ${response.status}`}));if(!response.ok){const error=new Error(typeof data.error==='string'?data.error:data.error?.message||data.msg||data.message||data.error_description||`Request failed (${response.status})`);error.status=response.status;throw error;}return data;}
async function authRequest(path,body,token){
  if(!runtime.supabase_url||!runtime.supabase_publishable_key)throw new Error('Supabase sign-in is not configured on this API.');
  const headers={'Content-Type':'application/json',apikey:runtime.supabase_publishable_key};if(token)headers.Authorization=`Bearer ${token}`;
  return result(await fetch(runtime.supabase_url+'/auth/v1/'+path,{method:'POST',headers,body:JSON.stringify(body||{}),credentials:'omit',cache:'no-store'}));
}
function saveSession(data){if(!data.access_token)throw new Error('Sign-in did not return a session. Check your email confirmation and try again.');runtime.session={access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Date.now()+Number(data.expires_in||3600)*1000,user:data.user};return runtime.session;}
export async function signIn(email,password){return saveSession(await authRequest('token?grant_type=password',{email,password}));}
export async function signUp(email,password){const data=await authRequest('signup',{email,password});if(data.access_token)return saveSession(data);return {confirmation_required:true};}
async function freshToken(){if(!runtime.session)return '';if(runtime.session.expires_at>Date.now()+60000)return runtime.session.access_token;if(!refreshTask)refreshTask=authRequest('token?grant_type=refresh_token',{refresh_token:runtime.session.refresh_token}).then(saveSession).catch(error=>{runtime.session=null;throw error;}).finally(()=>refreshTask=null);await refreshTask;return runtime.session.access_token;}
export async function apiRequest(path,body,method=body===undefined?'GET':'POST'){
  const headers=body===undefined?{}:{'Content-Type':'application/json'};const token=await freshToken();if(token)headers.Authorization=`Bearer ${token}`;
  const response=await fetch(endpoint(path),{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:'omit',cache:'no-store'});
  if(response.status===401&&runtime.authentication_required)runtime.session=null;
  return result(response);
}
export async function loadRuntime(){try{const config=await apiRequest('/api/config');Object.assign(runtime,config,{connected:true,error:''});return runtime;}catch(error){runtime.connected=false;runtime.error=error.message;throw error;}}
export async function signOut() {
  let token;
  try {
    token = await freshToken();
    if (token) await apiRequest('/api/session/signout', {});
  } finally {
    try {
      if (token) await authRequest('logout?scope=local', {}, token);
    } finally {
      runtime.session = null;
    }
  }
}
export async function downloadRepository(path){
  const token=await freshToken(),headers=token?{Authorization:`Bearer ${token}`}:{},response=await fetch(endpoint(path),{headers,credentials:'omit',cache:'no-store'});
  if(!response.ok){await result(response);return;}
  const blob=await response.blob();const name=(response.headers.get('Content-Disposition')||'').match(/filename="?([^";]+)"?/)?.[1]||'courseforge-repository.zip';
  const anchor=document.createElement('a');anchor.href=URL.createObjectURL(blob);anchor.download=name;anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),1000);
}
