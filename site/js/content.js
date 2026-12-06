/* ============================================================
 * 主人内容配置 —— 分享链接的唯一内容源
 * ------------------------------------------------------------
 * 这里的内容由「主人」提前做好，访客打开链接只能查看，不能修改。
 * 想改内容：改这个文件（或用 ?edit=1 编辑页导出后替换），
 * 然后重新发布，就会得到更新后的分享链接。
 *
 * 照片 / 音乐放在 site/vendor/ 下；也可以直接填 dataURL（编辑页导出的就是这种）。
 * ============================================================ */
window.XMAS_CONTENT = {
    // 树上和标题显示的主祝福语
    greeting: 'Merry Christmas',

    // 署名，显示在标题下方；留空则用默认文案
    owner: '',

    // 背景音乐（相对 site/ 的路径，或 dataURL）
    music: './vendor/audio/ambient.wav',

    // 预置照片：访客进来就能在树上看到、点开查看
    photos: [
        { src: './vendor/photos/memory-01.svg', aspect: 1.5 },
        { src: './vendor/photos/memory-02.svg', aspect: 0.8 },
        { src: './vendor/photos/memory-03.svg', aspect: 1.43 }
    ],

    // 默认画质：low / mid / high
    quality: 'high'
};
