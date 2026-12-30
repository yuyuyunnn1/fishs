const KEY = {
  imgs:'home_imgs', name:'home_name', bio:'home_bio',
  cards:'home_cards2', groups:'home_groups2',
  replyGroup:'home_replyGroup',
  peerName:'home_peerName', msgs:'home_msgs',
  anniversary:'home_anniversary', distEl:'home_distEl',
};
const MO_PEER_POSTS = [
  '今天也路过那家店，没进去。',
  '深夜的风有点凉。',
  '有人问我最近怎么样，我说挺好的。',
  '把想说的话都删掉了。',
  '今天的天很蓝，可惜你没看到。',
  '一个人吃饭，好像也习惯了。',
  '听了那首歌，一下子就想起你了。',
  '最近睡得很晚，但也没在想什么。'
];
function moPeerComment() {
  const pool = getAllItems().filter(c => c.enabled).map(c => c.text).filter(Boolean);
  if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
  return MO_PEER_CMTS[Math.floor(Math.random() * MO_PEER_CMTS.length)];
}
const EMOJI_KEY = 'home_emojis';
const BG_KEY = 'home_chatBg';

const $ = id => document.getElementById(id);
const ls = { get: k => localStorage.getItem(k), set: (k,v) => localStorage.setItem(k,v) };

function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 1800);
}

function nowHM() {
  const d = new Date();
  return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
}

const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const pad = n => String(n).padStart(2,'0');
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v,a,b) => Math.min(b, Math.max(a,v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const dcMonths = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sept','Oct','Nov','Dec'];
const dcWeekL = ['S','S','M','TUE','W','T','F'];

function tick() {
  const d = new Date(), h = d.getHours();
  const tEl = $('time'); if (tEl) tEl.textContent = `${pad(h % 12 || 12)}:${pad(d.getMinutes())}`;
  const wEl = $('weekday'); if (wEl) wEl.textContent = days[d.getDay()];

  const dcM = $('dcMonth'); if (dcM) dcM.textContent = dcMonths[d.getMonth()];
  const dcD = $('dcDays');
  if (dcD) {
    const today = d.getDay();
    dcD.innerHTML = dcWeekL.map((w, i) => {
      const num = new Date(d.getFullYear(), d.getMonth(), d.getDate() - today + i).getDate();
      return `<span class="dc-d${i === today ? ' on' : ''}"><em>${w}</em><b>${num}</b></span>`;
    }).join('');
  }
}
tick();
setInterval(tick, 1000);

function updateDayCount() {
  const anniversaryStr = ls.get(KEY.anniversary);
  if (!anniversaryStr) {
    $('dayCount').textContent = '0';
    return;
  }
  const anniversary = new Date(anniversaryStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  anniversary.setHours(0, 0, 0, 0);
  const daysDiff = Math.floor((today - anniversary) / (1000 * 60 * 60 * 24));
  $('dayCount').textContent = Math.max(0, daysDiff);
}
updateDayCount();
setInterval(updateDayCount, 60000);

let currentImgTarget = null;
const imgMap = JSON.parse(ls.get(KEY.imgs) || '{}');

function applyImgs() {
  const r = document.documentElement.style;
  if (imgMap.banner)   r.setProperty('--banner',   `url("${imgMap.banner}")`);
  if (imgMap.avatar)   r.setProperty('--avatar',   `url("${imgMap.avatar}")`);
  if (imgMap.cover)    r.setProperty('--cover',    `url("${imgMap.cover}")`);
  if (imgMap.peer) {
    r.setProperty('--peer', `url("${imgMap.peer}")`);
    if ($('peerAva')) $('peerAva').style.backgroundImage = `url("${imgMap.peer}")`;
  }
  if (imgMap.talkL) $('tc-l') && ($('tc-l').style.backgroundImage = `url("${imgMap.talkL}")`);
  if (imgMap.talkR) $('tc-r') && ($('tc-r').style.backgroundImage = `url("${imgMap.talkR}")`);
}
applyImgs();

/* ===== U WIDGETS ===== */
const UW_KEY = 'home_uWidgets';
let uData = JSON.parse(ls.get(UW_KEY) || 'null') || {
  L: { ava:'', text:'所以我出现了' },
  R: { ava:'', text:'我許願天使降臨' }
};
function saveU() { ls.set(UW_KEY, JSON.stringify(uData)); }

function renderU() {
  const box = $('uChat');
  if (!box) return;
  box.innerHTML = ['L','R'].map(side => {
    const d = uData[side] || {ava:'', text:''};
    return `
      <div class="u-line ${side === 'R' ? 'r' : ''}" style="${side === 'R' ? 'margin-top:-10px' : ''}">
        <div class="u-ava" data-side="${side}"
             style="${d.ava ? `background-image:url('${d.ava}')` : ''}"></div>
        <div class="u-bub" contenteditable="true" data-side="${side}"
             data-ph="输入文字">${esc(d.text || '')}</div>
      </div>`;
  }).join('');

  box.querySelectorAll('.u-ava').forEach(el => {
    el.addEventListener('click', () => {
      currentImgTarget = 'u_' + el.dataset.side;
      $('filePicker').click();
    });
  });

  box.querySelectorAll('.u-bub').forEach(el => {
    el.addEventListener('blur', () => {
      const side = el.dataset.side;
      uData[side].text = el.textContent.trim();
      saveU();
    });
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); el.blur(); }
    });
  });
}
renderU();

function compressImage(file, maxSide, cb) {
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, maxSide/Math.max(img.width,img.height));
      const c = document.createElement('canvas');
      c.width=Math.round(img.width*s); c.height=Math.round(img.height*s);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      cb(c.toDataURL('image/jpeg',0.8));
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

document.querySelectorAll('.pickable').forEach(el => {
  el.addEventListener('click', () => { currentImgTarget = el.dataset.img; $('filePicker').click(); });
});

$('filePicker').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file || !currentImgTarget) return;
  compressImage(file, 1280, data => {
    if (currentImgTarget === 'u_L' || currentImgTarget === 'u_R') {
      const side = currentImgTarget.slice(2);
      uData[side].ava = data;
      saveU(); renderU();
    } else {
      imgMap[currentImgTarget] = data;
      ls.set(KEY.imgs, JSON.stringify(imgMap));
      applyImgs();
    }
  });
  e.target.value = '';
});

const nameEl = $('nameEl'), bioEl = $('bioEl');
if (ls.get(KEY.name)) nameEl.textContent = ls.get(KEY.name);
if (ls.get(KEY.bio))  bioEl.textContent  = ls.get(KEY.bio);
nameEl.addEventListener('blur', () => ls.set(KEY.name, nameEl.textContent));
bioEl .addEventListener('blur', () => ls.set(KEY.bio,  bioEl.textContent));

const distEl = $('distEl');
if (ls.get(KEY.distEl)) distEl.textContent = ls.get(KEY.distEl);
distEl.addEventListener('blur', () => ls.set(KEY.distEl, distEl.textContent));

let playing = false;
function dcSyncPlayIcon() {
  const el = $('dcPlayIcon'); if (!el) return;
  el.innerHTML = playing
    ? '<rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/>'
    : '<path d="M8 5l11 7-11 7z"/>';
}
$('dcPlay').onclick = () => {
  playing = !playing;
  const cv = document.querySelector('.dc-cover');
  if (cv) cv.classList.toggle('spin', playing);
  dcSyncPlayIcon();
};
$('dcPrev').onclick = () => showToast('上一首');
$('dcNext').onclick = () => showToast('下一首');
dcSyncPlayIcon();

function openPage(id)  { $(id).classList.add('open'); }
function closePage(id) { $(id).classList.remove('open'); }

function syncDockHidden() {
  const hide = ['chatPage', 'momentsPage', 'musicPage'].some(id => $(id).classList.contains('open'));
  $('phone').classList.toggle('chat-open', hide);
}

document.querySelectorAll('[data-close]').forEach(btn => {
  btn.addEventListener('click', () => {
    closePage(btn.dataset.close);
    syncDockHidden();
    setNav(0);
  });
});

$('openChat') .addEventListener('click', () => { renderMsgs(); openPage('chatPage'); $('phone').classList.add('chat-open'); });
$('openCards').addEventListener('click', () => { renderCardsPage(); openPage('cardsPage'); });
$('openSet')  .addEventListener('click', () => openPage('setPage'));
$('openMoments').addEventListener('click', () => {
  openPage('momentsPage');
  $('phone').classList.add('chat-open');
  try { renderMoments(); } catch (e) { console.error(e); }
});

/* ===== 本地音乐库 ===== */
const MUSIC_META_KEY = 'home_musicList';
const MUSIC_CUR_KEY = 'home_curSong';
let mSongs = JSON.parse(ls.get(MUSIC_META_KEY) || '[]');
let mCurSong = JSON.parse(ls.get(MUSIC_CUR_KEY) || 'null');
const mBlobCache = new Map(); // id -> ObjectURL
let mDBPromise = null;

function openMusicDB() {
  if (mDBPromise) return mDBPromise;
  mDBPromise = new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('no indexedDB'));
    const req = indexedDB.open('home_music_db', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('files')) db.createObjectStore('files');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return mDBPromise;
}

async function saveMusicBlob(id, blob) {
  const db = await openMusicDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('files', 'readwrite');
    tx.objectStore('files').put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getMusicBlob(id) {
  const db = await openMusicDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('files', 'readonly');
    const req = tx.objectStore('files').get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function deleteMusicBlob(id) {
  const db = await openMusicDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('files', 'readwrite');
    tx.objectStore('files').delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function saveMusicMeta() {
  ls.set(MUSIC_META_KEY, JSON.stringify(mSongs));
}

function syncMPlayIcon(on) {
  const el = $('mPlayIcon');
  if (!el) return;
  el.innerHTML = on
    ? '<rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/>'
    : '<path d="M8 5l11 7-11 7z"/>';
}

function updateChipStatus(isPlaying) {
  const chip = document.querySelector('.chip');
  if (chip) {
    chip.innerHTML = isPlaying
      ? '🎧 <div class="wave"><i></i><i></i><i></i><i></i><i></i></div> 听歌中'
      : '🎵 未放曲';
  }
  const song = mCurSong || JSON.parse(ls.get(MUSIC_CUR_KEY) || 'null');
  const cover = song && song.cover ? song.cover : null;
  if (cover) {
    document.documentElement.style.setProperty('--cover', `url("${cover}")`);
    imgMap.cover = cover;
    ls.set(KEY.imgs, JSON.stringify(imgMap));
  }
  if (song) {
    if ($('dcTitle')) $('dcTitle').textContent = song.name || 'YOU MAKE ME SAD';
    if ($('dcSub')) $('dcSub').textContent = song.artist || 'LOVELY BOMB';
  }
  const cv = document.querySelector('.dc-cover');
  if (cv) cv.classList.toggle('spin', !!isPlaying);
}

function renderMusicList() {
  const box = $('mSongList');
  if (!box) return;
  if (!mSongs.length) {
    box.innerHTML = '<div class="empty">还没有上传音乐</div>';
    return;
  }
  const curId = mCurSong ? mCurSong.id : null;
  box.innerHTML = mSongs.map((s, idx) => `
    <div class="m-song${s.id === curId ? ' playing' : ''}" onclick="playLocalSong('${s.id}')">
      <div class="m-song-cover" style="${s.cover ? `background-image:url('${s.cover}')` : ''}"></div>
      <div class="m-song-info">
        <b>${esc(s.name || '未知歌曲')}</b>
        <span>${esc(s.artist || '未知歌手')}</span>
      </div>
      <button class="m-song-edit" onclick="event.stopPropagation();editLocalSong(${idx})">✎</button>
      <button class="m-song-del" onclick="event.stopPropagation();delLocalSong('${s.id}')">×</button>
    </div>
  `).join('');
}

function renderMusicPage() {
  renderMusicList();
  const saved = mCurSong || JSON.parse(ls.get(MUSIC_CUR_KEY) || 'null');
  if (saved) {
    mCurSong = saved;
    if ($('mName')) $('mName').textContent = saved.name || '—';
    if ($('mArtist')) $('mArtist').textContent = saved.artist || '—';
    if ($('mCover')) $('mCover').style.backgroundImage = saved.cover ? `url("${saved.cover}")` : '';
    if ($('mPlayer')) $('mPlayer').style.display = 'flex';
    const a = $('mAudio');
    syncMPlayIcon(a ? !a.paused : false);
  }
}

window.playLocalSong = async id => {
  const song = mSongs.find(x => x.id === id);
  if (!song) return;
  let url = mBlobCache.get(id);
  if (!url) {
    try {
      const blob = await getMusicBlob(id);
      if (!blob) return showToast('找不到音频文件，请重新上传');
      url = URL.createObjectURL(blob);
      mBlobCache.set(id, url);
    } catch {
      return showToast('读取音频失败');
    }
  }
  mCurSong = song;
  ls.set(MUSIC_CUR_KEY, JSON.stringify(song));
  if ($('mName')) $('mName').textContent = song.name || '—';
  if ($('mArtist')) $('mArtist').textContent = song.artist || '—';
  if ($('mCover')) $('mCover').style.backgroundImage = song.cover ? `url("${song.cover}")` : '';
  if ($('mPlayer')) $('mPlayer').style.display = 'flex';
  const a = $('mAudio');
  if (a) {
    if (a.src !== url) a.src = url;
    try {
      await a.play();
      ls.set('home_playing', '1');
      syncMPlayIcon(true);
      updateChipStatus(true);
    } catch {
      syncMPlayIcon(false);
      updateChipStatus(false);
      showToast('播放被拦截，请再点一下播放键');
    }
  }
  renderMusicList();
};

window.editLocalSong = idx => {
  const s = mSongs[idx];
  if (!s) return;
  const name = prompt('歌曲名', s.name || '');
  if (name === null) return;
  const artist = prompt('歌手', s.artist || '');
  if (artist === null) return;
  s.name = name.trim() || s.name;
  s.artist = artist.trim() || '未知歌手';
  saveMusicMeta();
  if (mCurSong && mCurSong.id === s.id) {
    mCurSong = s;
    ls.set(MUSIC_CUR_KEY, JSON.stringify(s));
    if ($('mName')) $('mName').textContent = s.name;
    if ($('mArtist')) $('mArtist').textContent = s.artist;
    updateChipStatus($('mAudio') && !$('mAudio').paused);
  }
  renderMusicList();
};

window.delLocalSong = async id => {
  if (!confirm('删除这首歌曲？')) return;
  mSongs = mSongs.filter(x => x.id !== id);
  saveMusicMeta();
  const url = mBlobCache.get(id);
  if (url) { URL.revokeObjectURL(url); mBlobCache.delete(id); }
  try { await deleteMusicBlob(id); } catch {}
  if (mCurSong && mCurSong.id === id) {
    mCurSong = null;
    ls.set(MUSIC_CUR_KEY, 'null');
    ls.set('home_playing', '0');
    const a = $('mAudio');
    if (a) { a.pause(); a.removeAttribute('src'); }
    if ($('mPlayer')) $('mPlayer').style.display = 'none';
    syncMPlayIcon(false);
    updateChipStatus(false);
  }
  renderMusicList();
  showToast('已删除')
  };
document.querySelectorAll('.apps .app')[3].addEventListener('click', () => {
  openPage('musicPage');
  $('phone').classList.add('chat-open');
  renderMusicPage();
});

if ($('mFilePicker')) {
  $('mFilePicker').addEventListener('change', async e => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    let added = 0;
    let persistFailed = false;
    for (const file of files) {
      const id = 'song_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      const rawName = (file.name || '未命名').replace(/\.[^.]+$/, '');
      const parts = rawName.split(/\s*[-–—]\s*/);
      const artist = parts.length >= 2 ? parts[0].trim() : '本地音乐';
      const name = parts.length >= 2 ? parts.slice(1).join(' - ').trim() : rawName.trim();
      const song = { id, name: name || '未知歌曲', artist: artist || '本地音乐', cover: '' };
      try {
        await saveMusicBlob(id, file);
      } catch {
        persistFailed = true;
      }
      mBlobCache.set(id, URL.createObjectURL(file));
      mSongs.push(song);
      added++;
    }
    saveMusicMeta();
    renderMusicList();
    e.target.value = '';
    if (persistFailed) {
      showToast(`已导入 ${added} 首（当前环境仅限本次打开播放）`);
    } else {
      showToast(`已上传 ${added} 首歌曲`);
    }
  });
}

if ($('mPlayBtn')) {
  $('mPlayBtn').addEventListener('click', async () => {
    const a = $('mAudio');
    if (!a) return;
    if (!a.src) {
      if (mCurSong && mSongs.some(x => x.id === mCurSong.id)) {
        await window.playLocalSong(mCurSong.id);
      } else if (mSongs.length) {
        await window.playLocalSong(mSongs[0].id);
      } else {
        showToast('请先上传音乐文件');
      }
      return;
    }
    if (a.paused) {
      try {
        await a.play();
        ls.set('home_playing', '1');
        syncMPlayIcon(true);
        updateChipStatus(true);
      } catch {
        showToast('播放失败');
      }
    } else {
      a.pause();
      ls.set('home_playing', '0');
      syncMPlayIcon(false);
      updateChipStatus(false);
    }
  });
}

if ($('mAudio')) {
  $('mAudio').addEventListener('ended', () => {
    const idx = mCurSong ? mSongs.findIndex(x => x.id === mCurSong.id) : -1;
    if (mSongs.length && idx >= 0) {
      const next = mSongs[(idx + 1) % mSongs.length];
      window.playLocalSong(next.id);
    } else {
      ls.set('home_playing', '0');
      syncMPlayIcon(false);
      updateChipStatus(false);
    }
  });
}

if ($('mCover')) {
  $('mCover').addEventListener('click', () => {
    if (!mCurSong) return;
    const idx = mSongs.findIndex(x => x.id === mCurSong.id);
    if (idx >= 0) window.editLocalSong(idx);
  });
}

/* ===== 网易云 API 对接 ===== */
const NCM_API_KEY = 'home_ncmApi';
const NCM_COOKIE_KEY = 'home_ncmCookie';
const NCM_USER_KEY = 'home_ncmUser';
let ncmQrTimer = null;
let ncmTrackCache = [];

function getNcmApi() {
  return (ls.get(NCM_API_KEY) || 'http://localhost:3000').replace(/\/+$/, '');
}
function getNcmCookie() {
  return ls.get(NCM_COOKIE_KEY) || '';
}
function ncmUrl(path, params = {}) {
  const qs = new URLSearchParams(params);
  const ck = getNcmCookie();
  if (ck && !qs.has('cookie')) qs.set('cookie', ck);
  qs.set('timestamp', Date.now());
  return `${getNcmApi()}${path}?${qs.toString()}`;
}
function syncNcmUI() {
  if ($('ncmApiInput')) $('ncmApiInput').value = getNcmApi();
  if ($('ncmStatus')) {
    const user = ls.get(NCM_USER_KEY);
    $('ncmStatus').textContent = user ? `已登录：${user}` : '未登录（不登录也能搜歌播放）';
  }
}
syncNcmUI();

if ($('ncmSaveApiBtn')) {
  $('ncmSaveApiBtn').addEventListener('click', () => {
    const v = ($('ncmApiInput').value || '').trim().replace(/\/+$/, '');
    if (!v) return showToast('请输入 API 地址');
    ls.set(NCM_API_KEY, v);
    showToast('API 地址已保存');
  });
}

if ($('ncmLoginBtn')) {
  $('ncmLoginBtn').addEventListener('click', async () => {
    if (ncmQrTimer) { clearInterval(ncmQrTimer); ncmQrTimer = null; }
    const box = $('ncmQrBox');
    const st = $('ncmStatus');
    box.style.display = 'block';
    box.innerHTML = '正在获取二维码...';
    try {
      const kRes = await fetch(ncmUrl('/login/qr/key'));
      const kData = await kRes.json();
      const key = kData.data && kData.data.unikey;
      if (!key) throw new Error('no key');

      const cRes = await fetch(ncmUrl('/login/qr/create', { key, qrimg: 'true' }));
      const cData = await cRes.json();
      const img = cData.data && cData.data.qrimg;
      if (!img) throw new Error('no qrimg');

      box.innerHTML = `<img src="${img}" alt="扫码登录"><div class="ncm-tip">用网易云 App 扫码</div>`;
      st.textContent = '等待扫码...';

      ncmQrTimer = setInterval(async () => {
        try {
          const chk = await (await fetch(ncmUrl('/login/qr/check', { key }))).json();
          if (chk.code === 800) {
            clearInterval(ncmQrTimer); ncmQrTimer = null;
            st.textContent = '二维码已过期，请重新点击扫码登录';
          } else if (chk.code === 802) {
            st.textContent = '已扫码，请在手机上确认';
          } else if (chk.code === 803) {
            clearInterval(ncmQrTimer); ncmQrTimer = null;
            ls.set(NCM_COOKIE_KEY, chk.cookie || '');
            box.style.display = 'none';
            box.innerHTML = '';
            let nick = '网易云用户';
            try {
              const acc = await (await fetch(ncmUrl('/user/account'))).json();
              if (acc.profile && acc.profile.nickname) nick = acc.profile.nickname;
              if (acc.profile && acc.profile.userId) ls.set('home_ncmUid', String(acc.profile.userId));
            } catch {}
            ls.set(NCM_USER_KEY, nick);
            syncNcmUI();
            showToast('登录成功');
          }
        } catch {}
      }, 2500);
    } catch {
      box.style.display = 'none';
      st.textContent = '连不上后端，请检查 API 地址和 Termux 是否在运行';
    }
  });
}

const dockItems = [...document.querySelectorAll('.dock .dicon')];function renderNcmSongs(list) {
  ncmTrackCache = list || [];
  const box = $('ncmList');
  if (!box) return;
  if (!ncmTrackCache.length) {
    box.innerHTML = '<div class="ncm-tip">没有找到歌曲</div>';
    return;
  }
  box.innerHTML = ncmTrackCache.map((s, idx) => {
    const ar = (s.ar || s.artists || []).map(a => a.name).join(' / ');
    const cover = (s.al && s.al.picUrl) || (s.album && s.album.picUrl) || '';
    return `
      <div class="m-song" onclick="playNcmSong(${idx})">
        <div class="m-song-cover" style="${cover ? `background-image:url('${cover}')` : ''}"></div>
        <div class="m-song-info">
          <b>${esc(s.name || '未知歌曲')}</b>
          <span>${esc(ar || '未知歌手')}</span>
        </div>
      </div>`;
  }).join('');
}

window.playNcmSong = async idx => {
  const s = ncmTrackCache[idx];
  if (!s) return;
  try {
    let url = '';
    const r1 = await (await fetch(ncmUrl('/song/url/v1', { id: s.id, level: 'standard' }))).json();
    url = r1.data && r1.data[0] && r1.data[0].url;
    if (!url) {
      const r2 = await (await fetch(ncmUrl('/song/url', { id: s.id }))).json();
      url = r2.data && r2.data[0] && r2.data[0].url;
    }
    if (!url) return showToast('暂无播放地址（可能是VIP/无版权）');
    const ar = (s.ar || s.artists || []).map(a => a.name).join(' / ');
    const cover = (s.al && s.al.picUrl) || (s.album && s.album.picUrl) || '';
    mCurSong = { id: 'ncm_' + s.id, name: s.name, artist: ar, cover, isNcm: true };
    ls.set(MUSIC_CUR_KEY, JSON.stringify(mCurSong));
    if ($('mName')) $('mName').textContent = s.name || '—';
    if ($('mArtist')) $('mArtist').textContent = ar || '—';
    if ($('mCover')) $('mCover').style.backgroundImage = cover ? `url("${cover}")` : '';
    if ($('mPlayer')) $('mPlayer').style.display = 'flex';
    const a = $('mAudio');
    if (a) {
      a.src = url;
      await a.play();
      ls.set('home_playing', '1');
      syncMPlayIcon(true);
      updateChipStatus(true);
    }
  } catch {
    showToast('播放失败，检查后端连接');
  }
};async function doNcmSearch() {
  const kw = ($('ncmSearchInput').value || '').trim();
  if (!kw) return showToast('请输入歌名或歌手');
  $('ncmList').innerHTML = '<div class="ncm-tip">搜索中...</div>';
  try {
    const d = await (await fetch(ncmUrl('/cloudsearch', { keywords: kw, limit: 20 }))).json();
    const list = (d.result && d.result.songs) || [];
    renderNcmSongs(list);
  } catch {
    $('ncmList').innerHTML = '<div class="ncm-tip">连不上后端，请检查地址</div>';
  }
}
if ($('ncmSearchBtn')) $('ncmSearchBtn').addEventListener('click', doNcmSearch);
if ($('ncmSearchInput')) {
  $('ncmSearchInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') doNcmSearch();
  });
}

if ($('ncmMyListBtn')) {
  $('ncmMyListBtn').addEventListener('click', async () => {
    let uid = ls.get('home_ncmUid');
    if (!uid) {
      try {
        const acc = await (await fetch(ncmUrl('/user/account'))).json();
        uid = acc.profile && acc.profile.userId ? String(acc.profile.userId) : '';
        if (uid) ls.set('home_ncmUid', uid);
      } catch {}
    }
    if (!uid) return showToast('请先扫码登录');
    $('ncmList').innerHTML = '<div class="ncm-tip">加载歌单中...</div>';
    try {
      const pl = await (await fetch(ncmUrl('/user/playlist', { uid, limit: 20 }))).json();
      const lists = pl.playlist || [];
      if (!lists.length) {
        $('ncmList').innerHTML = '<div class="ncm-tip">没有找到歌单</div>';
        return;
      }
      $('ncmList').innerHTML = lists.map(p => `
        <div class="m-song" onclick="openNcmPlaylist(${p.id})">
          <div class="m-song-cover" style="${p.coverImgUrl ? `background-image:url('${p.coverImgUrl}')` : ''}"></div>
          <div class="m-song-info">
            <b>${esc(p.name)}</b>
            <span>${p.trackCount || 0} 首</span>
          </div>
        </div>`).join('');
    } catch {
      $('ncmList').innerHTML = '<div class="ncm-tip">读取歌单失败</div>';
    }
  });
}

window.openNcmPlaylist = async id => {
  $('ncmList').innerHTML = '<div class="ncm-tip">加载歌曲中...</div>';
  try {
    const d = await (await fetch(ncmUrl('/playlist/track/all', { id, limit: 50 }))).json();
    renderNcmSongs(d.songs || []);
  } catch {
    $('ncmList').innerHTML = '<div class="ncm-tip">加载歌曲失败</div>';
  }
};
function setNav(i) { dockItems.forEach((d,k) => d.classList.toggle('active', k === i)); }
dockItems[0].addEventListener('click', () => { closePage('cardsPage'); closePage('setPage'); setNav(0); });
dockItems[1].addEventListener('click', () => { closePage('setPage'); setNav(1); });
dockItems[2].addEventListener('click', () => { closePage('cardsPage'); setNav(2); });
setNav(0);

let cardData  = JSON.parse(ls.get(KEY.cards)  || '{"未分组":[]}');
let groupList = JSON.parse(ls.get(KEY.groups) || '["未分组"]');
let replyGroup = ls.get(KEY.replyGroup) || '全部';

if (cardData['未分组'] && typeof cardData['未分组'][0] === 'string') {
  cardData['未分组'] = cardData['未分组'].map(t => ({text: t, enabled: true}));
}

function saveCardData() {
  ls.set(KEY.cards,  JSON.stringify(cardData));
  ls.set(KEY.groups, JSON.stringify(groupList));
}

function getAllItems() { return Object.values(cardData).flat(); }
function getGroupItems(g) {
  if (g === '全部') return getAllItems();
  return cardData[g] || [];
}
function allTexts() { return getAllItems().map(c => c.text); }

let filterGroup = '全部', searchQuery = '', editIndex = null, modalGroup = '未分组';

function renderCardsPage() {
  renderFilterChips(); renderCards(); renderStat();
  $('searchInput').value = searchQuery;
}

function renderFilterChips() {
  const all = ['全部', ...groupList];
  $('filterChips').innerHTML = all.map(g => {
    const on = g === filterGroup ? 'on' : '';
    const canDel = g !== '全部' && g !== '未分组';
    const x = canDel ? `<span class="g-x" onclick="event.stopPropagation();delGroup('${g}')">×</span>` : '';
    return `<button class="cl-ftag ${on}" onclick="setFilter('${g}')">${g}${x}</button>`;
  }).join('') + `<button class="cl-ftag" onclick="addGroup()">＋ 新建分组</button>`;
}

window.setFilter = g => { filterGroup = g; renderFilterChips(); renderCards(); renderStat(); };

window.addGroup = () => {
  const name = prompt('输入分组名');
  if (!name || !name.trim()) return;
  const n = name.trim();
  if (groupList.includes(n)) return showToast('分组已存在');
  groupList.push(n); cardData[n] = [];
  saveCardData(); renderCardsPage();
};

window.delGroup = g => {
  if (!confirm(`删除分组「${g}」？字卡移到未分组`)) return;
  cardData['未分组'].push(...(cardData[g] || []));
  delete cardData[g];
  groupList = groupList.filter(x => x !== g);
  if (filterGroup === g) filterGroup = '全部';
  saveCardData(); renderCardsPage();
  showToast(`「${g}」已删除`);
};

function renderCards() {
  const list = $('cardList');
  let items = filterGroup === '全部'
    ? groupList.flatMap(g => (cardData[g]||[]).map((c,i) => ({...c, group:g, idx:i})))
    : (cardData[filterGroup]||[]).map((c,i) => ({...c, group:filterGroup, idx:i}));
  if (searchQuery) items = items.filter(c => c.text.includes(searchQuery));
  if (!items.length) { list.innerHTML = '<div class="empty" style="margin-top:30px">没有字卡</div>'; return; }
  list.innerHTML = items.map(c => `
    <div class="wcard2">
      <div class="wcard2-text">${c.text}</div>
      <div class="wcard2-foot">
        <span class="wtag2">${c.group}</span>
        <div class="wcard2-acts">
          <button class="w-toggle ${c.enabled?'on':'off'}" onclick="toggleCard('${c.group}',${c.idx})"></button>
          <button class="w-act" onclick="editCard('${c.group}',${c.idx})">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#555" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4z"/></svg>
          </button>
          <button class="w-act" onclick="deleteCard('${c.group}',${c.idx})">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#e55" stroke-width="2"><path d="M3 6h18M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2"/></svg>
          </button>
        </div>
      </div>
    </div>`).join('');
}

function renderStat() {
  const all = getAllItems();
  $('cardStat').textContent = `共 ${all.length} 张 · 启用 ${all.filter(c=>c.enabled).length} 张 · 完全随机`;
}

window.toggleCard = (g,i) => { cardData[g][i].enabled = !cardData[g][i].enabled; saveCardData(); renderCards(); renderStat(); };
window.deleteCard = (g,i) => { cardData[g].splice(i,1); saveCardData(); renderCards(); renderStat(); };
window.editCard = (g,i) => {
  editIndex = {group:g, idx:i};
  $('modalTitle').textContent = '编辑字卡';
  $('modalInput').value = cardData[g][i].text;
  modalGroup = g; renderModalGroups();
  $('modalBg').classList.add('show');
};

$('newCardBtn').addEventListener('click', () => {
  editIndex = null;
  $('modalTitle').textContent = '新增字卡';
  $('modalInput').value = '';
  modalGroup = filterGroup === '全部' ? '未分组' : filterGroup;
  renderModalGroups();
  $('modalBg').classList.add('show');
});

function renderModalGroups() {
  $('modalGroups').innerHTML = groupList.map(g =>
    `<button class="mg-chip ${g===modalGroup?'on':''}" onclick="setModalGroup('${g}')">${g}</button>`
  ).join('');
}
window.setModalGroup = g => { modalGroup = g; renderModalGroups(); };

$('modalCancel').addEventListener('click', () => $('modalBg').classList.remove('show'));
$('modalOk').addEventListener('click', () => {
  const text = $('modalInput').value.trim();
  if (!text) return showToast('请输入内容');
  if (editIndex) {
    cardData[editIndex.group][editIndex.idx].text = text;
    saveCardData(); showToast('已更新');
  } else {
    const lines = text.split('\n').map(l=>l.trim()).filter(l=>l);
    const existing = allTexts(); let added=0, skip=0;
    lines.forEach(line => {
      if (existing.includes(line)) skip++;
      else { cardData[modalGroup].push({text:line, enabled:true}); existing.push(line); added++; }
    });
    saveCardData();
    showToast(`新增 ${added} 条${skip?'，重复跳过 '+skip+' 条':''}`);
  }
  $('modalBg').classList.remove('show');
  renderCards(); renderStat();
});

$('modalBg').addEventListener('click', e => { if (e.target===$('modalBg')) $('modalBg').classList.remove('show'); });
$('searchInput').addEventListener('input', e => { searchQuery = e.target.value.trim(); renderCards(); });

new MutationObserver(() => {
  $('phone').classList.toggle('modal-open', $('modalBg').classList.contains('show'));
}).observe($('modalBg'), {attributes:true, attributeFilter:['class']});

$('exportBtn').addEventListener('click', () => {
  const json = JSON.stringify({groups:groupList, cards:cardData}, null, 2);
  const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(new Blob([json],{type:'application/json'})), download:'字卡库.json'});
  a.click(); showToast('已导出');
});

$('importBtn').addEventListener('click', () => $('importPicker').click());
$('importPicker').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const text = ev.target.result; let added = 0;
      if (file.name.endsWith('.json')) {
        const obj = JSON.parse(text);
        const data = obj.cards || obj;
        const grps = obj.groups || Object.keys(data);
        const existing = allTexts();
        for (const g of grps) {
          if (!groupList.includes(g)) { groupList.push(g); cardData[g]=[]; }
          (data[g]||[]).forEach(c => {
            const t = typeof c==='string'?c:c.text;
            if (!existing.includes(t)) { cardData[g].push({text:t, enabled:typeof c==='object'?c.enabled:true}); existing.push(t); added++; }
          });
        }
      } else {
        const existing = allTexts();
        text.split('\n').map(l=>l.trim()).filter(l=>l).forEach(t => {
          if (!existing.includes(t)) { cardData['未分组'].push({text:t, enabled:true}); existing.push(t); added++; }
        });
      }
      saveCardData(); renderCardsPage();
      showToast(`导入成功，新增 ${added} 条`);
    } catch { showToast('导入失败'); }
  };
  reader.readAsText(file); e.target.value='';
});

$('delAllBtn').addEventListener('click', () => {
  if (!confirm('确定删除所有字卡？')) return;
  for (const g in cardData) cardData[g]=[];
  saveCardData(); renderCards(); renderStat();
  showToast('已全部删除');
});

const cfg = Object.assign({
  cMin:1, cMax:3, wMin:4, wMax:20, prob:50,
  quoteProb:30, peerTfProb:20, peerTfAmts:'5.20,13.14,52',
  patProb:30, callProb:10, callAnswerProb:60, peerInitMsgProb:30,
  momPostProb:20, momCommentProb:15, momLikeProb:25, momReplyProb:15
}, JSON.parse(ls.get('home_chatCfg')||'{}'));

function saveCfg() { ls.set('home_chatCfg', JSON.stringify(cfg)); }

function syncCfgUI() {
  $('cntMin').value = cfg.cMin; $('cntMax').value = cfg.cMax;
  $('waitMin').value = cfg.wMin; $('waitMax').value = cfg.wMax;
  $('waitMinVal').textContent = cfg.wMin+'s'; $('waitMaxVal').textContent = cfg.wMax+'s';
  $('emojiProb').value = cfg.prob; $('emojiProbVal').textContent = cfg.prob+'%';
  $('quoteProb').value = cfg.quoteProb; $('quoteProbVal').textContent = cfg.quoteProb+'%';
  $('peerTfProb').value = cfg.peerTfProb; $('peerTfProbVal').textContent = cfg.peerTfProb+'%';
  $('peerTfAmts').value = cfg.peerTfAmts || '';
  $('patProb').value = cfg.patProb; $('patProbVal').textContent = cfg.patProb+'%';
  $('callProb').value = cfg.callProb; $('callProbVal').textContent = cfg.callProb+'%';
  $('callAnswerProb').value = cfg.callAnswerProb; $('callAnswerProbVal').textContent = cfg.callAnswerProb+'%';
$('momPostProb').value = cfg.momPostProb; $('momPostProbVal').textContent = cfg.momPostProb+'%';
  $('momCommentProb').value = cfg.momCommentProb; $('momCommentProbVal').textContent = cfg.momCommentProb+'%';
  $('momLikeProb').value = cfg.momLikeProb; $('momLikeProbVal').textContent = cfg.momLikeProb+'%';
  $('momReplyProb').value = cfg.momReplyProb; $('momReplyProbVal').textContent = cfg.momReplyProb+'%';
  if ($('peerInitMsgProb')) { $('peerInitMsgProb').value = cfg.peerInitMsgProb; $('peerInitMsgProbVal').textContent = cfg.peerInitMsgProb+'%'; }
}
syncCfgUI();

const anniversaryDateInput = $('anniversaryDate');
if (ls.get(KEY.anniversary)) {
  anniversaryDateInput.value = ls.get(KEY.anniversary);
}
anniversaryDateInput.addEventListener('change', e => {
  if (e.target.value) {
    ls.set(KEY.anniversary, e.target.value);
    updateDayCount();
  }
});

function onCount() {
  let a = clamp(parseInt($('cntMin').value)||1,1,10);
  let b = clamp(parseInt($('cntMax').value)||1,1,10);
  if (a>b) b=a; cfg.cMin=a; cfg.cMax=b; saveCfg(); syncCfgUI();
}
$('cntMin').addEventListener('change', onCount);
$('cntMax').addEventListener('change', onCount);
$('waitMin').addEventListener('input', () => { cfg.wMin=parseInt($('waitMin').value); if(cfg.wMax<cfg.wMin) cfg.wMax=cfg.wMin; saveCfg(); syncCfgUI(); });
$('waitMax').addEventListener('input', () => { cfg.wMax=parseInt($('waitMax').value); if(cfg.wMin>cfg.wMax) cfg.wMin=cfg.wMax; saveCfg(); syncCfgUI(); });
$('emojiProb').addEventListener('input', () => { cfg.prob=parseInt($('emojiProb').value); saveCfg(); syncCfgUI(); });
$('quoteProb').addEventListener('input', () => { cfg.quoteProb=parseInt($('quoteProb').value); saveCfg(); syncCfgUI(); });
$('peerTfProb').addEventListener('input', () => { cfg.peerTfProb=parseInt($('peerTfProb').value); saveCfg(); syncCfgUI(); });
$('peerTfAmts').addEventListener('input', () => { cfg.peerTfAmts=$('peerTfAmts').value; saveCfg(); });
$('patProb').addEventListener('input', () => { cfg.patProb=parseInt($('patProb').value); saveCfg(); syncCfgUI(); });
$('callProb').addEventListener('input', () => { cfg.callProb=parseInt($('callProb').value); saveCfg(); syncCfgUI(); });
$('callAnswerProb').addEventListener('input', () => { cfg.callAnswerProb=parseInt($('callAnswerProb').value); saveCfg(); syncCfgUI(); });
if ($('peerInitMsgProb')) $('peerInitMsgProb').addEventListener('input', () => { cfg.peerInitMsgProb=parseInt($('peerInitMsgProb').value); saveCfg(); syncCfgUI(); });

/* 朋友圈概率 */
$('momPostProb').addEventListener('input', () => { cfg.momPostProb=parseInt($('momPostProb').value); saveCfg(); syncCfgUI(); });
$('momCommentProb').addEventListener('input', () => { cfg.momCommentProb=parseInt($('momCommentProb').value); saveCfg(); syncCfgUI(); });
$('momLikeProb').addEventListener('input', () => { cfg.momLikeProb=parseInt($('momLikeProb').value); saveCfg(); syncCfgUI(); });
$('momReplyProb').addEventListener('input', () => { cfg.momReplyProb=parseInt($('momReplyProb').value); saveCfg(); syncCfgUI(); });

$('backupBtn').addEventListener('click', () => {
  const data = {};
  for (let i=0; i<localStorage.length; i++) {
    const k = localStorage.key(i);
    data[k] = localStorage.getItem(k);
  }
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),
    download: `备份_${new Date().toLocaleDateString('zh')}.json`
  });
  a.click(); showToast('备份已下载');
});

$('restoreBtn').addEventListener('click', () => {
  $('restorePicker').click();
});

$('restorePicker').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const data = JSON.parse(ev.target.result);
      let count = 0;
      for (const key in data) {
        localStorage.setItem(key, data[key]);
        count++;
      }
      showToast(`已导入 ${count} 条数据，即将重启`);
      setTimeout(() => location.reload(), 1500);
    } catch {
      showToast('导入失败，文件格式错误');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});
$('resetBtn').addEventListener('click', () => {
  if (!confirm('确定恢复出厂设置？所有数据都会清除')) return;
  if (!confirm('真的确定吗？不可撤销')) return;
  localStorage.clear();
  showToast('已重置，即将刷新');
  setTimeout(() => location.reload(), 1200);
});

let msgList = JSON.parse(ls.get(KEY.msgs) || '[]');
let isTyping = false;
let quoteMsg = null;

function saveMsgs() { ls.set(KEY.msgs, JSON.stringify(msgList)); }

function addTransfer(from, amount, status) {
  const uid = 'tf-'+Date.now();
  msgList.push({from, type:'transfer', amount, status, time:nowHM(), uid});
  saveMsgs(); renderMsgs();
  return uid;
}

function addMsg(from, text, emoji, quote) {
  msgList.push({from, text:text||'', emoji:emoji||null, quote:quote||null, time:nowHM()});
  saveMsgs(); renderMsgs();
  if (from === 'peer' && !$('chatPage').classList.contains('open')) {
    showNotificationBanner(getPeerName(), emoji ? '[图片]' : (text || ''), imgMap.peer || '', false);
  }
}

function addPatMsg(from, text) {
  msgList.push({from, text, pat:true, time:nowHM()});
  saveMsgs(); renderMsgs();
}

function renderMsgs() {
  const box = $('msgs');
  box.innerHTML = msgList.map((m,idx) => {
    const qBlock = m.quote
      ? `<div class="quote-block">${m.quote.emoji ? '📷 图片' : (m.quote.text || '消息')}</div>`
      : '';
    let content;
    if (m.type === 'transfer') {
      const refunded = m.status === 'refunded';
      const received = m.status === 'received';
      const label = refunded ? '已退还' : (received ? '已收款' : '转账给朋友');
      const icon = refunded
        ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></svg>'
        : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 8l3 4 3-4M12 12v5M9 12.5h6M9 15h6"/></svg>';
      const click = (refunded || received) ? '' : `onclick="openTransfer(${idx})"`;
      content = `<div class="transfer${refunded?' refunded':''}" ${click}>
        <div class="tf-icon">${icon}</div>
        <div class="tf-mid">
          <div class="tf-amt">¥${Number(m.amount).toFixed(2)}</div>
          <div class="tf-label">${label}</div>
        </div>
        <em class="tf-tag">转账</em>
      </div>`;
    } else if (m.type === 'choice') {
      const mine = m.from === 'me';
      const opts = (m.options||[]).map((o,i) => {
        const picked = m.picked === i;
        const dim = m.picked !== null && !picked;
        const locked = mine || m.picked !== null;
        const dis = locked ? 'disabled' : '';
        const click = locked ? '' : `onclick="pickChoice(${idx},${i})"`;
        return `<button class="cc-opt${picked?' picked':''}${dim?' dim':''}" ${dis} ${click}>${esc(o)}</button>`;
      }).join('');
      content = `<div class="choice-card">
        <div class="cc-title">抉择</div>
        ${m.question ? `<div class="cc-q">${esc(m.question)}</div>` : ''}
        <div class="cc-opts">${opts}</div>
        <div class="cc-foot">${m.picked !== null ? '抉择已完成' : '等待对方选择'}</div>
      </div>`;
    } else if (m.pat) {
      return `<div class="pat-msg">${esc(m.text)}</div>`;
    } else if (m.call) {
      return `<div class="call-msg">${esc(m.text)}</div>`;
    } else if (m.emoji) {
      content = `<img src="${m.emoji}" style="max-width:160px;border-radius:16px;display:block">`;
    } else {
      content = `<div class="bubble">${m.text||''}</div>`;
    }
    return `
      <div class="row ${m.from}" data-idx="${idx}" ontouchstart="startMsgHold(${idx},event)" ontouchend="clearMsgHold()" ontouchmove="clearMsgHold()" oncontextmenu="showMsgMenu(${idx},event);return false;">
        <div class="ava"${m.from === 'peer' ? ' onclick="onPeerAvaTap(event)"' : ''}></div>
        <div class="bwrap">
          ${qBlock}
          ${content}
          <div class="stamp">${m.time}</div>
        </div>
      </div>`;
  }).join('');
  box.scrollTop = box.scrollHeight;
}

let msgHoldTimer = null;
let selectedMsgIdx = null;

window.startMsgHold = (idx, e) => {
  msgHoldTimer = setTimeout(() => showMsgMenu(idx, e), 500);
};
window.clearMsgHold = () => { if (msgHoldTimer) { clearTimeout(msgHoldTimer); msgHoldTimer = null; } };

window.showMsgMenu = (idx, e) => {
  selectedMsgIdx = idx;
  const menu = $('msgMenu');
  menu.classList.add('show');
  const x = Math.min(e.touches ? e.touches[0].clientX : e.clientX, window.innerWidth - 130);
  const y = Math.min(e.touches ? e.touches[0].clientY : e.clientY, window.innerHeight - 100);
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
};

document.addEventListener('click', e => {
  if (!$('msgMenu').contains(e.target)) $('msgMenu').classList.remove('show');
});

$('msgMenuQuote').addEventListener('click', () => {
  if (selectedMsgIdx === null) return;
  quoteMsg = msgList[selectedMsgIdx];
  const bar = $('quoteBar');
  bar.style.display = 'flex';
  $('quotePreview').textContent = quoteMsg.emoji ? '📷 图片' : (quoteMsg.text || '转账');
  $('msgMenu').classList.remove('show');
  $('msgInput').focus();
});

$('msgMenuDel').addEventListener('click', () => {
  if (selectedMsgIdx === null) return;
  if (!confirm('删除这条消息？')) return;
  msgList.splice(selectedMsgIdx, 1);
  saveMsgs(); renderMsgs();
  $('msgMenu').classList.remove('show');
});

$('quoteCancelBtn').addEventListener('click', () => {
  quoteMsg = null;
  $('quoteBar').style.display = 'none';
});

$('sendBtn').addEventListener('click', sendMsg);
$('msgInput').addEventListener('keydown', e => { if (e.key==='Enter') sendMsg(); });

function sendMsg() {
  const v = $('msgInput').value.trim();
  if (!v) return;
  $('msgInput').value = '';
  addMsg('me', v, null, quoteMsg);
  quoteMsg = null;
  $('quoteBar').style.display = 'none';
  peerReply();
}

$('moreBtn').addEventListener('click', e => { e.stopPropagation(); $('chatMenu').classList.toggle('show'); });
document.addEventListener('click', () => $('chatMenu').classList.remove('show'));

$('changePeerAva').addEventListener('click', () => { currentImgTarget='peer'; $('filePicker').click(); $('chatMenu').classList.remove('show'); });
$('changePeerName').addEventListener('click', () => {
  const n = prompt('输入对方名称', $('peerName').textContent);
  if (n&&n.trim()) { $('peerName').textContent=n.trim(); ls.set(KEY.peerName,n.trim()); }
  $('chatMenu').classList.remove('show');
});
const PAT_MY_KEY = 'home_patMyText';
const PAT_PEER_KEY = 'home_patPeerText';

function getMyPatText() { return ls.get(PAT_MY_KEY) || '拍了拍对方的头'; }
function getPeerPatText() { return ls.get(PAT_PEER_KEY) || '拍了拍你'; }

$('editMyPat').addEventListener('click', () => {
  $('chatMenu').classList.remove('show');
  const val = prompt('修改你的拍一拍内容', getMyPatText());
  if (val === null) return;
  const txt = val.trim();
  if (!txt) return showToast('内容不能为空');
  ls.set(PAT_MY_KEY, txt);
  showToast('已修改拍一拍');
});

$('editPeerPat').addEventListener('click', () => {
  $('chatMenu').classList.remove('show');
  const val = prompt('修改对方的拍一拍内容', getPeerPatText());
  if (val === null) return;
  const txt = val.trim();
  if (!txt) return showToast('内容不能为空');
  ls.set(PAT_PEER_KEY, txt);
  showToast('已修改对方拍一拍');
});

let lastPeerAvaTap = 0;
let lastPatRunAt = 0;
window.onPeerAvaTap = e => {
  if (e && e.stopPropagation) e.stopPropagation();
  const now = Date.now();
  if (now - lastPatRunAt < 250) return;
  if (now - lastPeerAvaTap < 500) {
    lastPeerAvaTap = 0;
    lastPatRunAt = now;
    patPeerNow();
  } else {
    lastPeerAvaTap = now;
  }
};

function patPeerNow() {
  addPatMsg('me', `你${getMyPatText()}`);
  if (Math.random() * 100 < cfg.patProb) {
    setTimeout(() => {
      addPatMsg('peer', `${getPeerName()}${getPeerPatText()}`);
    }, rand(800, 2200));
  }
}

if ($('peerAva')) {
  $('peerAva').addEventListener('click', window.onPeerAvaTap);
  $('peerAva').addEventListener('dblclick', e => {
    if (e && e.stopPropagation) e.stopPropagation();
    const now = Date.now();
    if (now - lastPatRunAt < 250) return;
    lastPatRunAt = now;
    lastPeerAvaTap = 0;
    patPeerNow();
  });
}

$('clearChat').addEventListener('click', () => {
  $('chatMenu').classList.remove('show');
  if (!confirm('确定清空聊天记录？')) return;
  msgList=[]; saveMsgs(); renderMsgs(); showToast('已清空');
});

if (ls.get(KEY.peerName)) $('peerName').textContent = ls.get(KEY.peerName);

function setTyping(on) {
  const s = $('peerState');
  s.textContent = on ? '对方正在输入中...' : 'ONLINE';
  s.classList.toggle('typing', on);
}

function pickOne() {
  if (Math.random()*100 < cfg.peerTfProb) {
    const amts = String(cfg.peerTfAmts||'').split(/[,，\s]+/).map(Number).filter(n => n > 0);
    return { transfer: amts.length ? amts[Math.floor(Math.random()*amts.length)] : 10 };
  }
  const texts = getGroupItems(replyGroup).filter(c=>c.enabled).map(c=>c.text);
  const hasT = texts.length>0, hasE = emojis.length>0;
  if (!hasT && !hasE) return null;
  if (!hasT) return {emoji: emojis[Math.floor(Math.random()*emojis.length)]};
  if (!hasE) return {text: texts[Math.floor(Math.random()*texts.length)]};
  return Math.random()*100 < cfg.prob
    ? {emoji: emojis[Math.floor(Math.random()*emojis.length)]}
    : {text: texts[Math.floor(Math.random()*texts.length)]};
}

function peerReply() {
  if (isTyping) return;
  const hasT = getGroupItems(replyGroup).filter(c=>c.enabled).length > 0;
  const hasE = emojis.length > 0;
  if (!hasT && !hasE && cfg.peerTfProb <= 0) return;
  isTyping = true;
  const count = Math.floor(rand(cfg.cMin, cfg.cMax+1));
  const myLastMsg = [...msgList].reverse().find(m => m.from==='me');
  let i = 0;
  function next() {
    if (i>=count) {
      isTyping=false; setTyping(false);
      triggerCall();
      return;
    }
    const wait = i===0 ? rand(cfg.wMin,cfg.wMax)*1000 : 400;
    setTimeout(() => {
      setTyping(true);
      setTimeout(() => {
        const p = pickOne();
        if (!p) { isTyping=false; setTyping(false); return; }
        if (p.transfer) {
          addTransfer('peer', p.transfer, 'pending');
        } else {
          const useQuote = i===0 && myLastMsg && Math.random()*100 < cfg.quoteProb;
          addMsg('peer', p.text||'', p.emoji||null, useQuote ? myLastMsg : null);
        }
        i++; setTyping(false); next();
      }, rand(800,1800));
    }, wait);
  }
  next();
}

let tfOpenIdx = null;

function setTransferStatus(uid, status) {
  const m = msgList.find(x => x.uid === uid);
  if (m) { m.status = status; saveMsgs(); renderMsgs(); }
}

window.openTransfer = idx => {
  const m = msgList[idx];
  if (!m || m.type !== 'transfer' || m.status !== 'pending') return;
  if (m.from === 'me') return;
  tfOpenIdx = idx;
  $('tfPopAmt').textContent = '¥' + Number(m.amount).toFixed(2);
  $('tfPop').classList.add('show');
};

$('tfAccept').addEventListener('click', () => {
  if (tfOpenIdx === null) return;
  const m = msgList[tfOpenIdx];
  m.status = 'received';
  msgList.push({ from:'me', type:'transfer', amount:m.amount, status:'received', time:nowHM(), uid:'echo-'+Date.now() });
  saveMsgs(); renderMsgs();
  $('tfPop').classList.remove('show');
  tfOpenIdx = null;
  showToast('已收款');
});

$('tfRefund').addEventListener('click', () => {
  if (tfOpenIdx === null) return;
  const m = msgList[tfOpenIdx];
  m.status = 'refunded';
  msgList.push({ from:'me', type:'transfer', amount:m.amount, status:'refunded', time:nowHM(), uid:'echo-'+Date.now() });
  saveMsgs(); renderMsgs();
  $('tfPop').classList.remove('show');
  tfOpenIdx = null;
  showToast('已退还');
});

$('tfPop').addEventListener('click', e => { if (e.target === $('tfPop')) $('tfPop').classList.remove('show'); });
$('tfCancel').addEventListener('click', () => $('tfSheet').classList.remove('show'));
$('tfSheet').addEventListener('click', e => { if (e.target === $('tfSheet')) $('tfSheet').classList.remove('show'); });

$('tfConfirm').addEventListener('click', () => {
  const v = parseFloat($('tfAmount').value);
  if (!v || v <= 0) return showToast('请输入正确金额');
  $('tfSheet').classList.remove('show');
  const uid = addTransfer('me', v, 'pending');
  setTimeout(() => {
    const ok = Math.random() < 0.5;
    setTransferStatus(uid, ok ? 'received' : 'refunded');
    msgList.push({ from:'peer', type:'transfer', amount:v, status: ok?'received':'refunded', time:nowHM(), uid:'echo-'+Date.now() });
    saveMsgs(); renderMsgs();
  }, rand(cfg.wMin, cfg.wMax) * 1000);
});

$('chCancel').addEventListener('click', () => $('chSheet').classList.remove('show'));
$('chSheet').addEventListener('click', e => { if (e.target === $('chSheet')) $('chSheet').classList.remove('show'); });

$('chConfirm').addEventListener('click', () => {
  const q = $('chTitle').value.trim();
  const opts = $('chOpts').value.split('\n').map(s => s.trim()).filter(s => s);
  if (!q) return showToast('请输入标题');
  if (opts.length < 2) return showToast('至少要两个选项');
  $('chSheet').classList.remove('show');
  msgList.push({ from:'me', type:'choice', question:q, options: opts.slice(0,6), picked:null, time: nowHM(), uid:'ch-'+Date.now() });
  saveMsgs(); renderMsgs();
  const idx = msgList.length - 1;
  isTyping = true;
  setTimeout(() => {
    setTyping(true);
    setTimeout(() => {
      const m = msgList[idx];
      if (m && m.type === 'choice' && m.picked === null) {
        m.picked = Math.floor(Math.random() * m.options.length);
        saveMsgs(); renderMsgs();
      }
      isTyping = false; setTyping(false);
    }, rand(800, 1800));
  }, rand(cfg.wMin, cfg.wMax) * 1000);
});

window.pickChoice = (idx, i) => {
  const m = msgList[idx];
  if (!m || m.type !== 'choice' || m.picked !== null) return;
  if (m.from === 'me') return;
  m.picked = i;
  saveMsgs(); renderMsgs();
};

let patList = JSON.parse(ls.get('home_patList') || '["拍了拍对方的头","戳了戳对方的脸颊","拥住了对方","给对方比了个心","牵起了对方的手"]');

function savePatList() { ls.set('home_patList', JSON.stringify(patList)); }

function renderPatList() {
  const list = $('patList');
  if (!patList.length) {
    list.innerHTML = '<div style="text-align:center;color:#bbb;padding:30px 0;font-size:13px">没有拍一拍动作，请先添加</div>';
    return;
  }
  list.innerHTML = patList.map((p,i) =>
    `<div class="pat-item" onclick="doPat(${i})">
      <div class="pat-item-text">${esc(p)}</div>
      <button class="pat-item-del" onclick="event.stopPropagation();delPatAction(${i})">×</button>
    </div>`
  ).join('');
}

window.delPatAction = i => { patList.splice(i,1); savePatList(); renderPatList(); };

window.doPat = i => {
  if (!patList[i]) return;
  if (isTyping) return;
  const action = patList[i];
  $('patSheet').classList.remove('show');
  addPatMsg('me', action);
  peerReply();
};

$('patAddBtn').addEventListener('click', () => {
  const text = $('patInput').value.trim();
  if (!text) return showToast('请输入内容');
  if (patList.includes(text)) return showToast('已存在');
  patList.push(text);
  savePatList(); renderPatList();
  $('patInput').value = '';
  showToast('已添加');
});

function peerSay() {
  if (isTyping) return;
  const texts = getGroupItems(replyGroup).filter(c => c.enabled).map(c => c.text);
  const pool = [...texts.map(t => ({text:t})), ...emojis.map(e => ({emoji:e}))];
  if (!pool.length) return showToast('字卡库和表情包都是空的');
  isTyping = true;
  setTimeout(() => {
    setTyping(true);
    setTimeout(() => {
      const p = pool[Math.floor(Math.random() * pool.length)];
      if (p.emoji) addMsg('peer', '', p.emoji, null);
      else addMsg('peer', p.text, null, null);
      isTyping = false; setTyping(false);
    }, rand(800, 1800));
  }, rand(cfg.wMin, cfg.wMax) * 1000);
}

let emojis = JSON.parse(ls.get(EMOJI_KEY) || '[]');
function saveEmojis() { ls.set(EMOJI_KEY, JSON.stringify(emojis)); }

function renderEmojiList() {
  const list = $('emojiList');
  if (!emojis.length) {
    list.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:#bbb;padding:30px 0;font-size:14px">还没有表情包</div>';
    return;
  }
  list.innerHTML = emojis.map((e,i) =>
    `<div class="emoji-item"><img src="${e}" onclick="sendEmoji(${i})"><button onclick="event.stopPropagation();delEmoji(${i})">×</button></div>`
  ).join('');
}

$('openEmojiBtn').addEventListener('click', () => { $('plusPanel').classList.toggle('show'); });

document.querySelectorAll('.pp-item').forEach(el => {
  el.addEventListener('click', () => {
    const act = el.dataset.act;
    $('plusPanel').classList.remove('show');
    if (act === 'emoji') {
      renderEmojiList();
      $('emojiBg').classList.add('show');
    } else if (act === 'transfer') {
      $('tfAmount').value = '';
      $('tfSheet').classList.add('show');
      setTimeout(() => $('tfAmount').focus(), 200);
    } else if (act === 'choice') {
      $('chTitle').value = '';
      $('chOpts').value = '';
      $('chSheet').classList.add('show');
    } else if (act === 'pat') {
      renderPatList();
      $('patSheet').classList.add('show');
    } else if (act === 'talk') {
      peerSay();
    } else if (act === 'call') {
      startDialOut();
    } else {
      showToast('这个功能还没做');
    }
  });
});

$('emojiClose').addEventListener('click', () => $('emojiBg').classList.remove('show'));
$('emojiBg').addEventListener('click', e => { if (e.target===$('emojiBg')) $('emojiBg').classList.remove('show'); });

$('addEmojiBtn').addEventListener('click', () => {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/*';
  inp.multiple = true;
  inp.onchange = e => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    let done = 0;
    files.forEach(file => {
      compressImage(file, 400, data => {
        emojis.push(data);
        done++;
        if (done === files.length) {
          saveEmojis();
          renderEmojiList();
          showToast(`已添加 ${done} 个`);
        }
      });
    });
  };
  inp.click();
});

window.delEmoji = i => { emojis.splice(i,1); saveEmojis(); renderEmojiList(); };
window.sendEmoji = i => {
  addMsg('me', '', emojis[i], quoteMsg);
  quoteMsg=null; $('quoteBar').style.display='none';
  $('emojiBg').classList.remove('show');
  peerReply();
};

function applyChatBg() {
  const bg = ls.get(BG_KEY);
  $('msgs').style.backgroundImage = bg ? `url("${bg}")` : '';
}
applyChatBg();

$('changeChatBg').addEventListener('click', () => { $('chatMenu').classList.remove('show'); $('bgPicker').click(); });
$('bgPicker').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  compressImage(file, 1280, data => {
    try { ls.set(BG_KEY,data); applyChatBg(); showToast('背景已更换'); }
    catch { showToast('图片太大，保存失败'); }
  });
  e.target.value='';
});

let inactiveTime = 0;
setInterval(() => {
  inactiveTime++;
  if (inactiveTime > 1800) { document.title = document.title; inactiveTime = 0; }
}, 1000);
['click', 'scroll', 'keydown', 'touchstart'].forEach(ev => {
  document.addEventListener(ev, () => { inactiveTime = 0; }, true);
});

let callTimer = null;
let callSeconds = 0;
let callActive = false;
let callFloatMini = false;

function getPeerName() { return $('peerName') ? $('peerName').textContent : 'Mr.Left'; }
function getPeerAva()  { return imgMap.peer ? `url("${imgMap.peer}")` : 'var(--peer)'; }

function ensureCallFloatOnBody() {
  const f = $('callFloat');
  const b = $('callBanner');
  const d = $('dialBanner');
  if (f && f.parentElement !== document.body) document.body.appendChild(f);
  if (b && b.parentElement !== document.body) document.body.appendChild(b);
  if (d && d.parentElement !== document.body) document.body.appendChild(d);
}
ensureCallFloatOnBody();

function addCallMsg(from, text) {
  msgList.push({ from, call:'ended', text, time: nowHM() });
  saveMsgs();
  if ($('chatPage').classList.contains('open')) renderMsgs();
}

function triggerCall() {
  if (callActive) return;
  if (Math.random() * 100 >= cfg.callProb) return;
  callActive = true;
  ensureCallFloatOnBody();
  $('callAva').style.backgroundImage = getPeerAva();
  $('callName').textContent = getPeerName();
  $('callBanner').classList.add('show');
  const autoReject = setTimeout(() => {
    if ($('callBanner').classList.contains('show')) {
      rejectCall(true);
    }
  }, 10000);
  $('callBanner').dataset.timer = autoReject;
}

function rejectCall(auto) {
  clearTimeout(Number($('callBanner').dataset.timer));
  $('callBanner').classList.remove('show');
  callActive = false;
  const text = auto
    ? '10秒内未接听，已自动挂断'
    : '已拒绝通话';
  addCallMsg('me', text);
}

function acceptCall() {
  clearTimeout(Number($('callBanner').dataset.timer));
  $('callBanner').classList.remove('show');
  callSeconds = 0; callFloatMini = false;
  ensureCallFloatOnBody();
  $('callFloatAva').style.backgroundImage = getPeerAva();
  $('callFloatName').textContent = getPeerName();
  $('callTimer').textContent = '00:00';
  const f = $('callFloat');
  f.classList.remove('mini');
  f.style.left = '50%';
  f.style.right = 'auto';
  f.style.top = '16px';
  f.style.transform = 'translateX(-50%)';
  f.classList.add('show');
  callTimer = setInterval(() => {
    callSeconds++;
    const m = String(Math.floor(callSeconds/60)).padStart(2,'0');
    const s = String(callSeconds%60).padStart(2,'0');
    $('callTimer').textContent = `${m}:${s}`;
  }, 1000);
  makeDraggableMini($('callFloat'));
}

function endCall() {
  clearInterval(callTimer);
  $('callFloat').classList.remove('show');
  $('callFloat').classList.remove('mini');
  callActive = false; callFloatMini = false;
  const m = String(Math.floor(callSeconds/60)).padStart(2,'0');
  const s = String(callSeconds%60).padStart(2,'0');
  addCallMsg('me', `通话已结束 ${m}:${s}`);
}

$('callReject').addEventListener('click', () => rejectCall(false));
$('callAccept').addEventListener('click', acceptCall);
$('callEnd').addEventListener('click', endCall);

document.addEventListener('click', e => {
  if (callActive && $('callFloat').classList.contains('show')) {
    if (e.target.id === 'callFloatAva' || (e.target.closest && e.target.closest('#callFloatAva'))) {
      const f = $('callFloat');
      callFloatMini = !callFloatMini;
      if (callFloatMini) {
        f.classList.add('mini');
        f.style.left = 'auto';
        f.style.right = '16px';
        f.style.top = '16px';
        f.style.transform = 'none';
      } else {
        f.classList.remove('mini');
        f.style.left = '50%';
        f.style.right = 'auto';
        f.style.top = '16px';
        f.style.transform = 'translateX(-50%)';
      }
    }
  }
}, true);

function startDialOut() {
  if (callActive) return showToast('通话中');
  callActive = true;
  ensureCallFloatOnBody();
  $('dialAva').style.backgroundImage = getPeerAva();
  $('dialName').textContent = getPeerName();
  $('dialBanner').classList.add('show');

  const wait = rand(2000, 6000);
  const dialTimerHandle = setTimeout(() => {
    $('dialBanner').classList.remove('show');
    if (Math.random() * 100 < cfg.callAnswerProb) {
      callSeconds = 0; callFloatMini = false;
      $('callFloatAva').style.backgroundImage = getPeerAva();
      $('callFloatName').textContent = getPeerName();
      $('callTimer').textContent = '00:00';
      const f = $('callFloat');
      f.classList.remove('mini');
      f.style.left = '50%';
      f.style.right = 'auto';
      f.style.top = '16px';
      f.style.transform = 'translateX(-50%)';
      f.classList.add('show');
      callTimer = setInterval(() => {
        callSeconds++;
        const m2 = String(Math.floor(callSeconds/60)).padStart(2,'0');
        const s2 = String(callSeconds%60).padStart(2,'0');
        $('callTimer').textContent = `${m2}:${s2}`;
      }, 1000);
      makeDraggableMini(f);
    } else {
      callActive = false;
      addCallMsg('peer', getPeerName() + ' 拒绝了通话');
    }
  }, wait);

  $('dialBanner').dataset.timer = dialTimerHandle;
}

$('dialCancel').addEventListener('click', () => {
  clearTimeout(Number($('dialBanner').dataset.timer));
  $('dialBanner').classList.remove('show');
  callActive = false;
  addCallMsg('me', '已取消通话');
});

function makeDraggableMini(el) {
  let startX, startY, ox, oy, dragging = false;
  function onStart(e) {
    if (!el.classList.contains('mini')) return;
    dragging = true;
    const t = e.touches ? e.touches[0] : e;
    startX = t.clientX; startY = t.clientY;
    const r = el.getBoundingClientRect();
    ox = r.left; oy = r.top;
    document.addEventListener('mousemove', onMove);
    document.addEventListener('touchmove', onMove, {passive:false});
    document.addEventListener('mouseup', onEnd);
    document.addEventListener('touchend', onEnd);
  }
  function onMove(e) {
    if (!dragging) return;
    e.preventDefault();
    const t = e.touches ? e.touches[0] : e;
    const dx = t.clientX - startX, dy = t.clientY - startY;
    let nx = ox + dx;
    let ny = oy + dy;
    nx = Math.max(0, Math.min(nx, window.innerWidth - el.offsetWidth));
    ny = Math.max(0, Math.min(ny, window.innerHeight - el.offsetHeight));
    el.style.left = nx + 'px';
    el.style.right = 'auto';
    el.style.top = ny + 'px';
    el.style.transform = 'none';
  }
  function onEnd() {
    dragging = false;
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('touchmove', onMove);
    document.removeEventListener('mouseup', onEnd);
    document.removeEventListener('touchend', onEnd);
  }
  el.removeEventListener('mousedown', el._dragStart);
  el.removeEventListener('touchstart', el._dragStartT);
  el._dragStart = onStart;
  el._dragStartT = onStart;
  el.addEventListener('mousedown', onStart);
  el.addEventListener('touchstart', onStart, {passive:true});
}

let nbTimer = null;
let nbStartY = 0;

function showNotificationBanner(name, msg, avaUrl, isTest) {
  const banner = $('nbBanner');
  $('nbName').textContent = name;
  $('nbMsg').textContent = isTest ? '❍⩊❍ 这是一条测试消息' : msg;
  $('nbAva').style.backgroundImage = avaUrl ? `url("${avaUrl}")` : '';
  if (nbTimer) clearTimeout(nbTimer);
  banner.classList.add('show');
  nbTimer = setTimeout(() => banner.classList.remove('show'), 5000);
}

$('nbBanner').addEventListener('touchstart', e => {
  nbStartY = e.touches[0].clientY;
}, {passive: true});

$('nbBanner').addEventListener('touchmove', e => {
  const dy = e.touches[0].clientY - nbStartY;
  if (dy < -30) {
    $('nbBanner').classList.remove('show');
    if (nbTimer) clearTimeout(nbTimer);
  }
}, {passive: true});

$('testBannerBtn').addEventListener('click', () => {
  showNotificationBanner(getPeerName(), '这是一条测试消息内容', imgMap.peer || '', true);
});

// 横幅点击进入聊天或朋友圈
$('nbBanner').addEventListener('click', () => {
  const msg = $('nbMsg').textContent || '';
  $('nbBanner').classList.remove('show');
  if (msg === '发布了新动态' || msg === '赞了你的朋友圈' || msg === '评论了你的朋友圈' || msg === '回复了你的评论') {
    closePage('chatPage');
    closePage('musicPage');
    closePage('cardsPage');
    closePage('setPage');
    openPage('momentsPage');
    syncDockHidden();
    try { renderMoments(); } catch(e) { console.error(e); }
  } else {
    closePage('momentsPage');
    closePage('musicPage');
    closePage('cardsPage');
    closePage('setPage');
    renderMsgs();
    openPage('chatPage');
    syncDockHidden();
  }
});
// ===== 气泡文字自定义 =====
function applyBubTexts() {
  const bubs = document.querySelectorAll('.talk-bub');
  const tL = ls.get('home_bubL');
  const tR = ls.get('home_bubR');
  if (bubs[0]) {
    bubs[0].textContent = tL || '';
  }
  if (bubs[1]) {
    bubs[1].textContent = tR || '';
  }
}
applyBubTexts();

document.querySelectorAll('.talk-bub').forEach((bub, i) => {
  let holdTimer = null;
  bub.addEventListener('touchstart', () => {
    holdTimer = setTimeout(() => {
      const key = i === 0 ? 'home_bubL' : 'home_bubR';
      const cur = ls.get(key) || '';
      const val = prompt(i === 0 ? '编辑左侧气泡文字' : '编辑右侧气泡文字', cur);
      if (val !== null) { ls.set(key, val.trim()); applyBubTexts(); }
    }, 600);
  }, {passive:true});
  bub.addEventListener('touchend', () => clearTimeout(holdTimer));
  bub.addEventListener('touchmove', () => clearTimeout(holdTimer));
  // 桌面端点击编辑
  bub.addEventListener('click', () => {
    const key = i === 0 ? 'home_bubL' : 'home_bubR';
    const cur = ls.get(key) || '';
    const val = prompt(i === 0 ? '编辑左侧气泡文字' : '编辑右侧气泡文字', cur);
    if (val !== null) { ls.set(key, val.trim()); applyBubTexts(); }
  });
});

// ===== 聊天记录搜索 =====
$('searchChatBtn').addEventListener('click', () => {
  $('searchModal').classList.add('show');
  $('searchResultList').innerHTML = '<div class="search-empty">输入关键词搜索聊天记录</div>';
  $('searchChatInput').value = '';
  setTimeout(() => $('searchChatInput').focus(), 300);
});

$('searchBackBtn').addEventListener('click', () => {
  $('searchModal').classList.remove('show');
});

$('searchCloseBtn').addEventListener('click', () => {
  $('searchChatInput').value = '';
  $('searchResultList').innerHTML = '<div class="search-empty">输入关键词搜索聊天记录</div>';
});

$('searchChatInput').addEventListener('input', e => {
  const kw = e.target.value.trim();
  if (!kw) {
    $('searchResultList').innerHTML = '<div class="search-empty">输入关键词搜索聊天记录</div>';
    return;
  }
  const hits = msgList.map((m, idx) => ({...m, idx})).filter(m => m.text && m.text.includes(kw));
  if (!hits.length) {
    $('searchResultList').innerHTML = '<div class="search-empty">没有找到「' + esc(kw) + '」相关记录</div>';
    return;
  }
  $('searchResultList').innerHTML = hits.map(m => `
    <div class="search-item" onclick="jumpToMsg(${m.idx}, '${esc(kw)}')">
      <div class="search-item-who">${m.from === 'me' ? '你' : getPeerName()}</div>
      <div class="search-item-text">${m.text.replace(new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'), `<span class="hl">${esc(kw)}</span>`)}</div>
      <div class="search-item-time">${m.time}</div>
    </div>
  `).join('');
});

window.jumpToMsg = (idx, kw) => {
  $('searchModal').classList.remove('show');
  renderMsgs();
  setTimeout(() => {
    const rows = $('msgs').querySelectorAll('.row');
    let rowIdx = 0;
    msgList.forEach((m, i) => {
      if (!m.pat && !m.call) {
        if (i === idx) {
          const el = rows[rowIdx];
          if (el) {
            el.scrollIntoView({behavior:'smooth', block:'center'});
            el.classList.add('located');
            setTimeout(() => el.classList.remove('located'), 2000);
          }
        }
        rowIdx++;
      }
    });
  }, 100);
};
/* ===== 朋友圈 ===== */
const MO_KEY = 'home_moments';

let moData = JSON.parse(ls.get(MO_KEY) || 'null') || { posts:[], interact:[], lastPeerPost:0 };
if (!Array.isArray(moData.posts))    moData.posts = [];
if (!Array.isArray(moData.interact)) moData.interact = [];
if (!moData.lastPeerPost) moData.lastPeerPost = 0;

function saveMo() { ls.set(MO_KEY, JSON.stringify(moData)); }

function moSelfName() {
  const s = (ls.get(KEY.name) || ($('nameEl') ? $('nameEl').textContent : '') || '喻').trim();
  return s || '喻';
}
function moSelfHandle() {
  const b = (ls.get(KEY.bio) || ($('bioEl') ? $('bioEl').textContent : '') || '').trim();
  return b ? b : '@' + moSelfName();
}
function moSelfAva() { return imgMap.avatar || ''; }
function moPeerAva() {
  if (imgMap.peer) return imgMap.peer;
  const v = getComputedStyle(document.documentElement).getPropertyValue('--peer').trim();
  const m = v.match(/url\(['"]?(.*?)['"]?\)/);
  return m ? m[1] : '';
}
function moPeerName() { return getPeerName(); }
function moNowTime() {
  const d = new Date();
  return `${d.getMonth()+1}月${d.getDate()}日 ${nowHM()}`;
}

function renderMoments() {
  const name = moSelfName(), handle = moSelfHandle(), ava = moSelfAva();

  const nEl = $('mmName'); if (nEl) nEl.textContent = name;
  const hEl = $('mmHandle');
  if (hEl) {
    hEl.textContent = (ls.get('home_moments_handle') || handle);
    hEl.style.cursor = 'text';
    hEl.onclick = () => {
      const v = prompt('修改朋友圈签名', hEl.textContent);
      if (v !== null) { ls.set('home_moments_handle', v.trim()); hEl.textContent = v.trim(); }
    };
  }
  const avaEl = document.querySelector('#momentsPage .mm-ava');
  if (avaEl) avaEl.style.backgroundImage = ava ? `url("${ava}")` : '';
  const bannerEl = document.querySelector('#momentsPage .mm-banner');
  if (bannerEl) bannerEl.style.backgroundImage = imgMap.momentsBanner ? `url("${imgMap.momentsBanner}")` : '';

  const pAva = $('mmPubAva'); if (pAva) pAva.style.backgroundImage = ava ? `url("${ava}")` : '';
  const pName = $('mmPubName'); if (pName) pName.textContent = name;
  const pHandle = $('mmPubHandle'); if (pHandle) pHandle.textContent = handle;

  renderInteract();
  renderMoList();
}

let mmCapsX = 0, mmCapsMoved = false;
window.mmCapsStart = (e, el) => {
  mmCapsMoved = false;
  mmCapsX = (e.touches ? e.touches[0].clientX : e.clientX);
  el.style.transition = 'none';
};
window.mmCapsMove = (e, el, id) => {
  const x = (e.touches ? e.touches[0].clientX : e.clientX);
  const dx = x - mmCapsX;
  if (Math.abs(dx) > 4) mmCapsMoved = true;
  if (dx < 0) el.style.transform = `translateX(${Math.max(dx, -el.offsetWidth)}px)`;
  else el.style.transform = `translateX(${Math.min(dx, 0)}px)`;
};
window.mmCapsEnd = (e, el, id) => {
  el.style.transition = 'transform .22s ease, opacity .22s ease';
  const x = (e.changedTouches ? e.changedTouches[0].clientX : e.clientX);
  const dx = x - mmCapsX;
  if (Math.abs(dx) > 60) {
    el.style.transform = 'translateX(-110%)';
    el.style.opacity = '0';
    setTimeout(() => {
      moData.interact = moData.interact.filter(it => it.uid !== id);
      saveMo(); renderInteract();
    }, 200);
  } else {
    el.style.transform = 'translateX(0)';
  }
};
window.mmCapsTap = (id) => {
  if (mmCapsMoved) { mmCapsMoved = false; return; }
  moJump(id);
};

function renderInteract() {
  const box = $('mmInteract');
  if (!box) return;
  moData.interact.forEach((it, i) => { if (!it.uid) it.uid = 'old' + i + '_' + (it.postId||'') + '_' + Date.now(); });
  saveMo();
  const list = moData.interact.slice(-4).reverse();
  box.innerHTML = list.map((it) => `
    <div class="mm-caps" data-uid="${it.uid}"
      ontouchstart="mmCapsStart(event,this)"
      ontouchmove="mmCapsMove(event,this,'${it.uid}')"
      ontouchend="mmCapsEnd(event,this,'${it.uid}')"
      onclick="mmCapsTap('${it.postId}')">
      <div class="cap-ava" style="${moPeerAva()?`background-image:url('${moPeerAva()}')`:''}"></div>
      <div class="mm-caps-text"><b>${esc(it.name)}</b> ${esc(it.text)}</div>
    </div>`).join('');
}

function renderMoList() {
  const list = $('mmList');
  if (!list) return;
  const name = moSelfName(), ava = moSelfAva();
  if (!moData.posts.length) {
    list.innerHTML = `<div class="mm-empty">还没有动态<br><span>点右上角 + 发布第一条</span></div>`;
    return;
  }
  list.innerHTML = moData.posts.slice().reverse().map(p => {
    const imgs = p.imgs || [];
    const imgHtml = imgs.length
      ? `<div class="mm-post-imgs${imgs.length===1?' one':''}">${imgs.map(s=>`<img src="${s}">`).join('')}</div>`
      : '';
    const likes = p.likes || [];
    const cms = p.comments || [];
    const cmHtml = cms.length
      ? `<div class="mm-post-cms">${cms.map(c=>`<div class="mm-post-cm"><b>${esc(c.name)}</b>${c.reply ? '<span class="mm-cm-r"> 回复 </span><b>'+esc(c.reply)+'</b>' : ''}：${esc(c.text)}</div>`).join('')}</div>`
      : '';
    const isMine = p.owner !== 'peer';
          const ppAva = isMine ? ava : moPeerAva();
      const ppAvaStyle = ppAva
        ? `background-image:url('${ppAva}')`
        : (isMine ? 'background:#e5e5e5' : 'background:#d6d6d6');
    const ppName = isMine ? name : moPeerName();
    return `
      <div class="mm-post" data-pid="${p.id}">
        <div class="mm-post-head">
          <div class="mm-post-ava" style="${ppAvaStyle}"></div>
          <div class="mm-post-id">
            <div class="mm-post-name">${esc(ppName)}</div>
            <div class="mm-post-handle">${esc(p.time)}</div>
          </div>
          <button class="mm-post-x" onclick="moDel('${p.id}')"><svg viewBox="0 0 24 24"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/></svg></button>
        </div>
        ${p.text ? `<div class="mm-post-text">${esc(p.text)}</div>` : ''}
        ${imgHtml}
        <div class="mm-post-acts">
          <button class="mm-act${p.liked?' on':''}" onclick="moLike('${p.id}')">
            <svg viewBox="0 0 24 24"><path d="M12 20.2S3.6 15 3.6 9.5A4.9 4.9 0 0112 5.7a4.9 4.9 0 018.4 3.8c0 5.5-8.4 10.7-8.4 10.7z"/></svg>
            ${likes.length || '赞'}
          </button>
          <button class="mm-act" onclick="moCmt('${p.id}')">
            <svg viewBox="0 0 24 24"><path d="M12 3.5c-5.3 0-9.5 3.5-9.5 7.8 0 2.4 1.4 4.6 3.6 6.1l-.8 3.5 4-2.1c.9.2 1.8.3 2.7.3 5.3 0 9.5-3.5 9.5-7.8S17.3 3.5 12 3.5z"/></svg>
            评论
          </button>
        </div>
        ${likes.length ? `<div class="mm-post-likes">♥ ${likes.map(n=>esc(n)).join('、')}</div>` : ''}
        ${cmHtml}
      </div>`;
  }).join('');
}

window.moLike = id => {
  const p = moData.posts.find(x => String(x.id) === String(id));
  if (!p) return;
  p.liked = !p.liked;
  p.likes = p.likes || [];
  const n = moSelfName();
  if (p.liked) { if (!p.likes.includes(n)) p.likes.push(n); }
  else p.likes = p.likes.filter(x => x !== n);
  saveMo(); renderMoments();
};

window.moDel = id => {
  if (!confirm('删除这条动态？')) return;
  moData.posts = moData.posts.filter(x => String(x.id) !== String(id));
  moData.interact = moData.interact.filter(x => String(x.postId) !== String(id));
  saveMo(); renderMoments();
};

window.moCmt = id => {
  const p = moData.posts.find(x => String(x.id) === String(id));
  if (!p) return;
  const t = prompt('说点什么：');
  if (!t || !t.trim()) return;
  p.comments = p.comments || [];
  p.comments.push({ name: moSelfName(), text: t.trim() });
  saveMo(); renderMoments();

  if (Math.random() * 100 < cfg.momReplyProb) {
    setTimeout(() => {
      const pp = moData.posts.find(x => String(x.id) === String(id));
      if (!pp) return;
      const r = moPeerComment();
      pp.comments.push({ name: moPeerName(), reply: moSelfName(), text: r });
      moData.interact.push({ uid: 'i'+Date.now(), type:'comment', name: moPeerName(), text:`回复了你：${r}`, postId: id });
      moData.interact = moData.interact.slice(-20);
      saveMo(); renderMoments();
      if (!$('momentsPage').classList.contains('open')) {
        showNotificationBanner(moPeerName(), '回复了你的评论', imgMap.peer || '', false);
      }
    }, rand(3, 10) * 1000);
  }
};

function moJump(id) {
  const posts = moData.posts.slice().reverse();
  const domIdx = posts.findIndex(p => String(p.id) === String(id));
  if (domIdx < 0) return;
  const els = $('mmList').querySelectorAll('.mm-post');
  const el = els[domIdx];
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.style.transition = 'box-shadow .3s';
  el.style.boxShadow = '0 0 0 2px #111, 0 8px 24px rgba(0,0,0,.12)';
  setTimeout(() => { el.style.boxShadow = ''; }, 1800);
}

/* ---------- 发布 ---------- */
let mmPubImgs = [];

function renderPubImgs() {
  const box = $('mmPubImgs'); if (!box) return;
  box.innerHTML = mmPubImgs.map((s,i) =>
    `<div class="mm-pub-img"><img src="${s}"><button onclick="event.stopPropagation();rmPubImg(${i})">×</button></div>`
  ).join('');
}
window.rmPubImg = i => { mmPubImgs.splice(i,1); renderPubImgs(); };

function openPubPanel() {
  mmPubImgs = [];
  const ta = $('mmPubText'); if (ta) ta.value = '';
  renderPubImgs();
  try { renderMoments(); } catch(e) { console.error(e); }
  const bg = $('mmPubBg'); if (bg) bg.classList.add('show');
  setTimeout(() => { const t = $('mmPubText'); if (t) t.focus(); }, 280);
}

$('mmOpenPub').addEventListener('click', openPubPanel);
$('mmPubClose').addEventListener('click', () => $('mmPubBg').classList.remove('show'));
$('mmPubBg').addEventListener('click', e => { if (e.target === $('mmPubBg')) $('mmPubBg').classList.remove('show'); });

$('mmPubImgBtn').addEventListener('click', () => {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = e => {
    const f = e.target.files[0];
    if (!f) return;
    compressImage(f, 1080, data => { mmPubImgs.push(data); renderPubImgs(); });
  };
  inp.click();
});
$('mmPubClear').addEventListener('click', () => {
  $('mmPubText').value = '';
  mmPubImgs = [];
  renderPubImgs();
});

const mmPublishBtn = $('mmPublish');
if (mmPublishBtn) mmPublishBtn.addEventListener('click', () => {
  const text = $('mmPubText').value.trim();
  if (!text && !mmPubImgs.length) return showToast('写点什么吧');
  const id = 'p' + Date.now();
  moData.posts.push({
    id, owner:'me', text, imgs: mmPubImgs.slice(), time: moNowTime(),
    likes: [], comments: [], liked: false
  });
  saveMo();
  $('mmPubBg').classList.remove('show');
  renderMoments();
  showToast('已发布');
  const sc = $('mmScroll'); if (sc) sc.scrollTo({ top: 0, behavior: 'smooth' });

  const n = moPeerName();
  if (Math.random()*100 < cfg.momLikeProb) {
    setTimeout(() => {
      const p = moData.posts.find(x => x.id === id);
      if (!p) return;
      p.likes = p.likes || [];
      if (!p.likes.includes(n)) p.likes.push(n);
      moData.interact.push({ type:'like', name:n, text:'赞了你的朋友圈', postId:id });
      moData.interact = moData.interact.slice(-20);
      saveMo(); renderMoments();
      if (!$('momentsPage').classList.contains('open')) {
        showNotificationBanner(n, '赞了你的朋友圈', imgMap.peer || '', false);
      }
    }, rand(3, 9) * 1000);
  }
  if (Math.random()*100 < cfg.momCommentProb) {
    setTimeout(() => {
      const p = moData.posts.find(x => x.id === id);
      if (!p) return;
      const t = moPeerComment();
      p.comments = p.comments || [];
      p.comments.push({ name:n, text:t });
      moData.interact.push({ type:'comment', name:n, text:`评论了你：${t}`, postId:id });
      moData.interact = moData.interact.slice(-20);
      saveMo(); renderMoments();
      if (!$('momentsPage').classList.contains('open')) {
        showNotificationBanner(n, '评论了你的朋友圈', imgMap.peer || '', false);
      }
    }, rand(6, 16) * 1000);
  }
});

/* ---------- 对方主动发朋友圈 ---------- */
function moPeerComposeText() {
  const pool = getAllItems().filter(c => c.enabled).map(c => c.text).filter(Boolean);
  if (!pool.length) return '';
  const n = 2 + Math.floor(Math.random() * 4); // 2~5 句
  const parts = [];
  for (let i = 0; i < n; i++) {
    parts.push(pool[Math.floor(Math.random() * pool.length)]);
  }
  return parts.join('');
}

function peerPublishMoment() {
  const text = moPeerComposeText();
  if (!text) return;
  const id = 'pp' + Date.now();
  moData.posts.push({
    id, owner:'peer', text, imgs: [], time: moNowTime(),
    likes: [], comments: [], liked: false
  });
  moData.lastPeerPost = Date.now();
  saveMo();
  if ($('momentsPage').classList.contains('open')) {
    renderMoments();
  } else {
    showNotificationBanner(moPeerName(), '发布了新动态', imgMap.peer || '', false);
  }
}

setInterval(() => {
  if (Math.random() * 100 < cfg.momPostProb) {
    if (Date.now() - moData.lastPeerPost > 60000) peerPublishMoment();
  }
}, 120000);
// 恢复听歌状态
updateChipStatus(ls.get('home_playing') === '1');
renderMusicPage();

