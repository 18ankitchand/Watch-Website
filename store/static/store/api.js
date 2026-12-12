(() => {
const csrf = () => document.cookie.split('; ').find(x => x.startsWith('csrftoken='))?.split('=')[1];
async function request(path, body) {
 const r = await fetch('/api/'+path+'/', body === undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json','X-CSRFToken':csrf()},body:JSON.stringify(body)});
 const data = await r.json().catch(()=>({detail: r.status===403?'Session expired. Reload and sign in again.': 'Server returned an unexpected response ('+r.status+').'})); if (!r.ok) throw Object.assign(new Error('API error'),{data,status:r.status}); return data;
}
window.TempusAPI = {categories:()=>request('categories'),watches:(g,c)=>request('watches').then(ws=>ws.filter(w=>(!g||w.gender===(g==='man'?'men':'women')||w.gender==='unisex')&&(!c||c==='all'||w.category===c))),register:b=>request('register',b),login:b=>request('login',b),me:()=>request('me'),logout:()=>request('logout',{}),order:b=>request('order',b)};
})();