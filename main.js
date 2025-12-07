// main.js - lightweight client-side demo logic using LocalStorage

// Helpers
const qs = sel => document.querySelector(sel);
const qsa = sel => Array.from(document.querySelectorAll(sel));

/* ---------- AUTH STORAGE ----------
Users stored in localStorage under key 'tp_users' as array:
[{name,email,phone,password}]
Current user saved as 'tp_current'
*/
function getUsers(){
  const raw = localStorage.getItem('tp_users');
  return raw ? JSON.parse(raw) : [];
}
function saveUsers(u){ localStorage.setItem('tp_users', JSON.stringify(u)); }
function setCurrentUser(user){ localStorage.setItem('tp_current', JSON.stringify(user)); }
function getCurrentUser(){ const r = localStorage.getItem('tp_current'); return r? JSON.parse(r): null; }
function logout(){
  localStorage.removeItem('tp_current');
  window.location = 'index.html';
}

/* ---------- PAGE: registration ---------- */
const regForm = qs('#registerForm');
if(regForm){
  regForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    const name = qs('#regName').value.trim();
    const email = qs('#regEmail').value.trim().toLowerCase();
    const phone = qs('#regPhone').value.trim();
    const pass = qs('#regPassword').value;
    const conf = qs('#regConfirm').value;
    const msg = qs('#regMsg');

    if(!name||!email||!pass||!conf){ msg.textContent='Please complete all required fields.'; return; }
    if(pass.length < 6){ msg.textContent='Password should be at least 6 characters.'; return; }
    if(pass !== conf){ msg.textContent='Passwords do not match.'; return; }

    const users = getUsers();
    if(users.find(u=>u.email === email)){ msg.textContent='An account with this email already exists.'; return; }

    users.push({name,email,phone,password:pass});
    saveUsers(users);
    setCurrentUser({name,email,phone});
    msg.style.color = 'green';
    msg.textContent = 'Account created — redirecting...';
    setTimeout(()=> window.location = 'dashboard.html', 900);
  });

  // toggle password
  qs('#toggleRegPw').addEventListener('click', ()=>{
    const p = qs('#regPassword');
    p.type = p.type === 'password' ? 'text' : 'password';
  });
}

/* ---------- PAGE: login ---------- */
const loginForm = qs('#loginForm');
if(loginForm){
  loginForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    const email = qs('#loginEmail').value.trim().toLowerCase();
    const pass = qs('#loginPassword').value;
    const msg = qs('#loginMsg');

    const users = getUsers();
    const found = users.find(u => u.email === email && u.password === pass);
    if(!found){
      msg.textContent = 'Invalid credentials. Please check email and password.';
      return;
    }
    setCurrentUser({name: found.name, email: found.email, phone: found.phone});
    msg.style.color = 'green';
    msg.textContent = 'Login success — redirecting...';
    setTimeout(()=> window.location = 'dashboard.html', 700);
  });

  qs('#toggleLoginPw').addEventListener('click', ()=>{
    const p = qs('#loginPassword');
    p.type = p.type === 'password' ? 'text' : 'password';
  });
}

/* ---------- PAGE: dashboard ---------- */
const welcomeEl = qs('#welcomeUser');
if(welcomeEl){
  const user = getCurrentUser();
  if(!user){
    // if not logged in, redirect to login
    window.location = 'login.html';
  } else {
    welcomeEl.textContent = `Welcome, ${user.name || 'Traveler'}`;
    qs('#userGreeting').textContent = `Good to see you — plan a trip or view saved itineraries.`;
  }

  // logout
  const lb = qs('#logoutBtn');
  if(lb) lb.addEventListener('click', logout);

  // view saved trips
  const viewBtn = qs('#viewSaved');
  if(viewBtn){
    viewBtn.addEventListener('click', ()=>{
      const saved = JSON.parse(localStorage.getItem('tp_saved')) || [];
      const listEl = qs('#savedList');
      const cards = qs('#tripCards');
      cards.innerHTML = '';
      if(saved.length === 0){
        cards.innerHTML = '<p class="muted">No saved trips yet.</p>';
      } else {
        saved.forEach((t, i)=>{
          const el = document.createElement('div');
          el.className = 'card';
          el.style.marginBottom = '12px';
          el.innerHTML = `<div style="padding:12px"><strong>${t.toCity}</strong> — ${t.startDate} to ${t.endDate}<br><small>${t.summary}</small></div>`;
          cards.appendChild(el);
        });
      }
      listEl.style.display = 'block';
      window.scrollTo({top: listEl.offsetTop - 40, behavior:'smooth'});
    });
  }
}

/* ---------- PAGE: plan ---------- */
const planForm = qs('#planForm');
if(planForm){
  planForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    const fromCity = qs('#fromCity').value.trim();
    const toCity = qs('#toCity').value.trim();
    const startDate = qs('#startDate').value;
    const endDate = qs('#endDate').value;
    const budget = qs('#budget').value || '';
    const interests = qsa('input[name="interest"]:checked').map(i => i.value);

    const out = qs('#itinerary');
    const content = qs('#itineraryContent');

    // basic validation
    if(!fromCity || !toCity || !startDate || !endDate){
      alert('Please complete all required fields.');
      return;
    }

    // simple day count
    const sd = new Date(startDate);
    const ed = new Date(endDate);
    let days = Math.ceil((ed - sd) / (1000*60*60*24)) + 1;
    if(days <= 0) days = 1;

    // generate sample day-wise plan
    content.innerHTML = '';
    for(let d=1; d<=days; d++){
      const dayDiv = document.createElement('div');
      dayDiv.className = 'day';
      const activities = sampleActivitiesFor(interests, d);
      dayDiv.innerHTML = `<strong>Day ${d}</strong> — ${toCity}<br><p>${activities}</p>`;
      content.appendChild(dayDiv);
    }

    // summary
    const summary = `Planned ${days} day(s) in ${toCity}. Interests: ${interests.join(', ') || 'General'}.`;
    const summaryDiv = document.createElement('div');
    summaryDiv.style.marginTop = '10px';
    summaryDiv.innerHTML = `<em>${summary}</em>`;
    content.appendChild(summaryDiv);

    out.style.display = 'block';

    // store last generated in memory so user can save
    window._lastItinerary = {
      fromCity,toCity,startDate,endDate,budget,interests,days,summaryHtml:content.innerHTML
    };
    window.scrollTo({top: out.offsetTop - 40, behavior:'smooth'});
  });

  // save to local storage (requires login)
  const saveBtn = qs('#saveItinerary');
  if(saveBtn){
    saveBtn.addEventListener('click', ()=>{
      const user = getCurrentUser();
      if(!user){
        if(confirm('You need to login to save itineraries. Go to login?')){
          window.location = 'login.html';
        }
        return;
      }
      const data = window._lastItinerary;
      if(!data){ alert('Generate itinerary first.'); return; }
      const saved = JSON.parse(localStorage.getItem('tp_saved') || '[]');
      saved.push({ ...data, savedAt: new Date().toISOString(), owner: user.email });
      localStorage.setItem('tp_saved', JSON.stringify(saved));
      alert('Itinerary saved to your account!');
    });
  }
}

function sampleActivitiesFor(interests, day){
  if(!interests || interests.length===0) {
    const list = ['City sightseeing','Lunch at local market','Relax at evening beach or cafe'];
    return list[day % list.length];
  }
  // prioritize first interest
  const primary = interests[0].toLowerCase();
  if(primary.includes('beach')){
    return 'Beach day: swim, snorkel, relax at a seaside cafe.';
  } else if(primary.includes('advent')){
    return 'Adventure day: hiking / kayaking / zipline depending on location.';
  } else if(primary.includes('food')){
    return 'Gastronomy: city food tour and local restaurants.';
  } else if(primary.includes('culture')){
    return 'Culture tour: museums, historical sites and local markets.';
  }
  return 'Experience local highlights and relax.';
}

/* ---------- small UX helpers ---------- */
document.addEventListener('DOMContentLoaded', ()=>{
  // highlight nav active link
  const path = window.location.pathname.split('/').pop();
  qsa('.menu a').forEach(a=>{
    if(a.getAttribute('href')===path) a.classList.add('active');
  });
});
