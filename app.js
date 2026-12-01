import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SVGRenderer } from 'three/addons/renderers/SVGRenderer.js';

const $ = (id) => document.getElementById(id);
const viewport = $('viewport');
const scene = new THREE.Scene();
const bgColor = new THREE.Color($('bgColor').value);
scene.background = bgColor;
let camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1000);
const perspectiveCamera = camera;
const isometricCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
camera.position.set(0, 2.4, 7);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
viewport.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 0, 0);

const composition = new THREE.Group();
scene.add(composition);
const textGroup = new THREE.Group();
composition.add(textGroup);
const grid = new THREE.GridHelper(30, 30, 0xb7b9af, 0xd4d5ce);
grid.position.y = -1.05;
scene.add(grid);
const ambient = new THREE.AmbientLight(0xffffff, 1);
scene.add(ambient);
const keyLight = new THREE.DirectionalLight(0xffffff, 2);
keyLight.position.set(4, 6, 5);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xffffff, 0.7);
fillLight.position.set(-5, 2, -4);
scene.add(fillLight);
const loader = new OBJLoader();
const glyphs = new Map();
let activeTab = 'all';
let currentText = $('textInput').value;
let modelColor = new THREE.Color($('modelColor').value);
let cameraDistance = 7;
let cameraMode = 'threequarter';
const ISOMETRIC_DISTANCE_SCALE = 1.5;

function resize() {
  const w = Math.max(1, viewport.clientWidth), h = Math.max(1, viewport.clientHeight);
  if (camera.isOrthographicCamera) {
    const halfHeight = cameraDistance * ISOMETRIC_DISTANCE_SCALE * Math.tan(THREE.MathUtils.degToRad(perspectiveCamera.fov / 2));
    camera.left = -halfHeight * (w / h); camera.right = halfHeight * (w / h);
    camera.top = halfHeight; camera.bottom = -halfHeight;
  } else {
    camera.aspect = w / h;
  }
  camera.updateProjectionMatrix(); renderer.setSize(w, h);
}
new ResizeObserver(resize).observe(viewport); resize();

function inferCharacter(filename) {
  let base = filename.replace(/\\/g, '/').split('/').pop().replace(/\.obj$/i, '');
  base = base.replace(/font$/i, '').replace(/[_\-\s]+$/g, '');
  if (base.length === 1) return base;
  const aliases = { exclamation: '!', space: ' ', spacebar: ' ', period: '.', fullstop: '.', comma: ',', question: '?', questionmark: '?', apostrophe: "'", quote: '"', quotation: '"', colon: ':', semicolon: ';', hyphen: '-', dash: '-', underscore: '_', plus: '+', equals: '=', equal: '=', slash: '/', backslash: '\\', asterisk: '*', star: '*', ampersand: '&', at: '@', hash: '#', hashtag: '#', percent: '%', dollar: '$', caret: '^', leftparenthesis: '(', rightparenthesis: ')', bracketsleft: '(', parenleft: '(', parenright: ')', openparen: '(', closeparen: ')', leftbracket: '[', rightbracket: ']', less: '<', lessthan: '<', greater: '>', greaterthan: '>', pipe: '|'};
  const key = base.toLowerCase().replace(/[^a-z0-9]/g, '');
  return aliases[key] || (base.length === 1 ? base : null);
}
function cloneWithMaterial(object) {
  const clone = object.clone(true);
  clone.traverse(child => {
    if (child.isMesh) {
      child.geometry = child.geometry.clone();
      child.geometry.computeVertexNormals();
      child.material = new THREE.MeshPhongMaterial({ color: modelColor, shininess: 38, specular: 0x555555, side: THREE.DoubleSide });
      child.castShadow = true; child.receiveShadow = true;
    }
  });
  return clone;
}
function normalizeModel(object) {
  // Keep the original OBJ size and position
  object.updateMatrixWorld(true);

  // Only measure dimensions. Do NOT scale or move the model.
  const box = new THREE.Box3().setFromObject(object);
  const size = new THREE.Vector3();
  box.getSize(size);

  return {
    object,
    width: size.x,
    height: size.y,
    depth: size.z
  };
}

const FONT_FILES = [
  // Uppercase A-Z
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(char => ({
    char,
    path: `fonts/uppercase/${char}font.obj`
  })),

  // Lowercase a-z
  ...'abcdefghijklmnopqrstuvwxyz'.split('').map(char => ({
    char,
    path: `fonts/lowercase/${char}font.obj`
  })),

  // Numbers 0-9
  ...'0123456789'.split('').map(char => ({
    char,
    path: `fonts/numbers/${char}font.obj`
  })),

  // Symbols
  ...[
    ['!', 'exclamationfont.obj'],
    ['?', 'questionfont.obj'],
    ['@', 'atfont.obj'],
    ['#', 'hashfont.obj'],
    ['$', 'dollarfont.obj'],
    ['%', 'percentfont.obj'],
    ['^', 'caretfont.obj'],
    ['&', 'ampersandfont.obj'],
    ['*', 'asteriskfont.obj'],
    ['(', 'leftparenthesisfont.obj'],
    [')', 'rightparenthesisfont.obj'],
    ['<', 'lessthanfont.obj'],
    ['>', 'greaterthanfont.obj'],
    ['-', 'hyphenfont.obj'],
    ['=', 'equalsfont.obj'],
    ['+', 'plusfont.obj'],
    ['/', 'slashfont.obj']
  ].map(([char, filename]) => ({
    char,
    path: `fonts/symbols/${filename}`
  }))
];

async function loadBundledFont() {
  let loaded = 0;
  const errors = [];

  for (const file of FONT_FILES) {
    try {
      const object = await loader.loadAsync(file.path);
      const normalized = normalizeModel(object);

      glyphs.set(file.char, {
        ...normalized,
        filename: file.path
      });

      loaded++;
    } catch (error) {
      console.error(`Could not load ${file.path}`, error);
      errors.push(file.path);
    }
  }

  renderLibrary();
  rebuildText();
  updateFontStatus();

  if (loaded > 0) {
    $('emptyState').classList.add('hidden');
  }

  console.log(`Loaded ${loaded}/${FONT_FILES.length} characters`);

  if (errors.length) {
    console.warn('Missing OBJ files:', errors);
  }
}


function categoryOf(char) {
  if (/^[a-z]$/i.test(char)) return 'letters';
  if (/^[0-9]$/.test(char)) return 'numbers';
  return 'symbols';
}
function renderLibrary() {
  const gridEl = $('glyphGrid'); gridEl.innerHTML = '';
  const entries = [...glyphs.entries()].sort((a,b) => a[0].localeCompare(b[0]));
  $('allCount').textContent = entries.length; $('glyphCount').textContent = `${entries.length} /  ${entries.length ? 'loaded' : '0'}`;
  const filtered = entries.filter(([char]) => activeTab === 'all' || categoryOf(char) === activeTab);
  if (!filtered.length) { gridEl.innerHTML = '<div class="empty-library">No characters in this category yet.</div>'; return; }
  for (const [char, data] of filtered) {
    const item = document.createElement('div'); item.className = 'glyph-item';
    const label = char === ' ' ? 'SPACE' : char;
    item.innerHTML = `<strong></strong><span></span><button title="Remove character" aria-label="Remove ${label}">×</button>`;
    item.querySelector('strong').textContent = label;
    item.querySelector('span').textContent = data.filename;
    item.querySelector('button').addEventListener('click', () => { glyphs.delete(char); renderLibrary(); rebuildText(); updateFontStatus(); });
    gridEl.appendChild(item);
  }
}
function updateFontStatus() {
  $('fontStatus').textContent = glyphs.size ? `${glyphs.size} CHARACTERS LOADED` : 'NO FONT LOADED';
  $('glyphCount').textContent = `${glyphs.size} LOADED`;
}
function rebuildText() {
  currentText = $('textInput').value;
  textGroup.clear();
  const letterSpacing = Number($('spacing').value);
  const lineGap = Number($('lineGap').value);
  const lines = currentText.split('\n');
  const builtLines = [];
  for (const line of lines) {
    const items = []; let x = 0;
    for (const char of line) {
      if (char === ' ') { x += 0.75 + letterSpacing; continue; }
      const data = glyphs.get(char) || glyphs.get(char.toUpperCase()) || glyphs.get(char.toLowerCase());
      if (!data) { x += 0.55 + letterSpacing; continue; }
      const model = cloneWithMaterial(data.object);
      model.position.x = x + data.width / 2;
      model.position.y = 0;
      model.position.z = 0;
      textGroup.add(model);
      items.push({ x, width: data.width });
      x += data.width + letterSpacing;
    }
    builtLines.push({ width: Math.max(0, x - letterSpacing), objects: items });
  }
  const maxWidth = Math.max(0.5, ...builtLines.map(line => line.width));
  let y = ((lines.length - 1) * lineGap) / 2;
  // Reposition each line to be centered under the composition origin.
  let childIndex = 0;
  for (let lineIndex = 0; lineIndex < builtLines.length; lineIndex++) {
    const line = builtLines[lineIndex];
    const startIndex = childIndex;
    childIndex += line.objects.length;
    const offset = -line.width / 2;
    for (let i = startIndex; i < childIndex; i++) {
      const child = textGroup.children[i];
      child.position.x += offset;
      child.position.y = y;
    }
    y -= lineGap;
  }
  $('charReadout').textContent = [...currentText].length;
  $('emptyState').classList.toggle('hidden', glyphs.size > 0);
  $('emptyState').style.pointerEvents = glyphs.size ? 'none' : 'auto';
}

$('objInput').addEventListener('change', e => { importFiles(e.target.files); e.target.value = ''; });
$('folderInput').addEventListener('change', e => { importFiles(e.target.files); e.target.value = ''; });
$('objBrowseBtn').addEventListener('click', () => $('objInput').click());
$('emptyUploadBtn').addEventListener('click', () => $('objInput').click());
$('textInput').addEventListener('input', rebuildText);
$('spacing').addEventListener('input', () => { $('spacingValue').textContent = Number($('spacing').value).toFixed(2); rebuildText(); });
$('lineGap').addEventListener('input', () => { $('lineGapValue').textContent = Number($('lineGap').value).toFixed(1); rebuildText(); });
document.querySelectorAll('.library-tab').forEach(btn => btn.addEventListener('click', () => { document.querySelectorAll('.library-tab').forEach(b => b.classList.remove('active')); btn.classList.add('active'); activeTab = btn.dataset.tab; renderLibrary(); }));
$('clearLibraryBtn').addEventListener('click', () => { if (!glyphs.size || confirm('Remove all imported character models?')) { glyphs.clear(); renderLibrary(); rebuildText(); updateFontStatus(); } });

function bindRotation(id, axis, outputId) {
  $(id).addEventListener('input', () => { const v = Number($(id).value); composition.rotation[axis] = THREE.MathUtils.degToRad(v); $(outputId).textContent = `${v}°`; });
}
bindRotation('rotX','x','rotXVal'); bindRotation('rotY','y','rotYVal'); bindRotation('rotZ','z','rotZVal');
$('groupScale').addEventListener('input', () => { const v = Number($('groupScale').value); composition.scale.setScalar(v); $('scaleVal').textContent = `${v.toFixed(2)}×`; });
$('bgColor').addEventListener('input', () => { scene.background.set($('bgColor').value); $('bgHex').textContent = $('bgColor').value.toUpperCase(); });
document.querySelectorAll('.swatch').forEach(btn => btn.addEventListener('click', () => { $('bgColor').value = btn.dataset.color; $('bgColor').dispatchEvent(new Event('input')); }));
$('modelColor').addEventListener('input', () => { modelColor.set($('modelColor').value); $('modelHex').textContent = $('modelColor').value.toUpperCase(); rebuildText(); });
$('lightIntensity').addEventListener('input', () => { keyLight.intensity = Number($('lightIntensity').value); $('lightVal').textContent = keyLight.intensity.toFixed(1); });
$('ambientIntensity').addEventListener('input', () => { ambient.intensity = Number($('ambientIntensity').value); $('ambientVal').textContent = ambient.intensity.toFixed(1); });
$('lightDirection').addEventListener('input', () => { const deg = Number($('lightDirection').value); const rad = THREE.MathUtils.degToRad(deg); keyLight.position.set(Math.cos(rad)*6, 6, Math.sin(rad)*6); $('lightDirVal').textContent = `${deg}°`; });
$('cameraZoom').addEventListener('input', () => { cameraDistance = Number($('cameraZoom').value); $('zoomVal').textContent = cameraDistance.toFixed(1); setCamera(cameraMode, false); });
function setCamera(mode, updateSlider = true) {
  const d = cameraDistance;
  const isoDistance = d * ISOMETRIC_DISTANCE_SCALE / Math.sqrt(3);
  const positions = { front:[0,0,d], threequarter:[d*.55,d*.34,d*.78], isometric:[isoDistance,isoDistance,isoDistance], side:[d,0,0], top:[0,d,0.001] };
  const p = positions[mode] || positions.front;
  cameraMode = positions[mode] ? mode : 'front';
  camera = mode === 'isometric' ? isometricCamera : perspectiveCamera;
  controls.object = camera;
  camera.position.set(...p); camera.up.set(0,1,0); camera.lookAt(0,0,0); controls.target.set(0,0,0); controls.update();
  resize();
  $('projectionLabel').textContent = mode === 'isometric' ? 'ORTHOGRAPHIC' : 'PERSPECTIVE';
  document.querySelectorAll('.camera-preset').forEach(b => b.classList.toggle('active', b.dataset.camera === mode));
  document.querySelectorAll('.icon-button').forEach(b => b.classList.remove('active'));
  const map = { front:'frontBtn', isometric:'isoBtn', side:'sideBtn', top:'topBtn' }; if (map[mode]) $(map[mode]).classList.add('active');
  if (updateSlider) $('cameraZoom').value = d;
}
document.querySelectorAll('.camera-preset').forEach(btn => btn.addEventListener('click', () => setCamera(btn.dataset.camera)));
$('frontBtn').addEventListener('click', () => setCamera('front')); $('isoBtn').addEventListener('click', () => setCamera('isometric')); $('sideBtn').addEventListener('click', () => setCamera('side')); $('topBtn').addEventListener('click', () => setCamera('top'));
$('orbitBtn').addEventListener('click', () => { $('orbitBtn').classList.add('active'); controls.enabled = true; });
$('gridBtn').addEventListener('click', () => { grid.visible = !grid.visible; $('gridBtn').classList.toggle('active', grid.visible); });
$('resetViewBtn').addEventListener('click', () => { composition.rotation.set(0,0,0); composition.scale.setScalar(1); ['rotX','rotY','rotZ'].forEach(id => $(id).value = 0); ['rotXVal','rotYVal','rotZVal'].forEach(id => $(id).textContent = '0°'); $('groupScale').value = 1; $('scaleVal').textContent = '1.00×'; cameraDistance = 7; $('cameraZoom').value = 7; $('zoomVal').textContent = '7.0'; setCamera('threequarter'); });

function renderFrame() { requestAnimationFrame(renderFrame); controls.update(); renderer.render(scene, camera); $('camX').textContent = camera.position.x.toFixed(1); $('camY').textContent = camera.position.y.toFixed(1); $('camZ').textContent = camera.position.z.toFixed(1); }
renderFrame();
function downloadBlob(blob, filename) { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
function exportPNG() {
  renderer.render(scene, camera);
  const source = renderer.domElement;
  if (!$('transparentBg').checked) { source.toBlob(blob => { if (blob) downloadBlob(blob, 'my-3d-type.png'); }, 'image/png'); return; }
  const temp = document.createElement('canvas'); temp.width = source.width; temp.height = source.height;
  const ctx = temp.getContext('2d');
  // Re-render against transparent background so the PNG alpha channel is preserved.
  const oldBackground = scene.background; scene.background = null; renderer.render(scene, camera);
  temp.getContext('2d').drawImage(source, 0, 0);
  scene.background = oldBackground; renderer.render(scene, camera);
  temp.toBlob(blob => { if (blob) downloadBlob(blob, 'my-3d-type-transparent.png'); }, 'image/png');
}
function exportSVG() {
  const svgRenderer = new SVGRenderer();
  svgRenderer.setSize(Math.max(900, viewport.clientWidth * 2), Math.max(600, viewport.clientHeight * 2));
  svgRenderer.setPrecision(3);
  const oldBackground = scene.background; const oldGridVisible = grid.visible; scene.background = null; grid.visible = false;
  svgRenderer.render(scene, camera);
  scene.background = oldBackground; grid.visible = oldGridVisible;
  const svg = svgRenderer.domElement;
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const bg = $('bgColor').value;
  if (!$('transparentBg').checked) {
    const rect = document.createElementNS('http://www.w3.org/2000/svg','rect'); rect.setAttribute('width','100%'); rect.setAttribute('height','100%'); rect.setAttribute('fill',bg); svg.insertBefore(rect, svg.firstChild);
  }
  const xml = new XMLSerializer().serializeToString(svg);
  downloadBlob(new Blob([xml], { type:'image/svg+xml;charset=utf-8' }), 'my-3d-type.svg');
}
$('pngBtn').addEventListener('click', exportPNG); $('exportTopBtn').addEventListener('click', exportPNG); $('svgBtn').addEventListener('click', exportSVG);

const dropTarget = $('dropTarget');
['dragenter','dragover'].forEach(evt => dropTarget.addEventListener(evt, e => { e.preventDefault(); $('dropTarget').classList.add('dragover'); }));
['dragleave','drop'].forEach(evt => dropTarget.addEventListener(evt, e => { e.preventDefault(); $('dropTarget').classList.remove('dragover'); }));
dropTarget.addEventListener('drop', e => { const files = [...e.dataTransfer.files].filter(f => f.name.toLowerCase().endsWith('.obj')); if (files.length) importFiles(files); });

renderLibrary();
updateFontStatus();
rebuildText();
setCamera('threequarter');

// Automatically load your private local font models
loadBundledFont();
