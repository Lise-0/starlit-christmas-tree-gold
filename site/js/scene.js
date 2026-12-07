import * as THREE from '../vendor/three/core/three.module.js';
        import { EffectComposer } from '../vendor/three/addons/postprocessing/EffectComposer.js';
        import { RenderPass } from '../vendor/three/addons/postprocessing/RenderPass.js';
        import { UnrealBloomPass } from '../vendor/three/addons/postprocessing/UnrealBloomPass.js';
        import { OutputPass } from '../vendor/three/addons/postprocessing/OutputPass.js';
        import { RoomEnvironment } from '../vendor/three/addons/environments/RoomEnvironment.js';

        // ==========================================
        // PART 1: FIREWORKS（金 / 霞粉 / 丁香紫 / 银白）
        // ==========================================
        const fwCanvas = document.getElementById('fireworks-canvas');
        const fwCtx = fwCanvas.getContext('2d');
        let fwWidth, fwHeight, fwScale;
        let particles = [];
        let smokes = [];

        const glowCanvas = document.createElement('canvas'); glowCanvas.width = 32; glowCanvas.height = 32;
        const gCtx = glowCanvas.getContext('2d'); const gradG = gCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
        gradG.addColorStop(0, 'rgba(255, 255, 255, 1)'); gradG.addColorStop(0.4, 'rgba(255, 255, 255, 0.2)'); gradG.addColorStop(1, 'rgba(255, 255, 255, 0)');
        gCtx.fillStyle = gradG; gCtx.fillRect(0, 0, 32, 32);
        const smokeCanvas = document.createElement('canvas'); smokeCanvas.width = 128; smokeCanvas.height = 128;
        const smCtx = smokeCanvas.getContext('2d'); const smGrad = smCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
        smGrad.addColorStop(0, 'rgba(190, 180, 220, 0.7)'); smGrad.addColorStop(0.3, 'rgba(140, 130, 175, 0.26)'); smGrad.addColorStop(1, 'rgba(90, 85, 130, 0)');
        smCtx.fillStyle = smGrad; smCtx.fillRect(0, 0, 128, 128);

        const random = (min, max) => Math.random() * (max - min) + min;
        const SPEED_MOD = 0.7;

        // 梦幻调色：金、香槟、霞粉、丁香紫、银白
        const FW_COLORS = [
            { name: 'gold', r: 255, g: 214, b: 150 },
            { name: 'champagne', r: 255, g: 240, b: 205 },
            { name: 'rose', r: 255, g: 170, b: 205 },
            { name: 'crimson', r: 232, g: 74, b: 62 }
        ];

        class Smoke { constructor(x, y) { this.x = x; this.y = y; this.vx = random(-0.25, 0.25) * fwScale * SPEED_MOD; this.vy = random(-0.15, 0.15) * fwScale * SPEED_MOD; this.size = random(20, 45) * fwScale; this.growth = random(0.15, 0.3) * fwScale * SPEED_MOD; this.life = random(60, 100) / SPEED_MOD; this.maxLife = this.life; this.alphaStart = random(0.15, 0.3); } update() { this.x += this.vx; this.y += this.vy; this.size += this.growth; this.life--; return this.life > 0; } draw() { const progress = this.life / this.maxLife; const currentAlpha = this.alphaStart * Math.pow(progress, 2.0); if (currentAlpha > 0.005) { fwCtx.save(); fwCtx.globalCompositeOperation = 'source-over'; fwCtx.globalAlpha = currentAlpha; const drawSize = this.size * 2; fwCtx.drawImage(smokeCanvas, this.x - drawSize/2, this.y - drawSize/2, drawSize, drawSize); fwCtx.restore(); } } }

        class Spark { constructor(x, y, vx, vy, isGlitter = false) { this.x = x; this.y = y; this.isGlitter = isGlitter; if (isGlitter) { this.vx = (vx * 0.1 + random(-0.5, 0.5) * fwScale) * SPEED_MOD; this.vy = (vy * 0.1 + random(-0.5, 0.5) * fwScale) * SPEED_MOD; this.friction = 0.92; this.gravity = 0.015 * fwScale * SPEED_MOD; this.life = random(60, 100) / SPEED_MOD; this.maxLife = this.life; this.size = random(1, 2.5) * fwScale; this.flickerSpeed = random(0.3, 0.6) * SPEED_MOD; } else { this.vx = (vx * 0.3 + random(-1.5, 1.5) * fwScale) * SPEED_MOD; this.vy = (vy * 0.3 + random(-1.5, 1.5) * fwScale) * SPEED_MOD; this.friction = 0.96; this.gravity = 0.06 * fwScale * SPEED_MOD; this.life = random(40, 80) / SPEED_MOD; this.maxLife = this.life; this.size = random(1, 3) * fwScale; this.flickerSpeed = random(0.1, 0.3) * SPEED_MOD; } this.flickerOffset = random(0, 100); } update() { this.vx *= this.friction; this.vy *= this.friction; this.vy += this.gravity; this.x += this.vx; this.y += this.vy; this.life -= 1; return this.life > 0; } draw() { const flicker = Math.abs(Math.sin(this.life * this.flickerSpeed + this.flickerOffset)); const baseAlpha = this.life / this.maxLife; const finalAlpha = baseAlpha * (0.3 + flicker * 0.7); fwCtx.fillStyle = `rgba(255, 246, 224, ${finalAlpha})`; fwCtx.beginPath(); fwCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2); fwCtx.fill(); } }

        class WillowParticle {
            constructor(x, y, angle, speed, color, depthScale) {
                this.x = x; this.y = y;
                this.vx = Math.cos(angle) * speed * SPEED_MOD;
                this.vy = Math.sin(angle) * speed * SPEED_MOD;
                this.friction = 0.94;
                this.gravity = 0.07 * fwScale * SPEED_MOD;
                this.life = random(180, 250) / SPEED_MOD; this.maxLife = this.life;
                this.trail = []; this.maxTrail = 20;
                this.color = color; this.depthScale = depthScale;
                this.width = (color.name === 'champagne' ? 3.0 : 2.0) * fwScale * depthScale;
            }
            update() {
                this.trail.push({ x: this.x, y: this.y });
                if (this.trail.length > this.maxTrail) this.trail.shift();
                this.vx *= this.friction; this.vy *= this.friction; this.vy += this.gravity;
                this.x += this.vx; this.y += this.vy; this.life--;
                if (this.life % 8 === 0) smokes.push(new Smoke(this.x, this.y));
                return this.life > 0;
            }
            draw() {
                if (this.trail.length < 2) return;
                const progress = this.life / this.maxLife;
                const alpha = Math.min(1, progress * 3) * 0.9;
                fwCtx.beginPath();
                fwCtx.moveTo(this.trail[0].x, this.trail[0].y);
                for (let i = 1; i < this.trail.length; i++) fwCtx.lineTo(this.trail[i].x, this.trail[i].y);
                fwCtx.lineTo(this.x, this.y);
                fwCtx.lineCap = 'round';
                fwCtx.lineWidth = this.width * alpha;
                fwCtx.strokeStyle = `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, ${alpha})`;
                fwCtx.stroke();
                if (progress > 0.05) {
                    const s = this.width * 2.6;
                    fwCtx.drawImage(glowCanvas, this.x - s/2, this.y - s/2, s, s);
                }
            }
        }

        class Shell {
            constructor(x, y, targetX, targetY, type, depthScale) {
                this.x = x; this.y = y; this.targetY = targetY; this.type = type; this.depthScale = depthScale;
                const g = 0.15 * fwScale * SPEED_MOD;
                const dy = y - targetY;
                const vy = Math.sqrt(2 * g * dy);
                const t = vy / g;
                const dx = targetX - x;
                this.vx = dx / t; this.vy = -vy; this.gravity = g; this.isDead = false;
            }
            update() {
                this.vy += this.gravity; this.x += this.vx; this.y += this.vy;
                if (Math.random() > 0.7) smokes.push(new Smoke(this.x, this.y));
                if (this.vy >= 0) {
                    this.isDead = true;
                    if (this.type === 'willow') explodeWillow(this.x, this.y, this.depthScale);
                    else if (this.type === 'comet') explodeComet(this.x, this.y);
                    for (let i = 0; i < 6; i++) smokes.push(new Smoke(this.x + random(-10,10), this.y + random(-10,10)));
                }
                return !this.isDead;
            }
            draw() {
                const size = 6 * fwScale * this.depthScale;
                fwCtx.drawImage(glowCanvas, this.x - size, this.y - size, size*2, size*2);
                fwCtx.beginPath(); fwCtx.moveTo(this.x, this.y); fwCtx.lineTo(this.x - this.vx*2.5, this.y - this.vy*2.5);
                fwCtx.lineCap = 'round'; fwCtx.strokeStyle = 'rgba(255, 214, 160, 0.28)'; fwCtx.lineWidth = 8 * fwScale; fwCtx.stroke();
                fwCtx.beginPath(); fwCtx.moveTo(this.x, this.y); fwCtx.lineTo(this.x - this.vx*2.5, this.y - this.vy*2.5);
                fwCtx.strokeStyle = 'rgba(255, 252, 235, 0.95)'; fwCtx.lineWidth = 3 * fwScale; fwCtx.stroke();
            }
        }

        function explodeWillow(x, y, depthScale) {
            const count = 84;
            for (let i = 0; i < count; i++) {
                const angle = random(0, Math.PI * 2);
                const speed = random(5, 22) * fwScale * depthScale;
                const color = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
                particles.push(new WillowParticle(x, y, angle, speed, color, depthScale));
            }
        }
        function explodeComet(x, y) { for (let k = 0; k < 15; k++) { const ang = random(0, Math.PI * 2); const spd = random(2, 8) * fwScale; particles.push(new Spark(x, y, Math.cos(ang)*spd, Math.sin(ang)*spd, true)); } }
        function resizeFireworks() { fwWidth = fwCanvas.width = window.innerWidth; fwHeight = fwCanvas.height = window.innerHeight; fwScale = Math.min(fwWidth, fwHeight) / 900; }

        function triggerChapter3Fireworks() {
            const cx = fwWidth / 2; const targetBaseY = fwHeight * 0.22; const spreadW = fwWidth * 0.62;
            const startX = cx - spreadW / 2; const stepX = spreadW / 4;
            for (let i = 0; i < 5; i++) {
                const targetX = startX + stepX * i;
                const targetY = targetBaseY + random(-50, 50) * fwScale;
                const depth = random(0.8, 1.2);
                setTimeout(() => { particles.push(new Shell(cx, fwHeight, targetX, targetY, 'willow', depth)); }, i * 200);
            }
            setTimeout(() => {
                for (let i = 0; i < 6; i++) {
                    const x = (i < 3) ? (fwWidth * 0.15 + i*30*fwScale) : (fwWidth * 0.85 - (i-3)*30*fwScale);
                    const tx = x + (i < 3 ? 50 : -50) * fwScale;
                    setTimeout(() => { particles.push(new Shell(x, fwHeight, tx, fwHeight*0.6, 'comet', 0.8)); }, i * 150);
                }
            }, 1200);
            setTimeout(() => {
                for (let i = 0; i < 3; i++) {
                    const x = cx + (i - 1) * 200 * fwScale;
                    setTimeout(() => { particles.push(new Shell(x, fwHeight, x, fwHeight*0.3, 'willow', 1.0)); }, i * 300);
                }
            }, 2000);
        }

        // ==========================================
        // PART 2: 3D ENGINE — 梦幻锥形杉树
        // ==========================================
        // 手机 / 小屏自动降档：42000 个点精灵在中低端机上会掉到 10fps 以下
        const IS_MOBILE = (function () {
            var ua = navigator.userAgent || '';
            return /Android|iPhone|iPad|iPod|HarmonyOS|Mobile/i.test(ua)
                || Math.min(window.innerWidth, window.innerHeight) < 620;
        })();

        // 画质档位：设置页可随时切换，粒子数会实时重建
        const QUALITY = {
            low:  { count: 12000, pixelRatio: 1.3, bloom: 0.45, radius: 0.50 },
            mid:  { count: 28000, pixelRatio: 1.6, bloom: 0.62, radius: 0.58 },
            high: { count: 42000, pixelRatio: 2.0, bloom: 0.72, radius: 0.62 }
        };
        let currentQuality = localStorage.getItem('xmas-quality') || (IS_MOBILE ? 'low' : 'high');
        if (!QUALITY[currentQuality]) currentQuality = 'high';

        const CONFIG = {
            particles: { count: QUALITY[currentQuality].count, treeHeight: 23, treeRadius: 9.2 },
            snow: { count: 480, speed: 0.9 },
            camera: { z: 52 }
        };

        // ============================================================
        // 主题调色板：想换成自己的配色，改这里就够了（一处改，全站生效）
        // ============================================================
        const THEME = {
            particle: {
                deep: 0x3d2a10, pine: 0x8f6218, mid: 0xc98f2c,
                glow: 0xffdf9c, warm: 0xfffdf2, gold: 0xffc247,
                accent: 0xd8352c, rose: 0xff9a6e
            },
            baubleRed: 0xc4182a,
            baubleGold: 0xffc247,
            ribbon: 0xffb251,
            star: 0xfff0b4,
            starHalo: 0xffb84a,
            starHalo2: 0xfff0c8,
            innerGlow: 0xff9f45,
            innerGlow2: 0xffcf7a,
            photoFrame: 0xffe0a8,
            skyStops: ['#0b0603', '#150c05', '#1d1107', '#120a04', '#070402']
        };

        // 预置照片来自 content.js（主人内容源）
        // 注意：图片 URL 由浏览器基于「页面所在目录」解析，不是基于 js/ 目录。
        // 因此 ./vendor/... 必须原样保留：本地根路径和 GitHub Pages 子路径（/repo/）下都正确。
        // 旧代码把它改成 ../vendor/...，在 Pages 子目录下会跳出仓库目录导致 404。
        const OWNER_CONTENT = window.XMAS_CONTENT || {};
        const DEFAULT_PHOTOS = (OWNER_CONTENT.photos && OWNER_CONTENT.photos.length)
            ? OWNER_CONTENT.photos.map(p => ({
                src: /^data:|^https?:|^\//.test(p.src) ? p.src : ('./' + p.src.replace(/^\.\//, '')),
                aspect: p.aspect || 1.4
            }))
            : [];
        const STATE = { mode: 'TREE', focusTarget: null, hand: { detected: false, x: 0, y: 0 }, rotation: { x: 0, y: 0 }, photoIndex: -1, hasExpandedOnce: false, interactionEnabled: false };

        let scene, camera, renderer, composer, bloomPass, mainGroup;
        let clock = new THREE.Clock();
        let particleSystem = [];        // 只装照片（PHOTO）
        let photoGroups = [];           // 用于射线拾取
        let treeField = null;
        let snowSystem, starSprite, ribbonTube, ribbonDots;
        let innerGlowSprite = null, innerGlowSprite2 = null;
        let audioEnergy = 0;
        let baubleGroup = null, baubleMats = [];
        let handLandmarker, video;
        let photoControlsEl = null; // 缓存控制条，避免主循环每帧查 DOM
        let raycaster = new THREE.Raycaster(); let mouse = new THREE.Vector2();


        function showFatal(e) {
            var msg = String(e && e.message ? e.message : e);
            var d = document.createElement('div');
            d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:#0b0805;padding:24px;font-family:"Microsoft YaHei",system-ui,sans-serif;';
            d.innerHTML = '<div style="max-width:560px;padding:28px 30px;border-radius:14px;border:1px solid rgba(240,200,130,.3);background:rgba(24,17,10,.95);color:#a99f8d;font-size:14px;line-height:1.9">'
                + '<div style="color:#f3e6cd;font-size:19px;margin-bottom:12px">三维引擎启动失败</div>'
                + '<p>这通常是浏览器不支持 WebGL 或系统版本过旧。</p>'
                + '<p style="color:#7d7466;font-size:12.5px;word-break:break-all">' + msg + '</p>'
                + '</div>';
            document.body.appendChild(d);
        }

        window.startThreeEngine = function () {
            try {
            initThree();
            createSceneContent();
            resizeFireworks();
            setupInteraction();
            animate();
            } catch (e) {
                window.__threeFailed = String(e && e.message ? e.message : e);
                showFatal(e);
            }
        };

        window.addPhotosToRunningScene = function (photos) {
            photos.forEach(photoData => { addPhotoParticle(photoData.src, photoData.aspect); });
        };

        // 用专属链接里的照片整体替换场景中的照片（访客态只读展示）
        window.replacePhotosInScene = function (photos) {
            photoGroups.forEach(function (g) { if (g.parent) g.parent.remove(g); });
            photoGroups = [];
            particleSystem = particleSystem.filter(function (p) { return p.type !== 'PHOTO'; });
            STATE.photoIndex = -1;
            STATE.focusTarget = null;
            if (photos && photos.length) {
                photos.forEach(function (p) { addPhotoParticle(p.src, p.aspect); });
            }
        };

        // 照片前后切换 / 退出放大，供界面按钮调用
        window.focusPhotoByIndex = function (step) {
            if (STATE.mode !== 'FOCUS') return;
            const photos = particleSystem.filter(p => p.type === 'PHOTO');
            if (!photos.length) return;
            if (STATE.photoIndex < 0) STATE.photoIndex = 0;
            STATE.photoIndex = (STATE.photoIndex + step + photos.length) % photos.length;
            STATE.focusTarget = photos[STATE.photoIndex].mesh;
        };
        window.exitPhotoFocus = function () {
            if (STATE.mode === 'FOCUS') changeState('SCATTER');
        };

        // 画质切换：像素比 / 泛光即时生效，粒子树实时重建
        window.applyQuality = function (level) {
            if (!QUALITY[level]) return;
            currentQuality = level;
            const q = QUALITY[level];
            if (renderer) renderer.setPixelRatio(Math.min(window.devicePixelRatio, q.pixelRatio));
            if (bloomPass) { bloomPass.strength = q.bloom; bloomPass.radius = q.radius; }
            if (treeField && mainGroup) {
                mainGroup.remove(treeField.points);
                treeField.points.geometry.dispose();
                treeField.points.material.dispose();
                treeField = new TreeField(q.count);
                mainGroup.add(treeField.points);
            }
        };

        window.activateInteraction = function () {
            setTimeout(() => { STATE.interactionEnabled = true; }, 1000);
        };
        window.__demoActivate = function () { STATE.interactionEnabled = true; };

        // ---------- 程序化贴图 ----------
        function makeRadialTexture(size, stops) {
            const c = document.createElement('canvas');
            c.width = c.height = size;
            const ctx = c.getContext('2d');
            const g = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
            stops.forEach(s => g.addColorStop(s[0], s[1]));
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, size, size);
            const t = new THREE.CanvasTexture(c);
            t.colorSpace = THREE.SRGBColorSpace;
            return t;
        }

        const GLOW_TEX = makeRadialTexture(128, [
            [0.00, 'rgba(255,255,255,1)'],
            [0.22, 'rgba(255,248,232,0.62)'],
            [0.52, 'rgba(255,226,180,0.16)'],
            [1.00, 'rgba(255,210,150,0)']
        ]);

        function makeSkyTexture() {
            const c = document.createElement('canvas');
            c.width = 1024; c.height = 1024;
            const ctx = c.getContext('2d');
            const g = ctx.createLinearGradient(0, 0, 0, 1024);
            g.addColorStop(0.00, THEME.skyStops[0]);
            g.addColorStop(0.38, THEME.skyStops[1]);
            g.addColorStop(0.62, THEME.skyStops[2]);
            g.addColorStop(0.84, THEME.skyStops[3]);
            g.addColorStop(1.00, THEME.skyStops[4]);
            ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 1024);
            // 底部一层极淡的暖雾，托住树
            const rg = ctx.createRadialGradient(512, 830, 0, 512, 830, 560);
            rg.addColorStop(0, 'rgba(140, 84, 28, 0.28)');
            rg.addColorStop(0.5, 'rgba(96, 48, 20, 0.12)');
            rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = rg; ctx.fillRect(0, 0, 1024, 1024);
            const t = new THREE.CanvasTexture(c);
            t.colorSpace = THREE.SRGBColorSpace;
            return t;
        }

        // ---------- 星空背景 ----------
        function createStarfield() {
            const layers = [
                { n: 1500, size: 1.5, op: 0.85, radius: 210 },
                { n: 180, size: 3.2, op: 0.95, radius: 200 }
            ];
            layers.forEach(L => {
                const geo = new THREE.BufferGeometry();
                const pos = new Float32Array(L.n * 3);
                const col = new Float32Array(L.n * 3);
                const palette = [
                    new THREE.Color(0xfffaf0),
                    new THREE.Color(0xffd9a0),
                    new THREE.Color(0xffc4a8),
                    new THREE.Color(0xffe8b8)
                ];
                for (let i = 0; i < L.n; i++) {
                    const th = Math.random() * Math.PI * 2;
                    const ph = Math.acos(2 * Math.random() - 1);
                    const r = L.radius * (0.85 + Math.random() * 0.15);
                    pos[i*3]   = r * Math.sin(ph) * Math.cos(th);
                    pos[i*3+1] = r * Math.cos(ph);
                    pos[i*3+2] = r * Math.sin(ph) * Math.sin(th);
                    // 地平线以下不要太亮
                    if (pos[i*3+1] < -40) pos[i*3+1] *= 0.2;
                    const c = palette[Math.floor(Math.random() * palette.length)];
                    col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b;
                }
                geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
                geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
                const mat = new THREE.PointsMaterial({
                    size: L.size, map: GLOW_TEX, vertexColors: true,
                    transparent: true, opacity: L.op,
                    blending: THREE.AdditiveBlending, depthWrite: false,
                    sizeAttenuation: false, fog: false
                });
                scene.add(new THREE.Points(geo, mat));
            });
        }

        // ---------- 星云光斑 ----------
        function createNebula() {
            const blobs = [
                { x: -95, y: 46, z: -170, s: 210, c: 0x8a4a1e, o: 0.11 },
                { x: 105, y: 22, z: -190, s: 230, c: 0x6a2418, o: 0.09 },
                { x: 10, y: -60, z: -160, s: 250, c: 0x9a6a2a, o: 0.07 }
            ];
            blobs.forEach(b => {
                const m = new THREE.SpriteMaterial({
                    map: GLOW_TEX, color: b.c, transparent: true, opacity: b.o,
                    blending: THREE.AdditiveBlending, depthWrite: false, fog: false
                });
                const sp = new THREE.Sprite(m);
                sp.position.set(b.x, b.y, b.z);
                sp.scale.set(b.s, b.s, 1);
                scene.add(sp);
            });
        }

        // ---------- 主树：粒子云（顶点着色器做形态插值） ----------
        const TREE_UNIFORMS = {
            uTime: { value: 0 },
            uMorph: { value: 0 },
            uAlpha: { value: 1 },
            uSizeScale: { value: 1 },
            uPixelRatio: { value: Math.min(window.devicePixelRatio, IS_MOBILE ? 1.6 : 2) }
        };

        const TREE_VERT = `
            uniform float uTime;
            uniform float uMorph;
            uniform float uSizeScale;
            uniform float uPixelRatio;
            attribute vec3 aPosScatter;
            attribute vec3 aColor;
            attribute float aSize;
            attribute float aPhase;
            attribute float aDelay;
            varying vec3 vColor;
            varying float vTw;
            void main() {
                // 逐点错峰散开，避免整体齐步走
                float m = smoothstep(aDelay, aDelay + 0.42, uMorph);

                vec3 p = mix(position, aPosScatter, m);

                // 漂浮感：散开态漂得远，聚拢态只在原地轻颤
                float dAmt = 0.05 + m * 0.95;
                p.x += sin(uTime * 0.55 + aPhase * 6.283) * dAmt;
                p.y += cos(uTime * 0.47 + aPhase * 5.113) * dAmt * 0.82;
                p.z += sin(uTime * 0.41 + aPhase * 4.271) * dAmt;

                vec4 mv = modelViewMatrix * vec4(p, 1.0);

                float tw = 0.5 + 0.5 * sin(uTime * 2.4 + aPhase * 12.566);
                tw = pow(tw, 1.9);
                vTw = 0.16 + tw * 0.84;

                gl_PointSize = aSize * uSizeScale * uPixelRatio * (74.0 / max(-mv.z, 0.001)) * (0.82 + 0.34 * tw) * (1.0 + m * 0.45);
                gl_PointSize = min(gl_PointSize, 40.0);
                gl_Position = projectionMatrix * mv;

                vColor = aColor;
            }
        `;

        const TREE_FRAG = `
            uniform float uAlpha;
            varying vec3 vColor;
            varying float vTw;
            void main() {
                vec2 uv = gl_PointCoord - vec2(0.5);
                float r = length(uv) * 2.0;
                if (r > 1.0) discard;

                float core = pow(1.0 - r, 2.6);

                // 十字星芒
                float rayX = max(0.0, 1.0 - abs(uv.y) * 26.0) * max(0.0, 1.0 - abs(uv.x) * 2.3);
                float rayY = max(0.0, 1.0 - abs(uv.x) * 26.0) * max(0.0, 1.0 - abs(uv.y) * 2.3);
                float rays = (rayX + rayY) * 0.42;

                float a = clamp((core + rays * 0.55) * vTw, 0.0, 1.0);
                if (a < 0.004) discard;

                // 亮核推向纯白，边缘保留本色 —— 闪光感的关键
                vec3 col = mix(vColor, vec3(1.0), pow(core, 4.0) * 0.55);
                gl_FragColor = vec4(col * (0.55 + core * 0.9), a * 0.20 * uAlpha);
            }
        `;

        class TreeField {
            constructor(count) {
                this.count = count;
                const H = CONFIG.particles.treeHeight;
                const R = CONFIG.particles.treeRadius;
                const y0 = -H / 2;

                const pos = new Float32Array(count * 3);
                const sca = new Float32Array(count * 3);
                const col = new Float32Array(count * 3);
                const siz = new Float32Array(count);
                const pha = new Float32Array(count);
                const dly = new Float32Array(count);

                // 粒子配色集中在顶部 THEME.particle，换主题只改那一处
                const PAL = THEME.particle;
                // 兼容原有 pickColor 里的 violet 字段
                PAL.violet = PAL.accent;

                const pickColor = (nearSurface) => {
                    const r = Math.random();
                    if (nearSurface) {
                        if (r < 0.28) return PAL.mid;
                        if (r < 0.50) return PAL.pine;
                        if (r < 0.66) return PAL.warm;
                        if (r < 0.84) return PAL.gold;
                        if (r < 0.915) return PAL.glow;
                        if (r < 0.972) return PAL.violet;
                        return PAL.rose;
                    }
                    if (r < 0.45) return PAL.deep;
                    if (r < 0.85) return PAL.pine;
                    return PAL.mid;
                };

                for (let i = 0; i < count; i++) {
                    // t: 0 底 → 1 顶；指数 >1 让底部更密（底部宽，需要更多点才撑得住）
                    const t = Math.pow(Math.random(), 1.22);
                    const y = y0 + t * H;

                    let rMax = R * Math.pow(1 - t, 0.94);
                    if (rMax < 1.15) rMax = 1.15;

                    // 分层的"裙边"：每一层半径向下收，层与层之间重置 —— 冷杉的分枝轮廓
                    const TIERS = 7;
                    const tp = (t * TIERS) % 1;
                    const tierScale = (1 - 0.34 * tp) * (1 + 0.035 * (Math.random() - 0.5));
                    rMax *= tierScale;

                    // 表面偏置：大量点贴近轮廓立形，同时保留内部体积，避免"空心壳"
                    const shellF = 0.34 + 0.66 * Math.pow(Math.random(), 0.52);
                    const nearSurface = shellF > 0.70;

                    // 枝条簇：沿径向甩出、同时略微下垂，制造针叶丛的毛边
                    const frond = Math.pow(Math.random(), 2.6) * (nearSurface ? 1.9 : 0.7);

                    const r = rMax * shellF + frond;
                    const a = Math.random() * Math.PI * 2;

                    pos[i*3]   = Math.cos(a) * r;
                    pos[i*3+1] = y - frond * 0.62 + (Math.random() - 0.5) * 0.22;
                    pos[i*3+2] = Math.sin(a) * r;

                    // 散开目标：中心密、边缘疏的松散星云
                    const rr = 7 + Math.pow(Math.random(), 1.55) * 21;
                    const th = Math.random() * Math.PI * 2;
                    const ph = Math.acos(2 * Math.random() - 1);
                    sca[i*3]   = rr * Math.sin(ph) * Math.cos(th);
                    sca[i*3+1] = rr * Math.cos(ph) * 0.74 + 2;
                    sca[i*3+2] = rr * Math.sin(ph) * Math.sin(th);

                    // 尺寸：细碎光点为主，极少数是大颗闪光
                    let s;
                    if (nearSurface) s = 2.0 + Math.random() * 2.0;
                    else s = 1.0 + Math.random() * 0.9;
                    let c;
                    if (Math.random() < 0.009) {
                        s = 3.6 + Math.random() * 2.8;
                        c = Math.random() < 0.6 ? PAL.warm : PAL.gold;
                    } else {
                        c = pickColor(nearSurface);
                    }
                    // 朱红挂饰：给足体积，从金色里"跳"出来
                    if (c === PAL.violet) s = 2.6 + Math.random() * 1.8;
                    else if (c === PAL.rose) s = 2.0 + Math.random() * 1.2;
                    siz[i] = s;

                    const c3 = new THREE.Color(c);
                    col[i*3] = c3.r; col[i*3+1] = c3.g; col[i*3+2] = c3.b;

                    pha[i] = Math.random();
                    dly[i] = Math.random() * 0.5;
                }

                const geo = new THREE.BufferGeometry();
                geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
                geo.setAttribute('aPosScatter', new THREE.BufferAttribute(sca, 3));
                geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
                geo.setAttribute('aSize', new THREE.BufferAttribute(siz, 1));
                geo.setAttribute('aPhase', new THREE.BufferAttribute(pha, 1));
                geo.setAttribute('aDelay', new THREE.BufferAttribute(dly, 1));
                geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 60);

                const mat = new THREE.ShaderMaterial({
                    uniforms: TREE_UNIFORMS,
                    vertexShader: TREE_VERT,
                    fragmentShader: TREE_FRAG,
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    depthTest: true
                });

                this.points = new THREE.Points(geo, mat);
                this.points.frustumCulled = false;
            }
            setMorph(target, dt) {
                const cur = TREE_UNIFORMS.uMorph.value;
                TREE_UNIFORMS.uMorph.value += (target - cur) * Math.min(1, 1.9 * dt);
            }
        }

        // ---------- 顶端五角星 ----------
        function starShape(outer, inner) {
            const shape = new THREE.Shape();
            const spikes = 5;
            for (let i = 0; i < spikes * 2; i++) {
                const rad = (i % 2 === 0) ? outer : inner;
                // 起点放在 +π/2（正上方），第一个尖角朝上，得到正立五角星
                const ang = Math.PI / 2 + (i * Math.PI) / spikes;
                const x = Math.cos(ang) * rad;
                const y = Math.sin(ang) * rad;
                if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
            }
            shape.closePath();
            return shape;
        }

        function createTopStar(y) {
            const geo = new THREE.ExtrudeGeometry(starShape(2.45, 0.96), {
                depth: 0.22, bevelEnabled: false
            });
            geo.center();
            const mat = new THREE.MeshBasicMaterial({ color: THEME.star, fog: false, transparent: true, opacity: 1 });
            const star = new THREE.Mesh(geo, mat);
            star.position.set(0, y, 0);
            mainGroup.add(star);

            // 双层光晕
            const halo1 = new THREE.Sprite(new THREE.SpriteMaterial({
                map: GLOW_TEX, color: THEME.starHalo, transparent: true, opacity: 0.16,
                blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false
            }));
            halo1.position.copy(star.position);
            halo1.scale.set(5.0, 5.0, 1);
            mainGroup.add(halo1);

            const halo2 = new THREE.Sprite(new THREE.SpriteMaterial({
                map: GLOW_TEX, color: THEME.starHalo2, transparent: true, opacity: 0.20,
                blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false
            }));
            halo2.position.copy(star.position);
            halo2.scale.set(2.9, 2.9, 1);
            mainGroup.add(halo2);

            // 给照片补一点来自星星的暖光
            const starLight = new THREE.PointLight(0xffc070, 300, 90, 2);
            starLight.position.copy(star.position);
            mainGroup.add(starLight);

            starSprite = { halo1, halo2, star, light: starLight };
        }

        // ---------- 立体挂饰：朱红 / 赤金小球，撑起"富贵"的分量 ----------
        function createBaubles() {
            const H = CONFIG.particles.treeHeight;
            const R = CONFIG.particles.treeRadius;
            const y0 = -H / 2;
            const geo = new THREE.SphereGeometry(1, 16, 12);

            const matRed = new THREE.MeshStandardMaterial({
                color: THEME.baubleRed, metalness: 0.92, roughness: 0.12,
                emissive: 0x2a0204, emissiveIntensity: 0.35,
                transparent: true, opacity: 1, envMapIntensity: 1.6
            });
            const matGold = new THREE.MeshStandardMaterial({
                color: THEME.baubleGold, metalness: 1.0, roughness: 0.10,
                emissive: 0x241600, emissiveIntensity: 0.35,
                transparent: true, opacity: 1, envMapIntensity: 2.0
            });
            baubleMats = [matRed, matGold];

            baubleGroup = new THREE.Group();
            const N = IS_MOBILE ? 46 : 72;
            for (let i = 0; i < N; i++) {
                const t = Math.pow(Math.random(), 0.92);
                const y = y0 + t * H;
                const tierScale = 1 - 0.34 * ((t * 7) % 1);
                let rMax = R * Math.pow(1 - t, 0.94) * tierScale;
                if (rMax < 0.9) rMax = 0.9;
                const a = Math.random() * Math.PI * 2;
                const r = rMax * (0.88 + Math.random() * 0.12);

                const m = new THREE.Mesh(geo, Math.random() < 0.60 ? matRed : matGold);
                const sc = (IS_MOBILE ? 0.17 : 0.20) + Math.random() * 0.14;
                m.scale.setScalar(sc);
                m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
                m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
                baubleGroup.add(m);
            }
            mainGroup.add(baubleGroup);
        }

        // ---------- 缠绕的螺旋灯带 ----------
        function createRibbon() {
            const H = CONFIG.particles.treeHeight;
            const R = CONFIG.particles.treeRadius;
            const y0 = -H / 2;
            const turns = 4.6;
            const N = 700;

            const pts = [];
            for (let i = 0; i < N; i++) {
                const t = 0.05 + (i / (N - 1)) * 0.89;
                const y = y0 + t * H;
                const rM = R * Math.pow(1 - t, 0.94) * 0.73;
                const a = (t - 0.05) * turns * Math.PI * 2;
                pts.push(new THREE.Vector3(Math.cos(a) * rM, y, Math.sin(a) * rM));
            }
            const curve = new THREE.CatmullRomCurve3(pts);

            // 灯带本体：细管，加色发光
            const tubeGeo = new THREE.TubeGeometry(curve, 640, 0.034, 6, false);
            const tubeMat = new THREE.MeshBasicMaterial({
                color: THEME.ribbon, transparent: true, opacity: 0.27,
                blending: THREE.AdditiveBlending, depthWrite: false, fog: false
            });
            ribbonTube = new THREE.Mesh(tubeGeo, tubeMat);
            mainGroup.add(ribbonTube);

            // 灯珠：沿曲线的暖白小光点
            const dots = 460;
            const dpos = new Float32Array(dots * 3);
            for (let i = 0; i < dots; i++) {
                const p = curve.getPoint(i / (dots - 1));
                dpos[i*3] = p.x; dpos[i*3+1] = p.y; dpos[i*3+2] = p.z;
            }
            const dGeo = new THREE.BufferGeometry();
            dGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
            const dMat = new THREE.PointsMaterial({
                size: 0.30, map: GLOW_TEX, color: 0xffe6a8,
                transparent: true, opacity: 0.60,
                blending: THREE.AdditiveBlending, depthWrite: false, fog: false
            });
            const dotPoints = new THREE.Points(dGeo, dMat);
            dotPoints.frustumCulled = false;
            ribbonDots = dotPoints;
            mainGroup.add(dotPoints);
        }

        // ---------- 地面光池 ----------
        function createGround() {
            const H = CONFIG.particles.treeHeight;
            const tex = makeRadialTexture(256, [
                [0.00, 'rgba(255,208,132,0.92)'],
                [0.26, 'rgba(255,160,64,0.38)'],
                [0.55, 'rgba(200,90,40,0.12)'],
                [1.00, 'rgba(0,0,0,0)']
            ]);
            const plane = new THREE.Mesh(
                new THREE.PlaneGeometry(46, 46),
                new THREE.MeshBasicMaterial({
                    map: tex, transparent: true, opacity: 0.26,
                    blending: THREE.AdditiveBlending, depthWrite: false, fog: false
                })
            );
            plane.rotation.x = -Math.PI / 2;
            plane.position.y = -H / 2 - 2.2;
            scene.add(plane);

            // 再叠一层更紧、更亮的核心
            const core = new THREE.Mesh(
                new THREE.PlaneGeometry(17, 17),
                new THREE.MeshBasicMaterial({
                    map: tex, transparent: true, opacity: 0.11,
                    blending: THREE.AdditiveBlending, depthWrite: false, fog: false
                })
            );
            core.rotation.x = -Math.PI / 2;
            core.position.y = -H / 2 - 2.1;
            scene.add(core);
        }

        // ---------- 缓缓飘落的梦尘 ----------
        function createSnow() {
            const n = CONFIG.snow.count;
            const geo = new THREE.BufferGeometry();
            const pos = []; const vel = [];
            for (let i = 0; i < n; i++) {
                pos.push((Math.random() - 0.5) * 90, (Math.random() - 0.5) * 90 + 8, (Math.random() - 0.5) * 90);
                vel.push((Math.random() - 0.5) * 0.5, -(Math.random() * 0.5 + 0.4) * CONFIG.snow.speed, (Math.random() - 0.5) * 0.5);
            }
            geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
            geo.userData = { vel: vel };
            const mat = new THREE.PointsMaterial({
                size: 0.38, map: GLOW_TEX, color: 0xffeec2,
                transparent: true, opacity: 0.32,
                blending: THREE.AdditiveBlending, depthWrite: false, fog: false
            });
            snowSystem = new THREE.Points(geo, mat);
            snowSystem.frustumCulled = false;
            scene.add(snowSystem);
        }

        // 取景自适应：竖屏（手机）时按宽度把相机往后拉，避免树被裁掉两边
        function fitCamera() {
            const vFov = THREE.MathUtils.degToRad(camera.fov);
            const aspect = window.innerWidth / window.innerHeight;
            const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
            const H = CONFIG.particles.treeHeight + 10;
            const W = CONFIG.particles.treeRadius * 2 + 7;
            const dH = (H / 2) / Math.tan(vFov / 2);
            const dW = (W / 2) / Math.tan(hFov / 2);
            camera.position.z = Math.max(50, dH, dW);
        }

        // ---------- 初始化 ----------
        function initThree() {
            const container = document.getElementById('canvas-container');
            scene = new THREE.Scene();
            scene.background = makeSkyTexture();
            scene.fog = new THREE.FogExp2(0x05070f, 0.0045);

            camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 1200);
            camera.position.set(0, 2, CONFIG.camera.z);
            fitCamera();

            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY[currentQuality].pixelRatio));
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.06;
            container.appendChild(renderer.domElement);
            renderer.domElement.addEventListener('webglcontextlost', function (e) {
                e.preventDefault();
                showFatal(new Error('WebGL 上下文丢失，请刷新页面重试'));
            });

            mainGroup = new THREE.Group();
            mainGroup.position.y = -1.5;
            scene.add(mainGroup);

            const renderScene = new RenderPass(scene, camera);
            bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.0, 0.72, 0.0);
            bloomPass.threshold = 0.50;
            bloomPass.strength = QUALITY[currentQuality].bloom;
            bloomPass.radius = QUALITY[currentQuality].radius;
            composer = new EffectComposer(renderer);
            composer.addPass(renderScene);
            composer.addPass(bloomPass);
            composer.addPass(new OutputPass());

            // 光：粒子是自发光的，这里主要照顾照片（Standard 材质）
            scene.add(new THREE.AmbientLight(0xffffff, 1.15));
            const keyWarm = new THREE.SpotLight(0xffd0a0, 900);
            keyWarm.position.set(26, 34, 38);
            keyWarm.angle = 0.6; keyWarm.penumbra = 0.7;
            scene.add(keyWarm);
            const rimCool = new THREE.SpotLight(0x88a8ff, 420);
            rimCool.position.set(-30, 18, -28);
            scene.add(rimCool);
        }

        function createSceneContent() {
            const pmremGenerator = new THREE.PMREMGenerator(renderer);
            scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

            createStarfield();
            createNebula();
            createGround();

            treeField = new TreeField(CONFIG.particles.count);
            mainGroup.add(treeField.points);

            // 树心透出的暖光：让整棵树"从里面亮起来"，而不是只有表皮在闪
            const innerGlow = new THREE.Sprite(new THREE.SpriteMaterial({
                map: GLOW_TEX, color: THEME.innerGlow, transparent: true, opacity: 0.09,
                blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false
            }));
            innerGlow.position.set(0, -2.0, -2.5);
            innerGlow.scale.set(19, 24, 1);
            mainGroup.add(innerGlow);
            innerGlowSprite = innerGlow;

            const innerGlowCool = new THREE.Sprite(new THREE.SpriteMaterial({
                map: GLOW_TEX, color: THEME.innerGlow2, transparent: true, opacity: 0.07,
                blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false
            }));
            innerGlowCool.position.set(0, -2.0, -3.0);
            innerGlowCool.scale.set(30, 30, 1);
            mainGroup.add(innerGlowCool);
            innerGlowSprite2 = innerGlowCool;

            // 调试用：?mo=scatter 直接以散开态起手
            if (new URLSearchParams(location.search).get('mo') === 'scatter') {
                STATE.mode = 'SCATTER';
                TREE_UNIFORMS.uMorph.value = 1;
            }

            createRibbon();
            createBaubles();
            createTopStar(CONFIG.particles.treeHeight / 2 + 0.62);
            createSnow();

            // 预置照片：来自 content.js，访客打开就能看到主人提前放好的记忆
            if (DEFAULT_PHOTOS.length && window.addPhotosToRunningScene) {
                window.addPhotosToRunningScene(DEFAULT_PHOTOS);
            }
        }

        // ---------- 照片 ----------
        function addPhotoParticle(src, aspect) {
            const tex = new THREE.TextureLoader().load(src);
            tex.colorSpace = THREE.SRGBColorSpace;
            const baseH = 1.25;
            const baseW = baseH * Math.min(aspect, 2.2);
            const frameGeo = new THREE.BoxGeometry(baseW + 0.16, baseH + 0.16, 0.05);
            const frameMat = new THREE.MeshStandardMaterial({
                color: THEME.photoFrame, metalness: 1.0, roughness: 0.18, envMapIntensity: 2.2,
                emissive: 0x3a2600, emissiveIntensity: 0.6
            });
            const frame = new THREE.Mesh(frameGeo, frameMat);
            const photoGeo = new THREE.PlaneGeometry(baseW, baseH);
            const photoMat = new THREE.MeshBasicMaterial({ map: tex, fog: false });
            const photo = new THREE.Mesh(photoGeo, photoMat);
            photo.position.z = 0.03;
            const group = new THREE.Group();
            group.add(frame);
            group.add(photo);
            group.rotation.set(Math.random()*6, Math.random()*6, Math.random()*6);
            mainGroup.add(group);
            particleSystem.push(new Particle(group, 'PHOTO', false));
            photoGroups.push(group);
        }

        class Particle {
            constructor(mesh, type, isDust) {
                this.mesh = mesh;
                this.type = type;
                this.baseScale = mesh.scale.x;
                this.posTree = new THREE.Vector3();
                this.posScatter = new THREE.Vector3();
                this.posExit = new THREE.Vector3();   // FOCUS 下非焦点照片的退场位（限幅，留在视野内）

                const h = CONFIG.particles.treeHeight;
                let t = Math.pow(Math.random(), 1.5);
                const y = (t * h) - h/2;
                let rMax = CONFIG.particles.treeRadius * (1.0 - t);
                if (rMax < 0.5) rMax = 0.5;
                const r = rMax * (0.2 + 0.8 * Math.sqrt(Math.random()));
                const angle = t * 60 * Math.PI + Math.random() * Math.PI * 2;
                this.posTree.set(Math.cos(angle)*r, y, Math.sin(angle)*r);

                let rScatter = 10 + Math.random() * 15;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                // 照片是大尺寸 mesh（散开时放大 2.5 倍），Y 必须限幅并居中，
                // 否则旧公式 r*sin(phi)*sin(theta) 可到 ±25，照片会沉到屏幕下边界外。
                // X/Z 用标准球面水平分布；Z 限幅避免贴到镜头前被放大到出界。
                const scatterX = rScatter * Math.sin(phi) * Math.cos(theta);
                // 树顶星星在 local y≈12.1，光晕下沿约 9.7；上限压到 6 避免照片顶到星星
                const scatterY = THREE.MathUtils.clamp(rScatter * Math.cos(phi) * 0.38 + 1.5, -7, 6);
                const scatterZ = THREE.MathUtils.clamp(rScatter * Math.sin(phi) * Math.sin(theta), -18, 12);
                this.posScatter.set(scatterX, scatterY, scatterZ);

                // 退场位：点开某张照片时，其余照片退到画面两侧/后方，Y 同样限幅居中，
                // 且不挡住中央焦点照片（X 至少离中轴 6，Z 往后推）。
                const exitSide = Math.random() < 0.5 ? -1 : 1;
                const exitX = exitSide * (6 + Math.random() * 9);
                const exitY = THREE.MathUtils.clamp(rScatter * Math.cos(phi) * 0.32 + 1.5, -6, 6);
                const exitZ = THREE.MathUtils.clamp(-6 - Math.random() * 8, -16, -4);
                this.posExit.set(exitX, exitY, exitZ);
                // 散开时照片平滑趋近一个固定朝向；不再逐帧累加自转，
                // 避免「+= 自转」与「*=0.9 衰减」互相拉扯、随帧率波动而抖动
                this.scatterRot = new THREE.Euler(
                    (Math.random() - 0.5) * 0.9,
                    (Math.random() - 0.5) * 0.9,
                    (Math.random() - 0.5) * 0.5
                );
            }

            update(dt, mode, focusTargetMesh) {
                let target = this.posTree;
                let s = this.baseScale;

                if (mode === 'SCATTER') {
                    target = this.posScatter;
                    // 平滑趋近固定朝向，随树体整体流动但自身不再抖动
                    const k = Math.min(1, 2.2 * dt);
                    this.mesh.rotation.x += (this.scatterRot.x - this.mesh.rotation.x) * k;
                    this.mesh.rotation.y += (this.scatterRot.y - this.mesh.rotation.y) * k;
                    this.mesh.rotation.z += (this.scatterRot.z - this.mesh.rotation.z) * k;
                    s = this.baseScale * 2.5;
                } else if (mode === 'FOCUS') {
                    if (this.mesh === focusTargetMesh) {
                        const desiredWorldPos = new THREE.Vector3(0, 2, 35);
                        const invMatrix = new THREE.Matrix4().copy(mainGroup.matrixWorld).invert();
                        target = desiredWorldPos.applyMatrix4(invMatrix);
                        this.mesh.lookAt(camera.position);
                        s = 4.5;
                    } else {
                        target = this.posExit;   // 退到两侧限幅位置，不再用可出界的 posScatter
                        s = this.baseScale * 1.6;
                    }
                } else {
                    this.mesh.rotation.x *= 0.95;
                    this.mesh.rotation.z *= 0.95;
                }

                this.mesh.position.lerp(target, 2.5 * dt);
                this.mesh.scale.lerp(new THREE.Vector3(s, s, s), 4.0 * dt);
            }
        }

        // ---------- 状态机 ----------
        function changeState(newState) {
            if (STATE.mode === newState) return;
            if (newState === 'SCATTER') STATE.hasExpandedOnce = true;
            if (newState === 'TREE' && STATE.mode === 'SCATTER' && STATE.hasExpandedOnce) {
                triggerChapter3Fireworks();
            }
            STATE.mode = newState;
            STATE.focusTarget = null;
        }

        function setupInteraction() {
            window.addEventListener('resize', () => {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                fitCamera();
                renderer.setSize(window.innerWidth, window.innerHeight);
                composer.setSize(window.innerWidth, window.innerHeight);
                TREE_UNIFORMS.uPixelRatio.value = Math.min(window.devicePixelRatio, IS_MOBILE ? 1.6 : 2);
                resizeFireworks();
            });

            const onClick = (event) => {
                if (!STATE.interactionEnabled) return;
                // 点击界面控件（照片切换条、音乐按钮等）时不要改变场景状态，
                // 否则在 FOCUS 下点“上一张/下一张”会被这里先切成 SCATTER。
                if (event.target && event.target.closest &&
                    event.target.closest('#photo-controls, #music-toggle, #back-menu, button, a, input, textarea, select')) return;

                mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
                mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
                raycaster.setFromCamera(mouse, camera);

                if (STATE.mode === 'TREE') {
                    changeState('SCATTER');
                } else if (STATE.mode === 'SCATTER') {
                    const intersects = raycaster.intersectObjects(photoGroups, true);
                    if (intersects.length > 0) {
                        let obj = intersects[0].object;
                        while (obj.parent && obj.parent !== mainGroup) obj = obj.parent;
                        const p = particleSystem.find(p => p.mesh === obj);
                        if (p) {
                            STATE.mode = 'FOCUS';
                            STATE.focusTarget = p.mesh;
                            const photos = particleSystem.filter(pt => pt.type === 'PHOTO');
                            STATE.photoIndex = photos.indexOf(p);
                        }
                    } else {
                        changeState('TREE');
                    }
                } else if (STATE.mode === 'FOCUS') {
                    changeState('SCATTER');
                }
            };
            window.addEventListener('mousedown', onClick);
            window.addEventListener('touchstart', (e) => {
                e.clientX = e.touches[0].clientX; e.clientY = e.touches[0].clientY; onClick(e);
            }, { passive: false });
        }

        // ---------- 手势诊断面板 ----------
        const DIAG = { hand: false, ext: 0, pinch: '—', model: '加载中', err: '', frames: 0 };
        window.__diagStart = performance.now();
        window.__diag = DIAG;
        let diagVisible = true;
        let diagEl = null, lastDiagAt = 0;
        function updateDiag(force) {
            if (!diagEl) diagEl = document.getElementById('diag');
            const el = diagEl;
            if (!el) return;
            // 面板文本降频刷新，避免每帧写 DOM 拖慢画面；按键切换时强制刷新
            const now = performance.now();
            if (!force && now - lastDiagAt < 200) return;
            lastDiagAt = now;
            if (!diagVisible) { el.style.display = 'none'; return; }
            el.style.display = 'block';
            const camState = (isCameraReady && video && video.readyState >= 2)
                ? ('已连接 ' + video.videoWidth + '×' + video.videoHeight)
                : (isCameraReady ? '连接中…' : '未授权 / 不可用');
            // fps 从首帧开始算，避免把模型加载等待时间算进去
            if (DIAG.frames > 0 && !DIAG._fpsT0) { DIAG._fpsT0 = now; DIAG._fpsF0 = DIAG.frames; }
            const span = (DIAG.frames > (DIAG._fpsF0 || 0) && DIAG._fpsT0)
                ? (now - DIAG._fpsT0) / 1000 : 0;
            const fps = span > 0 ? ((DIAG.frames - (DIAG._fpsF0 || 0)) / span).toFixed(0) : '—';
            el.textContent =
                '摄像头　　' + camState + '\n' +
                '识别模型　' + DIAG.model + '\n' +
                '识别帧数　' + DIAG.frames + '（约 ' + fps + ' fps）\n' +
                '检测到手　' + (DIAG.hand ? '是' : '否') + '\n' +
                '伸直手指　' + DIAG.ext + ' 根\n' +
                '捏合比　　' + DIAG.pinch + '\n' +
                '当前状态　' + STATE.mode +
                (DIAG.err ? '\n错误　　　' + DIAG.err : '');
        }
        document.addEventListener('keydown', function (e) {
            if (e.key && e.key.toLowerCase() === 'd') { diagVisible = !diagVisible; updateDiag(true); }
        });

        window.initMediaPipeModule = async function (existingStream) {
            // 手势库按需加载：万一它加载失败，圣诞树照常渲染，只是没有手势
            let FilesetResolver, HandLandmarker;
            try {
                const MP = await import('../vendor/mediapipe/vision_bundle.mjs');
                FilesetResolver = MP.FilesetResolver;
                HandLandmarker = MP.HandLandmarker;
            } catch (e) {
                DIAG.model = '手势库加载失败（不影响观赏）';
                DIAG.err = String(e && e.message ? e.message : e);
                updateDiag();
                return;
            }
            video = document.getElementById('webcam');
            // 不再把摄像头画面绘制到预览画布：只读取视频帧做手势识别。

            video.srcObject = existingStream;
            video.muted = true;
            video.play().catch(function () {});
            video.addEventListener("loadeddata", startPredict);
            if (video.readyState >= 2) startPredict();

            try {
                DIAG.model = '加载中…'; updateDiag();
                const vision = await FilesetResolver.forVisionTasks("./vendor/mediapipe/wasm");
                const makeOpts = function (delegate) {
                    return {
                        baseOptions: { modelAssetPath: './vendor/hand_landmarker.task', delegate: delegate },
                        runningMode: "VIDEO", numHands: 1
                    };
                };
                try {
                    handLandmarker = await HandLandmarker.createFromOptions(vision, makeOpts("GPU"));
                    DIAG.model = 'GPU 就绪';
                } catch (gpuErr) {
                    console.warn("GPU delegate failed, retry with CPU:", gpuErr);
                    handLandmarker = await HandLandmarker.createFromOptions(vision, makeOpts("CPU"));
                    DIAG.model = 'CPU 就绪（GPU 不可用）';
                }
                updateDiag();
            } catch (initErr) {
                DIAG.model = '加载失败';
                DIAG.err = String((initErr && initErr.message) ? initErr.message : initErr);
                console.error("MediaPipe init failed:", initErr);
                updateDiag();
            }
        };

        let lastVideoTime = -1;
        let predictRunning = false;
        let candAction = null, candCount = 0;
        // 手势识别降频：约 15fps 足够识别，避免每帧同步 detectForVideo 拖卡画面。
        // 判定所需帧数同步减半，保持响应速度不变。
        const PREDICT_INTERVAL = 66; // ms
        let lastPredictAt = 0;
        const STABLE_FRAMES = 3;

        function startPredict() {
            if (predictRunning) return;
            predictRunning = true;
            predictWebcam();
        }

        // 掌宽归一：手离镜头远近不影响判定
        function classifyGesture(lm) {
            const d = function (a, b) { return Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y); };
            const palm = Math.max(d(0, 9), 1e-6);
            let extended = 0;
            [[8, 6], [12, 10], [16, 14], [20, 18]].forEach(function (pair) {
                if (d(pair[0], 0) > d(pair[1], 0) * 1.22) extended++;
            });
            const indexOpen = d(8, 0) > d(5, 0) * 1.10;
            return { extended: extended, palm: palm, pinch: d(4, 8) / palm, indexOpen: indexOpen };
        }

        function decideAction(g) {
            if (STATE.mode === 'FOCUS') return (g.pinch > 0.55) ? 'SCATTER' : null;
            const hasPhoto = particleSystem.some(function (p) { return p.type === 'PHOTO'; });
            if (g.pinch < 0.30 && g.indexOpen) return hasPhoto ? 'FOCUS' : null;
            if (g.extended >= 4) return 'SCATTER';
            if (g.extended <= 1) return 'TREE';
            return null;
        }

        async function predictWebcam() {
            if (document.hidden) { requestAnimationFrame(predictWebcam); return; }
            try {
                const now = performance.now();
                if (video && video.readyState >= 2 && video.currentTime !== lastVideoTime &&
                    (now - lastPredictAt) >= PREDICT_INTERVAL) {
                    lastVideoTime = video.currentTime;
                    lastPredictAt = now;
                    if (handLandmarker) {
                        const result = handLandmarker.detectForVideo(video, performance.now());
                        const hits = (result && result.landmarks) ? result.landmarks : [];
                        if (hits.length > 0) {
                            const lm = hits[0];
                            const g = classifyGesture(lm);
                            DIAG.hand = true; DIAG.ext = g.extended; DIAG.pinch = g.pinch.toFixed(2);
                            // 手势坐标做指数平滑：landmark 逐帧噪声直接驱动树体旋转，
                            // 会让挂在树上的照片跟着晃。首次检测到手时直接吸附，避免缓慢漂移。
                            const wasDetected = STATE.hand.detected;
                            STATE.hand.detected = true;
                            const rawX = (lm[9].x - 0.5) * 2;
                            const rawY = (lm[9].y - 0.5) * 2;
                            if (wasDetected) {
                                STATE.hand.x += (rawX - STATE.hand.x) * 0.35;
                                STATE.hand.y += (rawY - STATE.hand.y) * 0.35;
                            } else {
                                STATE.hand.x = rawX;
                                STATE.hand.y = rawY;
                            }

                            if (STATE.interactionEnabled) {
                                const act = decideAction(g);
                                if (act && act === candAction) { candCount++; }
                                else { candAction = act; candCount = act ? 1 : 0; }
                                const need = (act === 'FOCUS') ? 1 : STABLE_FRAMES;
                                if (act && candCount >= need) {
                                    if (act === 'FOCUS') {
                                        const photos = particleSystem.filter(p => p.type === 'PHOTO');
                                        if (photos.length > 0) {
                                            STATE.mode = 'FOCUS';
                                            STATE.photoIndex = (STATE.photoIndex + 1) % photos.length;
                                            STATE.focusTarget = photos[STATE.photoIndex].mesh;
                                        }
                                    } else {
                                        changeState(act);
                                    }
                                    candAction = null; candCount = 0;
                                }
                            }
                        } else {
                            DIAG.hand = false;
                            STATE.hand.detected = false;
                            candAction = null; candCount = 0;
                        }
                    }
                }
            } catch (err) {
                DIAG.err = String((err && err.message) ? err.message : err);
            } finally {
                DIAG.frames++;
                updateDiag();
                requestAnimationFrame(predictWebcam);
            }
        }

        // ---------- 主循环 ----------
        function animate() {
            requestAnimationFrame(animate);
            const dt = Math.min(clock.getDelta(), 0.05);
            const t = clock.elapsedTime;
            if (document.hidden) return; // 切到后台就停渲染，省电

            TREE_UNIFORMS.uTime.value = t;

            // 树：TREE 聚拢，SCATTER / FOCUS 散开
            if (treeField) treeField.setMorph(STATE.mode === 'TREE' ? 0 : 1, dt);
            const k = TREE_UNIFORMS.uMorph.value;   // 0 = 树，1 = 全散
            const solid = 1 - k;                    // 装饰件（星、灯带、内光）的存留度
            TREE_UNIFORMS.uAlpha.value = 1 - 0.06 * k;

            // 音乐低频能量：让树随音乐呼吸
            if (window.audioAnalyser && window.audioData) {
                window.audioAnalyser.getByteFrequencyData(window.audioData);
                let sum = 0;
                for (let i = 1; i < 12; i++) sum += window.audioData[i];
                audioEnergy = (sum / 11) / 255;
            } else {
                audioEnergy = 0;
            }

            // 照片放大查看时关掉泛光并轻微降曝光，避免高光泛白、画面过曝。
            // 非放大状态叠加音乐能量，树会随背景音乐轻轻呼吸。
            const inPhotoFocus = STATE.mode === 'FOCUS';
            const tune = Math.min(1, dt * 6);
            const q = QUALITY[currentQuality];
            const musicBoost = inPhotoFocus ? 0 : audioEnergy * 0.35;
            if (bloomPass) {
                bloomPass.strength = THREE.MathUtils.lerp(
                    bloomPass.strength, inPhotoFocus ? 0.0 : q.bloom + musicBoost, tune
                );
                bloomPass.threshold = THREE.MathUtils.lerp(bloomPass.threshold, inPhotoFocus ? 0.98 : 0.50, tune);
                bloomPass.radius = THREE.MathUtils.lerp(
                    bloomPass.radius, inPhotoFocus ? 0.2 : q.radius + musicBoost * 0.3, tune
                );
            }
            renderer.toneMappingExposure = THREE.MathUtils.lerp(
                renderer.toneMappingExposure, inPhotoFocus ? 0.94 : 1.06, tune
            );

            // 放大照片时显示控制条（缓存 DOM 引用）
            if (!photoControlsEl) photoControlsEl = document.getElementById('photo-controls');
            if (photoControlsEl) photoControlsEl.style.display = inPhotoFocus ? 'flex' : 'none';

            if (ribbonTube) ribbonTube.material.opacity = 0.20 * solid;
            if (ribbonDots) ribbonDots.material.opacity = 0.60 * solid;
            if (innerGlowSprite) innerGlowSprite.material.opacity = (0.10 + audioEnergy * 0.06) * solid;
            if (innerGlowSprite2) innerGlowSprite2.material.opacity = (0.07 + audioEnergy * 0.04) * solid;
            if (baubleGroup) {
                baubleMats[0].opacity = solid;
                baubleMats[1].opacity = solid;
                baubleGroup.visible = solid > 0.03;
            }

            // 烟花
            fwCtx.clearRect(0, 0, fwWidth, fwHeight);
            fwCtx.globalCompositeOperation = 'lighter';
            let sIdx = smokes.length; while (sIdx--) { if (!smokes[sIdx].update()) smokes.splice(sIdx, 1); else smokes[sIdx].draw(); }
            let pIdx = particles.length; while (pIdx--) { if (!particles[pIdx].update()) particles.splice(pIdx, 1); else particles[pIdx].draw(); }

            // 飘雪
            if (snowSystem) {
                const pos = snowSystem.geometry.attributes.position.array;
                const vel = snowSystem.geometry.userData.vel;
                for (let i = 0; i < CONFIG.snow.count; i++) {
                    pos[i*3+1] += vel[i*3+1] * dt * 4.2;
                    pos[i*3] += Math.sin(t * 0.5 + i) * 0.014;
                    if (pos[i*3+1] < -22) pos[i*3+1] = 42;
                }
                snowSystem.geometry.attributes.position.needsUpdate = true;
            }

            // 视角
            if (STATE.mode === 'SCATTER' && STATE.hand.detected) {
                const tx = STATE.hand.y * Math.PI * 0.25;
                const ty = STATE.hand.x * Math.PI * 0.9;
                STATE.rotation.x += (tx - STATE.rotation.x) * 3 * dt;
                STATE.rotation.y += (ty - STATE.rotation.y) * 3 * dt;
            } else {
                // 放大查看照片时冻结树体旋转，避免聚焦的照片被持续转动带着抖
                if (STATE.mode !== 'FOCUS') {
                    STATE.rotation.y += (STATE.mode === 'TREE' ? 0.26 : 0.10) * dt;
                }
                STATE.rotation.x *= 0.95;
            }
            mainGroup.rotation.x = STATE.rotation.x;
            mainGroup.rotation.y = STATE.rotation.y;
            // 照片在 FOCUS 下用 matrixWorld 逆矩阵定位并 lookAt 相机，
            // 必须在更新粒子前刷新本帧世界矩阵，否则读到上一帧矩阵会随旋转抖动。
            // updateWorldMatrix(true,false)：只更新父链与自身，不递归子对象，开销极小。
            mainGroup.updateWorldMatrix(true, false);

            // 相机极轻的呼吸，制造"镜头活着"的梦幻感
            camera.position.x = Math.sin(t * 0.17) * 0.7;
            camera.position.y = 2 + Math.sin(t * 0.23) * 0.38;

            // 星星呼吸（散开时一起化掉，否则会剩一颗星悬在空中很出戏）
            if (starSprite) {
                const pulse = 0.82 + 0.18 * Math.sin(t * 1.6);
                starSprite.halo1.material.opacity = (0.085 * pulse + 0.05) * solid;
                starSprite.halo2.material.opacity = (0.14 * pulse + 0.07) * solid;
                const hs = 4.9 + Math.sin(t * 1.6) * 0.45;
                starSprite.halo1.scale.set(hs, hs, 1);
                starSprite.star.rotation.y = Math.sin(t * 0.45) * 0.13;
                starSprite.star.rotation.z = Math.sin(t * 0.5) * 0.04;
                starSprite.star.material.opacity = Math.min(1, solid * 1.6);
                starSprite.star.visible = solid > 0.03;
                starSprite.halo1.visible = solid > 0.03;
                starSprite.halo2.visible = solid > 0.03;
                starSprite.light.intensity = 260 * solid;
            }

            particleSystem.forEach(p => p.update(dt, STATE.mode, STATE.focusTarget));
            composer.render();
        }
