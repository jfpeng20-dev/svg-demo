/* =========================================================
 * 视觉交互网页 Demo —— 12 个 SVG 卡通角色
 * 数据驱动配置 + 单一 mousemove 监听 + 瞳孔追踪
 *
 * 设计要点：
 *  - 所有角色用统一数据结构描述，扩展到 N 个只需加配置项
 *  - 单一 mousemove + requestAnimationFrame 节流，性能稳定
 *  - 点-圆判定，多个 zone 重叠时多个角色同时激活
 *  - 瞳孔偏移以 SVG 用户空间（viewBox 单位）计算，跨角色比例一致
 *  - eyeCenters 支持任意眼睛数量（独眼怪也能统一处理）
 * ========================================================= */
(function () {
  'use strict';

  /* =======================================================
   * 角色配置数据
   * 统一 viewBox = 0 0 140 160，所有 eyeCenters 用 viewBox 坐标
   * ======================================================= */
  const CHARACTERS = [
    {
      // 1. 吸血鬼（暗红眼）
      id: 'char-01', selector: '#char-01',
      position: { top: '6%',  left: '5%'  },
      size: { w: 150 },
      zone: { type: 'circle', r: 130 },
      eyeOffsetLimit: 6,
      defaultState: 'asleep',
      zIndex: 4,
      eyeCenters: {
        left:  { x: 56, y: 79 },
        right: { x: 84, y: 79 }
      }
    },
    {
      // 2. 骷髅（灰白荧光眼）
      id: 'char-02', selector: '#char-02',
      position: { top: '22%', left: '26%' },
      size: { w: 140 },
      zone: { type: 'circle', r: 120 },
      eyeOffsetLimit: 7,
      defaultState: 'asleep',
      zIndex: 6,
      eyeCenters: {
        left:  { x: 52, y: 69 },
        right: { x: 88, y: 69 }
      }
    },
    {
      // 3. 幽灵（淡绿荧光）
      id: 'char-03', selector: '#char-03',
      position: { top: '4%',  left: '50%' },
      size: { w: 130 },
      zone: { type: 'circle', r: 110 },
      eyeOffsetLimit: 6,
      defaultState: 'asleep',
      zIndex: 3,
      eyeCenters: {
        left:  { x: 52, y: 80 },
        right: { x: 88, y: 80 }
      }
    },
    {
      // 4. 巫师（紫荧光眼）
      id: 'char-04', selector: '#char-04',
      position: { top: '14%', left: '74%' },
      size: { w: 140 },
      zone: { type: 'circle', r: 120 },
      eyeOffsetLimit: 6,
      defaultState: 'asleep',
      zIndex: 5,
      eyeCenters: {
        left:  { x: 58, y: 82 },
        right: { x: 82, y: 82 }
      }
    },
    {
      // 5. 乌鸦（黄荧光眼）
      id: 'char-05', selector: '#char-05',
      position: { top: '42%', left: '12%' },
      size: { w: 150 },
      zone: { type: 'circle', r: 130 },
      eyeOffsetLimit: 4,
      defaultState: 'asleep',
      zIndex: 7,
      eyeCenters: {
        left:  { x: 58, y: 75 },
        right: { x: 82, y: 75 }
      }
    },
    {
      // 6. 蝙蝠（血红眼）
      id: 'char-06', selector: '#char-06',
      position: { top: '56%', left: '36%' },
      size: { w: 130 },
      zone: { type: 'circle', r: 115 },
      eyeOffsetLimit: 5,
      defaultState: 'asleep',
      zIndex: 8,
      eyeCenters: {
        left:  { x: 60, y: 83 },
        right: { x: 80, y: 83 }
      }
    },
    {
      // 7. 木乃伊（青绿荧光眼）
      id: 'char-07', selector: '#char-07',
      position: { top: '36%', left: '58%' },
      size: { w: 130 },
      zone: { type: 'circle', r: 110 },
      eyeOffsetLimit: 5,
      defaultState: 'asleep',
      zIndex: 6,
      eyeCenters: {
        left:  { x: 52, y: 81 },
        right: { x: 88, y: 81 }
      }
    },
    {
      // 8. 恶魔（亮红眼）
      id: 'char-08', selector: '#char-08',
      position: { top: '64%', left: '4%'  },
      size: { w: 150 },
      zone: { type: 'circle', r: 130 },
      eyeOffsetLimit: 6,
      defaultState: 'asleep',
      zIndex: 5,
      eyeCenters: {
        left:  { x: 52, y: 80 },
        right: { x: 88, y: 80 }
      }
    },
    {
      // 9. 僵尸（浑浊灰白眼）
      id: 'char-09', selector: '#char-09',
      position: { top: '72%', left: '30%' },
      size: { w: 140 },
      zone: { type: 'circle', r: 125 },
      eyeOffsetLimit: 7,
      defaultState: 'asleep',
      zIndex: 9,
      eyeCenters: {
        left:  { x: 52, y: 79 },
        right: { x: 88, y: 79 }
      }
    },
    {
      // 10. 蛛魔（八眼 · 荧光绿）—— 4 只眼：上排 2 小眼 + 主眼 2 只
      id: 'char-10', selector: '#char-10',
      position: { top: '50%', left: '82%' },
      size: { w: 140 },
      zone: { type: 'circle', r: 120 },
      eyeOffsetLimit: 3,
      defaultState: 'asleep',
      zIndex: 7,
      eyeCenters: {
        topL:  { x: 50, y: 55 },
        topR:  { x: 90, y: 55 },
        left:  { x: 56, y: 81 },
        right: { x: 84, y: 81 }
      }
    },
    {
      // 11. 死神（深红眼）
      id: 'char-11', selector: '#char-11',
      position: { top: '78%', left: '56%' },
      size: { w: 120 },
      zone: { type: 'circle', r: 100 },
      eyeOffsetLimit: 5,
      defaultState: 'asleep',
      zIndex: 8,
      eyeCenters: {
        left:  { x: 58, y: 84 },
        right: { x: 82, y: 84 }
      }
    },
    {
      // 12. 独眼邪灵（紫红独眼）
      id: 'char-12', selector: '#char-12',
      position: { top: '80%', left: '78%' },
      size: { w: 150 },
      zone: { type: 'circle', r: 130 },
      eyeOffsetLimit: 9,
      defaultState: 'asleep',
      zIndex: 10,
      eyeCenters: {
        single: { x: 70, y: 78 }
      }
    }
  ];

  /* SVG viewBox 统一为 140 × 160，用于屏幕坐标换算 */
  const VIEWBOX_W = 140;
  const VIEWBOX_H = 160;

  /* =======================================================
   * 动态判定半径配置
   *  - 每个角色的判定半径 = 该角色中心到视口中心的距离 + BUFFER
   *  - 边缘角色（距离远）半径自然更大，中间角色半径更小
   *  - 保证视口中心点必然落在所有 12 个判定圆内 → 同时激活全部
   *  - 同时设置 MIN_RADIUS，避免中心角色半径过小失去响应空间
   * ======================================================= */
  const ZONE_BUFFER = 60;     // 距中心距离之外的余量，确保中心点稳定在圆内
  const MIN_RADIUS  = 110;    // 最小半径，防止中心角色判定区过小

  /* =======================================================
   * 运行时实例缓存
   * ======================================================= */
  const instances = [];
  let debugZoneEls = [];

  function init() {
    CHARACTERS.forEach((config) => {
      const svg = document.querySelector(config.selector);
      if (!svg) {
        console.warn('[characters] 找不到 SVG:', config.selector);
        return;
      }

      // 应用散落布局位置、尺寸、层级
      svg.style.top = config.position.top;
      svg.style.left = config.position.left;
      svg.style.width = config.size.w + 'px';
      svg.style.height = (config.size.w * VIEWBOX_H / VIEWBOX_W) + 'px';
      svg.style.zIndex = config.zIndex;

      // 应用默认状态
      svg.classList.add(config.defaultState);

      // 缓存每只眼睛的瞳孔 DOM（key 与 eyeCenters 对应）
      const pupils = {};
      Object.keys(config.eyeCenters).forEach((key) => {
        const el = svg.querySelector('.pupil--' + key);
        if (el) pupils[key] = el;
      });

      instances.push({ config, svg, pupils, dynamicRadius: MIN_RADIUS });
    });

    // 首次计算动态半径
    computeRadii();

    // 调试层：可视化判定范围
    if (document.body.classList.contains('debug')) {
      renderDebugZones();
    }
  }

  /* =======================================================
   * 动态半径计算 —— 边缘角色大、中间角色小
   *  在 init 与窗口 resize 时调用
   * ======================================================= */
  function computeRadii() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cx = vw / 2;
    const cy = vh / 2;

    instances.forEach((inst) => {
      const rect = inst.svg.getBoundingClientRect();
      if (rect.width === 0) return;
      const charCx = rect.left + rect.width / 2;
      const charCy = rect.top + rect.height / 2;
      const dist = Math.hypot(charCx - cx, charCy - cy);
      // 动态半径 = 到视口中心的距离 + buffer（保证中心点在圆内）
      inst.dynamicRadius = Math.max(MIN_RADIUS, dist + ZONE_BUFFER);
      // 同步记录角色中心，update() 复用避免重复 getBoundingClientRect
      inst.center = { x: charCx, y: charCy };
    });
  }

  /* =======================================================
   * 鼠标追踪 —— 单一监听 + rAF 节流
   * ======================================================= */
  let mouseX = -9999;
  let mouseY = -9999;
  let rafId = null;

  function onMouseMove(e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (rafId !== null) return;
    rafId = requestAnimationFrame(update);
  }

  // 鼠标离开窗口：所有角色恢复默认
  function onMouseLeave() {
    mouseX = -9999;
    mouseY = -9999;
    if (rafId !== null) return;
    rafId = requestAnimationFrame(update);
  }

  /* =======================================================
   * 主更新循环 —— 每帧对所有角色做判定 + 瞳孔追踪
   *  使用动态半径（边缘角色大、中间角色小）
   * ======================================================= */
  function update() {
    rafId = null;

    for (const inst of instances) {
      const { config, svg, pupils, dynamicRadius, center } = inst;
      if (!center) continue;
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0) continue;

      // 角色中心点（屏幕坐标）+ 动态判定半径
      const cx = center.x;
      const cy = center.y;
      const dx = mouseX - cx;
      const dy = mouseY - cy;
      const r = dynamicRadius;
      const inZone = (dx * dx + dy * dy) <= (r * r);

      // SVG viewBox 缩放比（屏幕像素 / viewBox 单位）—— 瞳孔追踪用
      const scale = rect.width / VIEWBOX_W;

      if (inZone) {
        // 激活：睁眼
        svg.classList.remove('asleep');
        svg.classList.add('awake');

        // 瞳孔追踪鼠标
        for (const key in pupils) {
          const ec = config.eyeCenters[key];
          movePupil(pupils[key], ec, rect, scale, config.eyeOffsetLimit);
        }
      } else {
        // 待机：闭眼 + 瞳孔回正
        svg.classList.remove('awake');
        svg.classList.add(config.defaultState);

        for (const key in pupils) {
          pupils[key].style.transform = 'translate(0px, 0px)';
        }
      }
    }
  }

  /* =======================================================
   * 单只瞳孔偏移计算
   *  - eyeCenter: SVG viewBox 局部坐标
   *  - eyeOffsetLimit: viewBox 单位（与瞳孔 transform 单位一致）
   *  - 限制最大偏移，确保瞳孔不超出眼眶
   * ======================================================= */
  function movePupil(pupil, eyeCenter, rect, scale, limit) {
    // 眼睛中心点在屏幕上的坐标
    const eyeScreenX = rect.left + eyeCenter.x * scale;
    const eyeScreenY = rect.top + eyeCenter.y * scale;

    const dx = mouseX - eyeScreenX;
    const dy = mouseY - eyeScreenY;
    const d = Math.hypot(dx, dy);
    if (d < 0.001) return;

    // 单位方向向量 × 最大偏移（viewBox 单位）
    // 直接以 px 写入 transform，SVG 上 1px = 1 用户单位
    const ox = (dx / d) * limit;
    const oy = (dy / d) * limit;

    pupil.style.transform = 'translate(' + ox.toFixed(2) + 'px, ' + oy.toFixed(2) + 'px)';
  }

  /* =======================================================
   * 调试层 —— 可视化每个角色的动态判定范围
   *  在 <body class="debug"> 时显示，跟随 resize 重算
   * ======================================================= */
  function renderDebugZones() {
    // 清掉旧的
    debugZoneEls.forEach((el) => el.remove());
    debugZoneEls = [];

    instances.forEach((inst) => {
      const { center, dynamicRadius, config } = inst;
      if (!center) return;
      const div = document.createElement('div');
      div.className = 'debug-zone';
      // 直接用屏幕坐标定位（已包含 layout 偏移）
      div.style.left = center.x + 'px';
      div.style.top  = center.y + 'px';
      div.style.width  = (dynamicRadius * 2) + 'px';
      div.style.height = (dynamicRadius * 2) + 'px';
      div.style.zIndex = 9999;
      div.title = config.id + ' r=' + Math.round(dynamicRadius);
      document.body.appendChild(div);
      debugZoneEls.push(div);
    });

    // 视口中心标记
    let centerMark = document.getElementById('debug-center');
    if (!centerMark) {
      centerMark = document.createElement('div');
      centerMark.id = 'debug-center';
      centerMark.style.cssText =
        'position:fixed;width:10px;height:10px;border-radius:50%;' +
        'background:#E94B5B;pointer-events:none;z-index:99999;' +
        'transform:translate(-50%,-50%);';
      document.body.appendChild(centerMark);
    }
    centerMark.style.left = (window.innerWidth / 2) + 'px';
    centerMark.style.top  = (window.innerHeight / 2) + 'px';
  }

  /* =======================================================
   * 启动
   * ======================================================= */
  document.addEventListener('DOMContentLoaded', () => {
    init();

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    // 窗口尺寸变化 → 重新计算动态半径 + 调试层
    let resizeRaf = null;
    window.addEventListener('resize', () => {
      if (resizeRaf !== null) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = null;
        computeRadii();
        if (document.body.classList.contains('debug')) {
          renderDebugZones();
        }
      });
    });

    // 触摸设备：用 touchmove 模拟
    window.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) {
        mouseX = e.touches[0].clientX;
        mouseY = e.touches[0].clientY;
        if (rafId !== null) return;
        rafId = requestAnimationFrame(update);
      }
    }, { passive: true });

    // 调试层开关：在控制台输入 __characters.toggleDebug() 即可
    window.__characters = {
      instances,
      CHARACTERS,
      toggleDebug() {
        document.body.classList.toggle('debug');
        if (document.body.classList.contains('debug')) renderDebugZones();
        else { debugZoneEls.forEach((el) => el.remove()); debugZoneEls = []; }
      },
      // 临时把鼠标移到视口中心，验证 12 个角色是否同时激活
      testCenter() {
        const evt = new MouseEvent('mousemove', {
          clientX: window.innerWidth / 2,
          clientY: window.innerHeight / 2
        });
        window.dispatchEvent(evt);
      }
    };
  });

})();
