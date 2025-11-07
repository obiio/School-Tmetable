/*
  Robust main.js with site loader and enforced class list:
  - DEFAULT_CLASSES set to jss1..jss3 and ss1..ss3
  - site loader overlay created and controlled via showLoader/hideLoader
  - loader used around key async operations (populate, register, save session, subscriptions)
*/
(function () {
  'use strict';

  try { document.documentElement.classList.add('js'); } catch (e) {}

  // create site loader (DOM) once
  function createSiteLoader() {
    if (document.getElementById('site-loader')) return;
    const wrap = document.createElement('div');
    wrap.id = 'site-loader';
    wrap.className = 'site-loader';
    wrap.innerHTML = `<div class="loader-card"><div class="spinner" aria-hidden="true"></div><div class="loader-text">Loading...</div></div>`;
    document.body.appendChild(wrap);
  }
  createSiteLoader();
  function showLoader(text) {
    try {
      const el = document.getElementById('site-loader');
      if (!el) return;
      const txt = el.querySelector('.loader-text');
      if (txt && text) txt.textContent = text;
      el.classList.add('show');
    } catch (e) { console.warn('showLoader', e); }
  }
  function hideLoader() {
    try { document.getElementById('site-loader')?.classList.remove('show'); } catch (e) {}
  }

  // existing helpers (unchanged)
  function ensureRevealVisible() { try { document.querySelectorAll('.reveal, .reveal-right, .reveal-card').forEach(el => el.classList.add('show')); } catch(e){} }
  function $(sel) { try { return document.querySelector(sel); } catch (e) { return null; } }
  function safeText(el, txt) { if (!el) return; try { el.textContent = txt; } catch (e) {} }
  function showToast(msg, isError) { try { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className='toast'; document.body.appendChild(t); } t.textContent = msg; t.classList.toggle('error', !!isError); t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),3500);}catch(e){} }

  const FB = (typeof window !== 'undefined' && window.FB) ? window.FB : null;

  async function loginUser(email, password) { if (!FB || !FB.loginWithEmail) throw new Error('Firebase not configured'); return FB.loginWithEmail(email, password); }
  async function logoutUser() { if (!FB || !FB.signOutUser) throw new Error('Firebase not configured'); return FB.signOutUser(); }

  // Enforced class list for whole site
  const DEFAULT_CLASSES = ['jss1','jss2','jss3','ss1','ss2','ss3'];

  // add small helper to populate any select with DEFAULT_CLASSES (uppercased labels)
  function fillClassSelect(selectEl) {
    if (!selectEl) return;
    selectEl.innerHTML = '';
    DEFAULT_CLASSES.forEach(c => {
      const o = document.createElement('option'); o.value = c; o.textContent = c.toUpperCase(); selectEl.appendChild(o);
    });
  }

  // --- ADDED: day name map for teacher table
  const DAY_NAMES = { '1': 'Mon', '2': 'Tue', '3': 'Wed', '4': 'Thu', '5': 'Fri' };

  document.addEventListener('DOMContentLoaded', async function () {
    try {
      ensureRevealVisible();
      safeText($('#year'), new Date().getFullYear());

      // create loader if missing
      createSiteLoader();

      // nav toggle
      const navToggle = $('.nav-toggle'); const mainNav = $('.main-nav');
      if (navToggle && mainNav) navToggle.addEventListener('click', () => mainNav.classList.toggle('open'));

      // sign out
      const signOutBtn = $('#signOut');
      if (signOutBtn) signOutBtn.addEventListener('click', async () => { try { if (!FB) { showToast('Not signed in', true); return; } await logoutUser(); showToast('Signed out'); setTimeout(()=>location.href='index.html',600); } catch(e){showToast('Sign out failed', true);} });

      const loginForm = $('#loginForm');
      const registerForm = $('#registerForm');
      const authMsg = $('#authMsg');

      function setAuthMsg(m,isErr){ if(authMsg){ authMsg.textContent=m; authMsg.classList.toggle('error',!!isErr); authMsg.style.opacity='1'; setTimeout(()=>authMsg.style.opacity='0',3000);} else showToast(m,isErr); }

      if (loginForm) {
        loginForm.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const email = loginForm.email?.value?.trim() || '';
          const password = loginForm.password?.value || '';
          if (!email || !password) { setAuthMsg('Email and password required', true); return; }
          if (!FB) { setAuthMsg('Firebase not configured', true); return; }
          try { showLoader('Signing in...'); await loginUser(email, password); hideLoader(); setAuthMsg('Signed in'); setTimeout(()=>location.href='dashboard.html',600); } catch (err) { hideLoader(); setAuthMsg(err?.message || 'Sign in failed', true); }
        });
      }

      if (registerForm) {
        // ensure class select uses enforced list
        const regClass = registerForm.querySelector('select[name="class"]');
        if (regClass) fillClassSelect(regClass);

        registerForm.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const name = registerForm.name?.value?.trim() || '';
          const email = registerForm.email?.value?.trim() || '';
          const password = registerForm.password?.value || '';
          const role = registerForm.role?.value || 'student';
          const className = registerForm.class?.value || '';
          if (!email || !password || !className) { setAuthMsg('Please complete required fields', true); return; }
          if (!window.FB || !window.FB.registerWithEmail) { setAuthMsg('Firebase not configured', true); return; }
          try { showLoader('Creating account...'); await window.FB.registerWithEmail(email, password, name, role, className); hideLoader(); setAuthMsg('Account created — redirecting...'); setTimeout(()=>location.href='dashboard.html',800); } catch (err) { hideLoader(); setAuthMsg(err?.message || 'Registration failed', true); }
        });
      }

      // Dashboard
      const isDashboard = document.querySelector('[data-page="dashboard"]') !== null;
      if (!isDashboard) return;

      const userRoleEl = $('#userRole'); const userInfoEl = $('#userInfo');
      const teacherView = $('#teacherView'); const studentView = $('#studentView');
      const teacherForm = $('#teacherForm'); const teacherSessionList = $('#teacherSessionList');
      const studentClassSelect = $('#studentClassSelect'); const studentTableBody = document.querySelector('#studentTable tbody');
      const dashboardMsg = $('#dashboardMsg'); const classFilter = $('#classFilter');

      // ensure selects show enforced classes immediately
      if (studentClassSelect) fillClassSelect(studentClassSelect);
      if (classFilter) { classFilter.innerHTML = '<option value="">All classes</option>'; DEFAULT_CLASSES.forEach(c => { const o=document.createElement('option'); o.value=c; o.textContent=c.toUpperCase(); classFilter.appendChild(o); }); }
      if (teacherForm && teacherForm.class) fillClassSelect(teacherForm.class);

      if (!userRoleEl || !userInfoEl || !teacherView || !studentView || !teacherForm || !teacherSessionList || !studentClassSelect || !studentTableBody) {
        if (dashboardMsg) dashboardMsg.textContent = 'Dashboard UI incomplete.';
      }

      if (!FB || !FB.auth || !FB.db) {
        if (dashboardMsg) dashboardMsg.textContent = 'Firebase not configured — view-only layout shown.';
        if (teacherView) teacherView.style.display='block';
        if (studentView) studentView.style.display='block';
        return;
      }

      // populate class selectors from DB but fallback to DEFAULT_CLASSES
      async function populateClassSelectors() {
        showLoader('Loading classes...');
        try {
          const snapshot = await FB.db.collection('sessions').get();
          const classes = new Set();
          snapshot.forEach(doc => { const d = doc.data(); if (d && d.class) classes.add(d.class); });
          if (classes.size === 0) DEFAULT_CLASSES.forEach(c => classes.add(c));
          // fill selects with DB classes but only include allowed DEFAULT_CLASSES intersection
          const allowed = new Set(DEFAULT_CLASSES);
          const final = Array.from(classes).filter(c => allowed.has(c.toLowerCase())).length ? Array.from(classes).filter(c => allowed.has(c.toLowerCase())) : DEFAULT_CLASSES;
          if (classFilter) { classFilter.innerHTML = '<option value="">All classes</option>'; final.forEach(c => { const o=document.createElement('option'); o.value=c; o.textContent=c.toUpperCase(); classFilter.appendChild(o); }); }
          if (studentClassSelect) { studentClassSelect.innerHTML=''; final.forEach(c=>{ const o=document.createElement('option'); o.value=c; o.textContent=c.toUpperCase(); studentClassSelect.appendChild(o);} ); }
        } catch (e) { console.warn('populateClassSelectors error', e); } finally { hideLoader(); }
      }

      await populateClassSelectors();

      FB.auth.onAuthStateChanged(async (user) => {
        if (!user) { location.href='login.html'; return; }
        const uid = user.uid;
        let profile = { email: user.email, role: 'student', class: '' };
        try { const doc = await FB.db.collection('users').doc(uid).get(); if (doc && doc.exists) profile = Object.assign(profile, doc.data()); } catch(e){ console.warn('profile load failed', e); }
        const role = (profile.role || 'student').toLowerCase();
        safeText(userRoleEl, role.charAt(0).toUpperCase()+role.slice(1));
        safeText(userInfoEl, `${profile.name ? profile.name + ' · ' : ''}${profile.email || user.email}`);

        if (role === 'teacher') { teacherView.style.display='block'; studentView.style.display='none'; initTeacher(uid, profile); }
        else { teacherView.style.display='none'; studentView.style.display='block'; initStudent(uid, profile); }
      }, (err)=>{ console.error('auth observer error', err); if (dashboardMsg) dashboardMsg.textContent='Auth observer failed'; });

      // teacher init
      function initTeacher(uid, profile) {
        ensureRevealVisible();

        // ensure a teacher timetable table exists (creates it if missing)
        let teacherTable = teacherView && teacherView.querySelector('#teacherTable');
        if (!teacherTable && teacherView) {
          teacherTable = document.createElement('table');
          teacherTable.id = 'teacherTable';
          teacherTable.style.width = '100%';
          teacherTable.style.borderCollapse = 'collapse';
          teacherTable.innerHTML = `
            <thead>
              <tr style="text-align:left;border-bottom:1px solid rgba(15,23,36,0.06)">
                <th style="padding:10px">Day</th>
                <th style="padding:10px">Time</th>
                <th style="padding:10px">Title</th>
                <th style="padding:10px">Class</th>
              </tr>
            </thead>
            <tbody></tbody>
          `;
          // place table below the teacher session list (if exists) otherwise append to teacherView
          if (teacherSessionList && teacherSessionList.parentNode) {
            teacherSessionList.parentNode.insertBefore(teacherTable, teacherSessionList.nextSibling);
          } else {
            teacherView.appendChild(teacherTable);
          }
        }

        const teacherTbody = teacherTable ? teacherTable.querySelector('tbody') : null;

        // listen to teacher sessions (populate both list and the new table)
        try {
          showLoader('Loading your sessions...');
          FB.db.collection('sessions').where('creatorId','==',uid).orderBy('day').orderBy('time')
            .onSnapshot(snap => {
              // update list view (existing)
              teacherSessionList.innerHTML = '';
              if (snap.empty) {
                teacherSessionList.innerHTML = '<li class="muted">No sessions yet</li>';
              } else {
                snap.forEach(doc => {
                  const d = doc.data();
                  const li = document.createElement('li');
                  li.innerHTML = `<div><strong>${d.time||''}</strong> — ${d.title||''}<div class="muted">Class: ${d.class||''}</div></div>`;
                  teacherSessionList.appendChild(li);
                });
              }

              // update table view
              if (teacherTbody) {
                teacherTbody.innerHTML = '';
                if (snap.empty) {
                  const tr = document.createElement('tr');
                  const td = document.createElement('td');
                  td.colSpan = 4;
                  td.style.padding = '12px';
                  td.style.color = 'var(--muted)';
                  td.textContent = 'No sessions yet';
                  tr.appendChild(td);
                  teacherTbody.appendChild(tr);
                } else {
                  snap.forEach(doc => {
                    const d = doc.data();
                    const tr = document.createElement('tr');

                    const dayCell = document.createElement('td');
                    dayCell.style.padding = '10px';
                    dayCell.textContent = DAY_NAMES[String(d.day)] || String(d.day) || '';
                    tr.appendChild(dayCell);

                    const timeCell = document.createElement('td');
                    timeCell.style.padding = '10px';
                    timeCell.textContent = d.time || '';
                    tr.appendChild(timeCell);

                    const titleCell = document.createElement('td');
                    titleCell.style.padding = '10px';
                    titleCell.textContent = d.title || '';
                    tr.appendChild(titleCell);

                    const classCell = document.createElement('td');
                    classCell.style.padding = '10px';
                    classCell.textContent = (d.class || '').toUpperCase();
                    tr.appendChild(classCell);

                    teacherTbody.appendChild(tr);
                  });
                }
              }

              hideLoader();
            }, e => { console.warn('teacher sessions listen error', e); hideLoader(); });
        } catch(e){ console.warn('teacher init listen failed', e); hideLoader(); }

        // submit (existing)
        teacherForm.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const title = teacherForm.title?.value?.trim() || '';
          const cls = teacherForm.class?.value?.trim() || '';
          const day = teacherForm.day?.value ? parseInt(teacherForm.day.value,10) : null;
          const time = teacherForm.time?.value || '';
          if (!title || !cls || !day || !time) { showToast('Complete all fields', true); return; }
          try { showLoader('Saving session...'); await FB.addSessionToDB({ title, class: cls, day, time, creatorId: uid, creatorName: profile.name || profile.email || '' }); hideLoader(); showToast('Saved'); teacherForm.reset(); } catch(err){ hideLoader(); console.error(err); showToast('Save failed', true); }
        });
      }

      // student init (subscribe to their class in real time)
      let studentUnsub = null;
      function subscribeStudentClass(cls) {
        if (studentUnsub) { try { studentUnsub(); } catch(e){} studentUnsub = null; }
        if (!cls) { if (studentTableBody) studentTableBody.innerHTML = '<tr><td colspan="4">No class selected</td></tr>'; return; }
        showLoader('Loading timetable...');
        studentUnsub = FB.db.collection('sessions').where('class','==',cls).orderBy('day').orderBy('time')
          .onSnapshot(snapshot => {
            if (!studentTableBody) { hideLoader(); return; }
            studentTableBody.innerHTML = '';
            if (snapshot.empty) { studentTableBody.innerHTML = `<tr><td colspan="4">No scheduled sessions for ${cls.toUpperCase()}</td></tr>`; hideLoader(); return; }
            snapshot.forEach(doc => { const d = doc.data(); const tr=document.createElement('tr'); tr.innerHTML = `<td>${d.day||''}</td><td>${d.time||''}</td><td>${d.title||''}</td><td>${d.creatorName||''}</td>`; studentTableBody.appendChild(tr); });
            hideLoader();
          }, err => { console.error('student subscription error', err); if (studentTableBody) studentTableBody.innerHTML = '<tr><td colspan="4">Failed to load timetable</td></tr>'; hideLoader(); });
      }

      function initStudent(uid, profile) {
        ensureRevealVisible();
        // set class select to student's class if present
        const cls = (profile.class || profile.schoolClass || '').toLowerCase();
        if (studentClassSelect) {
          if (cls && DEFAULT_CLASSES.includes(cls)) { studentClassSelect.value = cls; } else { studentClassSelect.selectedIndex = 0; }
          subscribeStudentClass(studentClassSelect.value);
          studentClassSelect.addEventListener('change', () => subscribeStudentClass(studentClassSelect.value));
        }
      }

    } catch (err) {
      console.error('main DOM error', err);
      ensureRevealVisible();
      hideLoader();
    }
  });

  // expose for console/testing
  try { window.app = Object.assign(window.app || {}, { showLoader, hideLoader, DEFAULT_CLASSES }); } catch(e) {}

})();