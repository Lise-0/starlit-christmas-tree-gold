/* file:// 守卫：直接双击 html 时，浏览器会以 CORS 拦掉 ES Module 与 WASM，
       页面必定一片黑。与其让人猜，不如直接说明原因和正确用法。 */
    (function () {
        if (location.protocol !== 'file:') return;
        var d = document.createElement('div');
        d.id = 'file-guard';
        d.innerHTML =
            '<div class="fg-box">' +
              '<div class="fg-tag">请通过网址访问</div>' +
              '<h2>这个页面不能直接双击打开</h2>' +
              '<p>浏览器出于安全限制，不允许从磁盘直接打开本地网页（<code>file://</code>）' +
              '去加载 3D 模块与摄像头。<b>页面本身没有损坏。</b></p>' +
              '<ol>' +
                '<li><b>已经发布成网站：</b>通过网站首页链接进入，或刷新当前页面</li>' +
                '<li><b>在本机测试：</b>打开 <code>site</code> 文件夹双击 <code>start.bat</code>，' +
                    '再访问 <code>http://127.0.0.1:8777</code></li>' +
              '</ol>' +
              '<p class="fg-note">本机启动后会多一个黑色窗口，那是本地服务器，别关；看完再关掉它。</p>' +
            '</div>';
        var css = document.createElement('style');
        css.textContent = ''
            + '#file-guard{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;'
            + 'justify-content:center;background:#08090f;padding:24px;'
            + 'font-family:"Microsoft YaHei",system-ui,sans-serif;}'
            + '#file-guard .fg-box{max-width:520px;padding:34px 36px;border-radius:16px;'
            + 'border:1px solid rgba(240,200,130,.28);background:rgba(22,16,10,.92);'
            + 'box-shadow:0 0 80px rgba(240,180,90,.10);}'
            + '#file-guard .fg-tag{display:inline-block;font-size:11px;letter-spacing:2px;'
            + 'color:#e0b571;border:1px solid rgba(224,181,113,.4);border-radius:999px;'
            + 'padding:4px 10px;margin-bottom:16px;}'
            + '#file-guard h2{margin:0 0 14px;font-size:22px;font-weight:400;'
            + 'letter-spacing:2px;color:#f3e6cd;}'
            + '#file-guard p{margin:0 0 16px;font-size:14px;line-height:1.9;color:#a99f8d;}'
            + '#file-guard b{color:#e8d9bd;}'
            + '#file-guard ol{margin:0 0 16px;padding-left:22px;font-size:14px;'
            + 'line-height:2.1;color:#c8bda8;}'
            + '#file-guard code{font-family:Consolas,monospace;font-size:13px;color:#f0c063;'
            + 'background:rgba(240,192,99,.10);padding:2px 6px;border-radius:4px;}'
            + '#file-guard .fg-note{font-size:12.5px;color:#7d7466;margin-bottom:0;}';
        document.body.appendChild(css);
        document.body.appendChild(d);
    })();

    // ============================================================
    // 内容源：主人提前做好，访客只读
    // content.js 在本文件之前加载，window.XMAS_CONTENT 已就绪
    // ============================================================
    const CONTENT = window.XMAS_CONTENT || {
        greeting: 'Merry Christmas', owner: '', music: '', photos: [], quality: 'high'
    };
    const URL_PARAMS = new URLSearchParams(location.search);
    const IS_EDIT = URL_PARAMS.get('edit') === '1';   // 主人编辑入口（不要外传）
    const DEMO = URL_PARAMS.has('demo');              // 调试：跳过交互直接看画面

    let userPhotos = [];       // 编辑页临时上传的照片（dataURL）
    let userMusicData = null;  // 编辑页临时上传的音乐（dataURL）
    let bgmAudio = null;
    let isCameraReady = false;
    let globalStream = null;

    function $(id) { return document.getElementById(id); }

    // ---------- 通用工具 ----------
    function fallbackCopy(text, done) {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { alert('复制失败，请手动复制'); }
        document.body.removeChild(ta);
    }
    function copyText(text, btn, label) {
        const done = () => { if (btn) btn.innerText = label; };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
        } else { fallbackCopy(text, done); }
    }
    function fileToDataURL(file) {
        return new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result);
            r.onerror = reject;
            r.readAsDataURL(file);
        });
    }

    // 访客复制分享链接（不带编辑参数）
    function copyShareLink() {
        const url = new URL(location.href);
        url.searchParams.delete('edit');
        copyText(url.toString(), $('share-btn'), '已复制访客链接 ✓');
    }

    // 编辑页画质切换（仅预览用）
    function changeQuality(level) {
        if (window.applyQuality) window.applyQuality(level);
    }

    // ============================================================
    // 专属链接：把主人设置的内容打包进 URL #（不上传服务器）
    // 流程：照片压缩 → JSON → gzip → base64url → #gift=...
    // ============================================================
    const GIFT_HASH_PREFIX = 'gift=';

    function bytesToBase64Url(bytes) {
        let bin = '';
        const CHUNK = 0x8000;
        for (let i = 0; i < bytes.length; i += CHUNK) {
            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
        }
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    function base64UrlToBytes(str) {
        let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes;
    }
    // 用 deflate(zlib) 压缩，比 gzip 省约 6% 长度；浏览器原生 CompressionStream('deflate') 支持。
    // 解包时兼容旧版 gzip 链接（头字节 1f 8b）和未压缩的原始 JSON。
    async function packGift(data) {
        let bytes = new TextEncoder().encode(JSON.stringify(data));
        if (typeof CompressionStream !== 'undefined') {
            try {
                const cs = new CompressionStream('deflate');
                const w = cs.writable.getWriter(); w.write(bytes); w.close();
                bytes = new Uint8Array(await new Response(cs.readable).arrayBuffer());
            } catch (e) { /* 不支持则存原文 */ }
        }
        return bytesToBase64Url(bytes);
    }
    async function unpackGift(str) {
        let bytes = base64UrlToBytes(str);
        if (typeof DecompressionStream !== 'undefined') {
            let fmt = null;
            if (bytes[0] === 0x1f && bytes[1] === 0x8b) fmt = 'gzip';   // 旧版链接
            else if (bytes[0] === 0x78) fmt = 'deflate';               // 新版链接（zlib 头 78 01/9c/da）
            if (fmt) {
                try {
                    const ds = new DecompressionStream(fmt);
                    const w = ds.writable.getWriter(); w.write(bytes); w.close();
                    bytes = new Uint8Array(await new Response(ds.readable).arrayBuffer());
                } catch (e) { /* 解不开则按原文处理 */ }
            }
        }
        return JSON.parse(new TextDecoder().decode(bytes));
    }

    // 为链接压缩单张照片（dataURL 压到小尺寸；站点内相对路径原样保留）
    function compressPhotoForGift(photo, maxEdge, quality) {
        maxEdge = maxEdge || 520; quality = quality || 0.62;
        const src = photo.src;
        if (!/^data:/.test(src)) return Promise.resolve({ src: src, aspect: photo.aspect || 1.4 });
        return new Promise(resolve => {
            const img = new Image();
            img.onload = () => {
                const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
                const c = document.createElement('canvas');
                c.width = Math.max(1, Math.round(img.width * scale));
                c.height = Math.max(1, Math.round(img.height * scale));
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                resolve({ src: c.toDataURL('image/jpeg', quality), aspect: photo.aspect || (img.width / img.height) });
            };
            img.onerror = () => resolve(null);
            img.src = src;
        });
    }

    function readGiftHash() {
        const h = location.hash || '';
        const i = h.indexOf(GIFT_HASH_PREFIX);
        if (i < 0) return null;
        return h.slice(i + GIFT_HASH_PREFIX.length);
    }

    // ---------- 编辑页：读取主人上传的文件 ----------
    async function handleSetupFiles(input, btnId) {
        const btn = $(btnId);
        const files = Array.from(input.files || []);
        if (!files.length) return;
        btn.classList.add('selected');
        if (btnId === 'photo-btn') {
            btn.innerText = '正在处理照片…';
            userPhotos = [];
            const MAX = 1024;
            for (const file of files) {
                const dataUrl = await fileToDataURL(file);
                const img = new Image();
                img.src = dataUrl;
                await new Promise(res => { img.onload = res; img.onerror = res; });
                const scale = Math.min(1, MAX / Math.max(img.width, img.height));
                const c = document.createElement('canvas');
                c.width = Math.max(1, Math.round(img.width * scale));
                c.height = Math.max(1, Math.round(img.height * scale));
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                userPhotos.push({ src: c.toDataURL('image/jpeg', 0.9), aspect: img.width / img.height });
            }
            btn.innerText = `已选 ${userPhotos.length} 张照片`;
        } else if (btnId === 'music-btn') {
            btn.innerText = '正在处理音乐…';
            userMusicData = await fileToDataURL(files[0]);
            btn.innerText = '已选：' + files[0].name.slice(0, 18);
        }
    }

    // ---------- 编辑页：生成新的 content.js ----------
    function esc(s) { return String(s == null ? '' : s).replace(/'/g, "\\'"); }
    function buildContentText() {
        const g = ($('greeting-input') && $('greeting-input').value.trim()) || CONTENT.greeting;
        const owner = $('owner-input') ? $('owner-input').value.trim() : (CONTENT.owner || '');
        const photos = userPhotos.length ? userPhotos : CONTENT.photos;
        const music = userMusicData || CONTENT.music;
        const quality = ($('quality-select') && $('quality-select').value) || CONTENT.quality || 'high';
        const photoLines = photos.map(p =>
            `        { src: '${esc(p.src)}', aspect: ${p.aspect} }`
        ).join(',\n');
        return '/* 主人内容配置 —— 由编辑页导出，替换后重新发布 */\n' +
            'window.XMAS_CONTENT = {\n' +
            `    greeting: '${esc(g)}',\n` +
            `    owner: '${esc(owner)}',\n` +
            `    music: '${esc(music)}',\n` +
            '    photos: [\n' + photoLines + '\n    ],\n' +
            `    quality: '${esc(quality)}'\n` +
            '};\n';
    }
    function exportContent() {
        const ta = $('export-text');
        ta.style.display = 'block';
        ta.value = buildContentText();
        $('export-tip').innerText = '已生成新配置：全选复制发给我，我替换后重新发布，就得到更新后的分享链接。也可以直接下载 content.js 自行替换。';
        $('download-btn').style.display = 'block';
        ta.focus(); ta.select();
    }
    function downloadContent() {
        const text = $('export-text').value || buildContentText();
        const blob = new Blob([text], { type: 'text/javascript' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'content.js';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }

    // ---------- 进入展示 ----------
    function reveal(opts) {
        opts = opts || {};
        const greeting = opts.greeting || CONTENT.greeting;
        $('main-title').innerText = greeting;
        const owner = opts.owner || CONTENT.owner;
        if (owner) $('credit').innerText = owner + ' · 我的圣诞树';
        // 编辑预览时追加临时上传的照片；访客不追加（场景已按 CONTENT.photos 预置）
        if (opts.photos && opts.photos.length && window.addPhotosToRunningScene) {
            window.addPhotosToRunningScene(opts.photos);
        }
        if (window.applyQuality) window.applyQuality(opts.quality || CONTENT.quality || 'high');
        const audioUrl = opts.music || CONTENT.music;
        if (audioUrl) {
            bgmAudio = new Audio(audioUrl);
            bgmAudio.loop = true;
            bgmAudio.volume = 0.5;
            bgmAudio.play().catch(() => {});
            initAudioVisualizer();
        }
        $('system-loader').style.display = 'none';
        $('setup-screen').style.display = 'none';
        $('fade-in').classList.add('gone');
        // 入场后才显示底部查看控件（欢迎页时不露出）
        ['back-menu', 'music-toggle'].forEach(function (id) {
            const el = $(id);
            if (el) el.style.display = 'block';
        });
        if (window.activateInteraction) window.activateInteraction();
    }

    // 访客入口：only choose camera on/off
    async function enterShow(withCamera) {
        const status = $('sys-status');
        $('welcome-card').style.display = 'none';
        if (withCamera) {
            $('sys-spinner').style.display = 'block';
            status.innerText = '正在请求摄像头权限…';
            try {
                // 640×480 足够手部识别；降低分辨率明显减少每帧处理开销
                globalStream = await navigator.mediaDevices.getUserMedia({
                    video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
                    audio: false
                });
                isCameraReady = true;
                if (window.initMediaPipeModule) window.initMediaPipeModule(globalStream);
                status.innerText = '摄像头已就绪，正在点亮圣诞树…';
            } catch (e) {
                console.warn('Camera denied:', e);
                isCameraReady = false;
                status.innerText = '未授权摄像头，改用手指触摸体验…';
            }
            setTimeout(() => reveal({}), 900);
        } else {
            status.innerText = '正在点亮圣诞树…';
            setTimeout(() => reveal({}), 200);
        }
    }

    // 编辑页预览：用临时上传内容直接看效果
    function previewEdit() {
        reveal({
            greeting: ($('greeting-input') && $('greeting-input').value.trim()) || CONTENT.greeting,
            owner: $('owner-input') ? $('owner-input').value.trim() : '',
            photos: userPhotos,
            music: userMusicData || CONTENT.music,
            quality: $('quality-select') ? $('quality-select').value : CONTENT.quality
        });
    }

    // ============================================================
    // 专属链接：主人端面板
    // ============================================================
    function openExclusivePanel() {
        const p = $('exclusive-panel');
        if (!p) return;
        p.style.display = 'flex';
        $('ex-progress').innerText = '点「生成」后会先压缩照片，稍等几秒。';
        $('ex-link-box').value = '';
        $('ex-copy-btn').style.display = 'none';
        // 预填名字：主人填的署名，或上次填的
        const nameInput = $('gift-name-input');
        if (nameInput && !nameInput.value) nameInput.value = ($('owner-input') && $('owner-input').value.trim()) || '';
    }
    function closeExclusivePanel() {
        const p = $('exclusive-panel');
        if (p) p.style.display = 'none';
    }

    async function generateGiftLink() {
        const btn = $('ex-gen-btn');
        const prog = $('ex-progress');
        const name = ($('gift-name-input') && $('gift-name-input').value.trim()) || '我的圣诞祝福';
        try {
            btn.disabled = true; prog.innerText = '正在压缩照片…';

            const photos = (userPhotos.length ? userPhotos : CONTENT.photos) || [];
            const packedPhotos = [];
            for (let i = 0; i < photos.length; i++) {
                prog.innerText = `正在压缩照片 ${i + 1}/${photos.length}…`;
                const p = await compressPhotoForGift(photos[i]);
                if (p) packedPhotos.push(p);
            }

            prog.innerText = '正在打包链接…';
            // p 压成 [src, aspect] 二维数组，省掉重复的键名字符（旧版是 [{src,aspect}] 对象数组）
            const gift = {
                v: 1,
                n: name,
                g: ($('greeting-input') && $('greeting-input').value.trim()) || CONTENT.greeting,
                o: ($('owner-input') && $('owner-input').value.trim()) || '',
                q: ($('quality-select') && $('quality-select').value) || CONTENT.quality || 'high',
                m: userMusicData || '',   // 音乐只用主人上传的；默认音乐用站点路径（见访客端）
                p: packedPhotos.map(function (x) { return [x.src, x.aspect]; })
            };
            const token = await packGift(gift);

            // 基础地址：去掉 edit / demo 等参数，只保留站点路径
            const base = location.origin + location.pathname;
            const link = base + '#' + GIFT_HASH_PREFIX + token;
            $('ex-link-box').value = link;
            $('ex-copy-btn').style.display = 'block';
            const kb = (link.length / 1024).toFixed(1);
            prog.innerText = `已生成（约 ${kb} KB）。点「复制链接」发给朋友即可。`;
            $('ex-gen-btn').disabled = false;
            copyText(link, $('ex-gen-btn'), '已生成 ✓');
        } catch (e) {
            prog.innerText = '生成失败：' + (e && e.message ? e.message : e);
            $('ex-gen-btn').disabled = false;
        }
    }

    function copyGiftLink() {
        const link = $('ex-link-box') && $('ex-link-box').value;
        if (!link) return;
        copyText(link, $('ex-copy-btn'), '已复制 ✓');
    }

    // 访客：应用专属链接内容，进入只读成品态
    async function enterGiftMode(token) {
        let gift;
        try {
            gift = await unpackGift(token);
        } catch (e) {
            console.warn('专属链接解析失败：', e);
            return false;
        }
        if (!gift || !Array.isArray(gift.p)) return false;

        // 标题 / 署名 / 名牌
        if ($('main-title')) $('main-title').innerText = gift.g || CONTENT.greeting;
        const owner = gift.o || '';
        if ($('credit')) $('credit').innerText = owner ? (owner + ' · 我的圣诞树') : 'MY CHRISTMAS · 我的圣诞树';
        const badge = $('gift-badge');
        if (badge) {
            badge.innerText = '✦ ' + (gift.n || '专属祝福') + ' ✦';
            badge.style.display = 'block';
        }

        // 用链接里的照片整体替换占位图；兼容新版 [src,aspect] 与旧版 {src,aspect}
        const giftPhotos = (gift.p || []).map(function (x) {
            return Array.isArray(x) ? { src: x[0], aspect: x[1] } : x;
        });
        if (window.replacePhotosInScene) window.replacePhotosInScene(giftPhotos);

        // 直接进入成品态（跳过欢迎页、无编辑入口）
        const opts = {
            greeting: gift.g || CONTENT.greeting,
            owner: owner,
            photos: [],   // 已通过 replacePhotosInScene 替换
            music: gift.m || './vendor/audio/ambient.wav',
            quality: gift.q || CONTENT.quality || 'high'
        };
        // 避免 reveal 里 addPhotosToRunningScene 追加空数组无妨
        reveal(opts);

        // 隐藏"重新开始"里的编辑可能：访客态本就没有 edit；名牌保持显示
        return true;
    }

    // ---------- 查看类功能（访客可用，不涉及修改内容） ----------
    function switchPhoto(step) {
        if (window.focusPhotoByIndex) window.focusPhotoByIndex(step);
    }
    function exitPhotoFocus() {
        if (window.exitPhotoFocus) window.exitPhotoFocus();
    }

    function saveSnapshot() {
        const canvas = document.querySelector('#canvas-container canvas');
        if (!canvas) return;
        canvas.toBlob(function (blob) {
            if (!blob) return;
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = '我的鎏金圣诞树.png';
            document.body.appendChild(a); a.click(); document.body.removeChild(a);
            setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        }, 'image/png');
    }
    function initAudioVisualizer() {
        if (!bgmAudio || window.audioAnalyser) return;
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            const src = ctx.createMediaElementSource(bgmAudio);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            src.connect(analyser);
            analyser.connect(ctx.destination);
            window.audioCtx = ctx;
            window.audioAnalyser = analyser;
            window.audioData = new Uint8Array(analyser.frequencyBinCount);
        } catch (e) { console.warn('音乐可视化不可用：', e); }
    }
    function toggleMusic() {
        if (!bgmAudio) return;
        if (bgmAudio.paused) { bgmAudio.play().catch(function () {}); }
        else { bgmAudio.pause(); }
    }

    // ---------- 启动 ----------
    window.onload = async () => {
        if (window.startThreeEngine) window.startThreeEngine();
        const status = $('sys-status'), spinner = $('sys-spinner');

        // 专属链接：访客打开带 #gift= 的链接，直接进入只读成品态
        const giftToken = readGiftHash();
        if (giftToken && !IS_EDIT) {
            $('system-loader').style.display = 'none';
            $('setup-screen').style.display = 'none';
            $('fade-in').classList.add('gone');
            const ok = await enterGiftMode(giftToken);
            if (!ok) {
                // 链接损坏则回退到普通访客欢迎页
                location.hash = '';
            }
            return;
        }

        if (DEMO) {
            $('system-loader').style.display = 'none';
            $('setup-screen').style.display = 'none';
            $('fade-in').classList.add('gone');
            ['back-menu', 'music-toggle'].forEach(function (id) {
                const el = $(id); if (el) el.style.display = 'block';
            });
            setTimeout(() => { if (window.__demoActivate) window.__demoActivate(); }, 400);
            return;
        }

        if (IS_EDIT) {
            $('system-loader').style.display = 'none';
            spinner.style.display = 'none';
            if ($('greeting-input')) $('greeting-input').value = CONTENT.greeting;
            if ($('owner-input')) $('owner-input').value = CONTENT.owner || '';
            if ($('quality-select')) $('quality-select').value = CONTENT.quality || 'high';
            $('setup-screen').style.display = 'flex';
            const fab = $('exclusive-fab');
            if (fab) fab.style.display = 'flex';
            return;
        }

        // 访客：显示欢迎卡片（底部查看控件此时由 CSS 隐藏）
        $('welcome-card').style.display = 'flex';
        spinner.style.display = 'none';
        status.style.display = 'none';
    };

    // 兜底：脚本异常直接显示在加载页
    window.addEventListener('error', function (e) {
        const el = $('sys-status');
        const loader = $('system-loader');
        if (!el || !loader || loader.style.display === 'none') return;
        el.innerHTML = '加载出错：' + (e.message || '未知错误') +
            '<br><span style="color:#8b93a5">按 F12 打开控制台可看详情</span>';
    }, true);

    // 键盘：R 刷新；←/→ 切照片；H 沉浸
    window.addEventListener('keydown', (e) => {
        if (e.key.toLowerCase() === 'r') location.reload();
    });
    (function () {
        window.addEventListener('keydown', function (e) {
            if (!e.key || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
            if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
            e.preventDefault();
            switchPhoto(e.key === 'ArrowLeft' ? -1 : 1);
        });
    })();
    (function () {
        var hidden = false;
        window.addEventListener('keydown', function (e) {
            if (!e.key || e.key.toLowerCase() !== 'h') return;
            if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
            hidden = !hidden;
            ['ui-layer', 'diag', 'webcam-wrapper', 'back-menu', 'photo-controls', 'music-toggle', 'credit'].forEach(function (id) {
                const el = $(id);
                if (el) el.style.visibility = hidden ? 'hidden' : '';
            });
        });
    })();

    // 3D 模块看门狗
    (function () {
        var shown = null, ticks = 0;
        var timer = setInterval(function () {
            ticks++;
            if (window.startThreeEngine || window.__threeFailed) {
                if (shown) { shown.remove(); shown = null; }
                clearInterval(timer);
                return;
            }
            if (ticks >= 16 && !shown) {
                shown = document.createElement('div');
                shown.style.cssText = 'position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;background:#0b0805;padding:24px;font-family:"Microsoft YaHei",system-ui,sans-serif;';
                shown.innerHTML = '<div style="max-width:520px;padding:30px 32px;border-radius:14px;border:1px solid rgba(240,200,130,.3);background:rgba(24,17,10,.94);color:#a99f8d;font-size:14px;line-height:1.95">'
                    + '<div style="color:#f3e6cd;font-size:19px;margin-bottom:14px">三维引擎没有启动</div>'
                    + '<p>页面已经加载，但浏览器没能运行 3D 模块。最常见的原因是<b style="color:#e8d9bd">系统或微信版本过旧</b>，不支持 ES Module 或 WebGL。</p>'
                    + '<p>建议：<b style="color:#e8d9bd">用 Safari 打开这个网址</b>，或把 iOS 升到 15 以上、微信更新到最新版。</p>'
                    + '<p style="color:#7d7466;font-size:12.5px;margin-bottom:0">如果仍然不行，请截图发我，我按机型再适配。</p>'
                    + '</div>';
                document.body.appendChild(shown);
            }
        }, 500);
    })();
