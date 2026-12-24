/*
 * weishaupt-heatpump-card
 * Live-Schema einer Weishaupt-Wärmepumpe für Home-Assistant-Dashboards.
 * Eine Datei, keine Abhängigkeiten, kein Build-Schritt.
 */
const VERSION = '0.1.0';
const TYPE = 'weishaupt-heatpump-card';

/* ---------- Betriebsanzeige der Wärmepumpe (letzte Zahl im Zustand) ---------- */
const CODE = {
  DEFROST: [7, 8],
  STANDSTILL: 15, // Standzeit nach einem Verdichterstopp
  HEATING: 19,
  HOT_WATER: [20, 21, 39], // Warmwasser, Legionellenschutz, Warmwasser über SG Ready
  IDLE_TEXT: [16, 19, 20], // bei stehendem Verdichter als "Pause" anzeigen
};
const NO_ERROR = '65535';

/* ---------- Kleine Helfer ---------- */
const MISSING = new Set(['unknown', 'unavailable', 'none', '']);
const missing = (v) => v === undefined || v === null || MISSING.has(v);
const num = (v) => {
  if (missing(v)) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const tail = (v) => (missing(v) ? '' : String(v).split('_').pop());
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (v, digits = 1, unit = ' °C') => {
  const n = num(v);
  if (n === null) return '–';
  return n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false }) + unit;
};

/* ---------- Auswertung: Zustände -> Modell ---------- */
function readFloor(floor, stateOf) {
  const state = (id) => stateOf(id)?.state;

  let temperature = num(state(floor.temperature));
  if (!floor.temperature) {
    const values = floor.rooms.map((r) => num(state(r.entity))).filter((v) => v !== null);
    temperature = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  }

  let known = false;
  let active = 0;
  for (const r of floor.radiators) {
    if (r.above !== undefined) {
      // Gemessene Ventilöffnung
      const opening = num(state(r.entity));
      if (opening === null) continue;
      known = true;
      if (opening > r.above) active += 1;
    } else {
      // Raumregelung fordert Wärme an und das Thermostat ist eingeschaltet
      const demand = stateOf(r.demand ?? r.entity);
      if (!demand || missing(demand.state)) continue;
      known = true;
      if (demand.attributes?.hvac_action === 'heating' && !missing(state(r.entity)) && state(r.entity) !== 'off') active += 1;
    }
  }
  return { temperature, active: known ? active : null };
}

function readModel(config, stateOf, statusText) {
  const e = config.entities;
  const state = (key) => stateOf(e[key])?.state;

  const codeText = tail(state('status'));
  const code = /^\d+$/.test(codeText) ? Number(codeText) : -1;

  // In der Standzeit hinkt die Leistungsmessung kurz nach, der Verdichter steht aber.
  const running =
    code !== CODE.STANDSTILL && ((num(state('modulation')) ?? 0) > 0 || (num(state('power')) ?? 0) >= config.running_above);
  const heater = tail(state('heater_1')) === '1' || tail(state('heater_2')) === '1';
  const producing = running || heater;
  const isHotWater = CODE.HOT_WATER.includes(code);

  const hotWater = producing && isHotWater;
  const heating = producing && code >= 0 && !isHotWater;
  // Heizpause: Verdichter aus, die Umwälzpumpe läuft weiter. In der Standzeit meldet die Anlage
  // keinen Heizkreis-Vorlauf, dort wird keine Strömung gezeigt.
  const pause = !producing && code === CODE.HEATING && !missing(state('circuit_supply'));
  const circulating = heating || pause;

  const offline = missing(state('status')) && missing(state('supply'));
  let status;
  if (offline) status = 'Keine Daten';
  else if (missing(state('status'))) status = 'Unbekannt';
  else if (heater && !running) status = 'Nur E-Heizung';
  else if (!running && CODE.IDLE_TEXT.includes(code)) status = 'Pause';
  else status = statusText(stateOf(e.status));

  const floors = config.floors.map((f) => {
    const data = readFloor(f, stateOf);
    const wants = data.active > 0;
    // Ohne Angaben zu Heizkörpern ist die Anforderung unbekannt: Strömung zeigen, Haus bleibt grau.
    return { ...data, wants, open: wants || data.active === null, glow: wants && circulating, waiting: wants && !circulating && code >= 0 };
  });

  const circulation = num(state('circulation'));
  const alarms = [];
  if (offline) {
    alarms.push({ entity: e.status, title: 'Keine Daten von der Wärmepumpe', text: 'Home Assistant erreicht die Anlage gerade nicht. Die Werte unten fehlen deshalb.' });
  }
  const lookUp = 'Bedeutung bitte am Gerät oder im Handbuch nachsehen.';
  const error = tail(state('error'));
  if (error && error !== NO_ERROR) {
    alarms.push({ entity: e.error, title: `Fehler ${error}`, text: lookUp });
  } else if (tail(state('error_free')) === '0' || tail(state('fault')) === '0') {
    alarms.push({
      entity: tail(state('error_free')) === '0' ? e.error_free : e.fault,
      title: 'Störung an der Wärmepumpe',
      text: 'Es wird kein Fehlercode übertragen. Bitte am Gerät nachsehen.',
    });
  }
  const warning = tail(state('warning'));
  if (warning && warning !== NO_ERROR) alarms.push({ entity: e.warning, warn: true, title: `Warnung ${warning}`, text: lookUp });

  return {
    running, heater, producing, hotWater, heating, pause, circulating, status, floors, alarms,
    fan: running && !CODE.DEFROST.includes(code),
    tap: circulation === null ? null : circulation >= config.circulation_above,
  };
}

/* ---------- Geometrie ---------- */
function layout(floors) {
  let y = 40;
  const boxes = floors.map((f) => {
    const h = f.rooms.length ? 108 + 24 * f.rooms.length : 112;
    const box = { y, h, supply: y + 30, back: y + 80 };
    y += h + 16;
    return box;
  });
  const bottom = y - 16;
  return { boxes, note: bottom + 24, taps: Math.max(568, bottom + 68) };
}

/* Rohre als [Farbe, fließt, Pfad]; die Pfadrichtung ist die Fließrichtung. */
function pipes(m, geo) {
  const open = m.floors.map((f) => f.open);
  const any = open.some(Boolean);
  const from = (i) => open.slice(i).some(Boolean);
  const upTo = (i) => open.slice(0, i + 1).some(Boolean);
  const c = m.circulating;
  const main = m.producing || m.pause;
  const JOIN = 215; // Höhe des Puffer-Eingangs
  const list = [];

  geo.boxes.forEach((b, i) => {
    list.push(['rl', c && open[i], `M900 ${b.back}H835`]);
    if (b.back < JOIN) {
      const next = geo.boxes[i + 1]?.back;
      list.push(['rl', c && upTo(i), `M835 ${b.back}V${next !== undefined && next < JOIN ? next : JOIN}`]);
    } else {
      const previous = geo.boxes[i - 1]?.back;
      list.push(['rl', c && from(i), `M835 ${b.back}V${previous !== undefined && previous > JOIN ? previous : JOIN}`]);
    }
  });
  if (open.length) list.push(['rl', c && any, `M835 ${JOIN}H790`], ['vl', c && any, 'M790 70H870']);
  list.push(
    ['rl', c, `M790 ${JOIN}H753`],
    ['rl', c, 'M590 265H430V340'],
    ['rl', m.hotWater, 'M590 520H430V340'],
    ['rl', main, 'M430 340H208'],
    // Nimmt keine Etage Wärme ab, läuft das Wasser über das Überströmventil.
    ['vl', c && !any, 'M790 70V212'],
    ['vl', m.hotWater, 'M470 190V380H588'],
    ['vl', c, 'M470 190H545V70H790'],
    ['vl', main, 'M205 190H470'],
  );
  geo.boxes.forEach((b, i) => {
    if (i > 0) list.push(['vl', c && from(i), `M870 ${geo.boxes[i - 1].supply}V${b.supply}`]);
    list.push(['vl', c && open[i], `M870 ${b.supply}H897`]);
  });
  list.push(
    ['ww', m.tap === true, `M752 345H790V${geo.taps + 22}H897`],
    ['zi', m.tap === true, `M900 ${geo.taps + 48}H765V480H753`],
    ['kw', false, `M665 ${geo.taps + 57}V553`],
  );
  return list;
}

function pipesSvg(list, slow) {
  let out = '';
  // Stehende Rohre zuerst, damit fließende an Kreuzungen oben liegen.
  for (const flowing of [false, true]) {
    for (const color of ['rl', 'vl', 'ww', 'zi', 'kw']) {
      const group = list.filter((p) => p[0] === color && p[1] === flowing);
      out += group.map((p) => `<path class="halo" d="${p[2]}"/>`).join('');
      for (const p of group) {
        out += `<path class="r ${color}${flowing ? '' : ' aus'}" d="${p[2]}"/>`;
        if (flowing) out += `<path class="f${slow && (color === 'rl' || color === 'vl') ? ' slow' : ''}" d="${p[2]}"/>`;
      }
    }
  }
  return out;
}

/* ---------- SVG-Grundgerüst (wird nur bei neuer Konfiguration gebaut) ---------- */
function value({ id, entity, x, y, name, w = 80, cls = '', a = 'middle', h = 30 }) {
  const left = x - (a === 'middle' ? w / 2 : a === 'end' ? w : 0);
  const click = entity ? ` data-e="${esc(entity)}" role="button" tabindex="0"` : '';
  return `<g class="k" data-id="${id}" data-name="${esc(name)}"${click}><title>${esc(name)}</title><rect x="${left}" y="${y - 6 - Math.floor(h / 2)}" width="${w}" height="${h}" rx="6"/><text x="${x}" y="${y}" text-anchor="${a}" class="${cls}"></text></g>`;
}

function houseSvg(index, floors) {
  const step = 54 / floors.length;
  const cellar = floors.findIndex((f) => f.underground);
  const ground = 24 + step * (cellar < 0 ? floors.length : cellar);
  const levels = floors.map((_, i) => `<rect class="${i === index ? 'level' : 'empty'}" x="8" y="${24 + step * i}" width="48" height="${step}"/>`).join('');
  return `<path d="M2 24L32 3L62 24Z"/>${levels}<path d="M-2 ${ground}H8M56 ${ground}H66"/>`;
}

function floorSvg(f, i, floors, box) {
  const info = f.info ?? (f.rooms.length > 1 ? `Ø aus ${f.rooms.length} Räumen` : '');
  const first = f.radiators[0];
  const rooms = f.rooms
    .map((r, n) => {
      const y = 119 + 24 * n;
      return `<text class="n" x="86" y="${y}">${esc(r.name)}</text>${value({ id: `f${i}r${n}`, entity: r.entity, x: 280, y, name: `Temperatur ${r.name}`, w: 72, cls: 'n', a: 'end', h: 23 })}`;
    })
    .join('');
  return `<g transform="translate(900 ${box.y})"><rect class="box" width="290" height="${box.h}" rx="12"/>
<g class="house" data-id="f${i}house" transform="translate(12 22)">${houseSvg(i, floors)}</g>
<text class="t" x="86" y="30">${esc(f.name)}</text><text class="s" x="86" y="49">${esc(info)}</text>
${value({ id: `f${i}t`, entity: f.temperature, x: 280, y: 37, name: `${f.rooms.length > 1 ? 'Durchschnittstemperatur' : 'Temperatur'} ${f.name}`, w: 86, cls: 'big', a: 'end' })}
${f.radiators.length ? value({ id: `f${i}n`, entity: f.count_entity ?? first?.demand ?? first?.entity, x: 86, y: 82, name: `Heizkörper aktiv ${f.name}`, w: 194, cls: 'n', a: 'start' }) : ''}
${f.rooms.length ? '<path class="line" d="M86 97H280"/>' : ''}${rooms}</g>`;
}

function schemaSvg(config, geo) {
  const e = config.entities;
  const l = config.labels;
  const blades = [0, 72, 144, 216, 288]
    .map((w) => `<path transform="rotate(${w} 110 245)" d="M106 240C90 222 92 196 110 187C126 192 126 218 114 240Z"/>`)
    .join('');
  const small = (x, y, text, a = 'middle') => `<text class="s" x="${x}" y="${y}" text-anchor="${a}">${esc(text)}</text>`;
  const title = (x, y, text) => `<text class="t" x="${x}" y="${y}" text-anchor="middle">${esc(text)}</text>`;
  return `<svg viewBox="8 28 1190 ${geo.taps + 42}" role="group" aria-label="Schema der Heizungsanlage">
<defs><linearGradient id="tank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0871b" stop-opacity=".34"/><stop offset="1" stop-color="#2496a5" stop-opacity=".2"/></linearGradient></defs>
<rect class="box" x="15" y="130" width="190" height="270" rx="14"/>
<rect class="box" x="300" y="120" width="205" height="270" rx="14" stroke-dasharray="6 5"/>${small(314, 142, 'Innengerät', 'start')}
<rect class="box" x="590" y="180" width="160" height="105" rx="12"/>
<rect class="box" x="590" y="300" width="160" height="250" rx="12"/><rect x="591" y="301" width="158" height="248" rx="11" fill="url(#tank)"/>
<g data-id="pipes"></g>
<path class="coil" data-id="coil" d="M590 380H610L630 402L606 424L630 446L606 468L630 490L610 520H590"/>
<circle class="part" cx="340" cy="190" r="17"/><path class="sym" d="M333 180V200L352 190Z"/>${small(340, 226, 'Pumpe')}
<g class="heater" data-id="heater"><rect class="part" x="376" y="175" width="60" height="30" rx="5"/></g><path class="sym" d="M408 178L399 192H405L402 202L413 187H407Z"/>
${value({ id: 'heaterText', entity: e.heater_1, x: 406, y: 226, name: 'E-Heizung', w: 72, cls: 's' })}
<path class="part" d="M457 180L470 190L457 200ZM483 180L470 190L483 200ZM460 203L470 190L480 203Z"/>
<path class="part" d="M420 327L430 340L440 327ZM420 353L430 340L440 353ZM417 330L430 340L417 350Z"/>
<path class="part" d="M780 128H800L780 150H800Z"/>${small(774, 136, 'Überström-', 'end')}${small(774, 152, 'ventil', 'end')}
${title(110, 158, l.heat_pump)}
<circle class="part" cx="110" cy="245" r="66"/><g class="fan" data-id="fan">${blades}<circle cx="110" cy="245" r="10"/></g>
${value({ id: 'status', entity: e.status, x: 110, y: 342, name: 'Betriebsanzeige', w: 170, cls: 't' })}
${value({ id: 'power', entity: e.power, x: 62, y: 374, name: 'Leistungsaufnahme Wärmepumpe' })}
${value({ id: 'modulation', entity: e.modulation, x: 158, y: 374, name: 'Leistungsanforderung', w: 70 })}
${value({ id: 'intake', entity: e.intake, x: 110, y: 114, name: 'Luftansaugtemperatur Wärmepumpe', w: 160 })}
${value({ id: 'outdoor', entity: e.outdoor, x: 110, y: 84, name: 'Außentemperatur an der Wärmepumpe', w: 140 })}
${small(252, 152, 'Vorlauf')}${small(252, 388, 'Rücklauf')}
${value({ id: 'supply', entity: e.supply, x: 252, y: 174, name: 'Vorlauf Wärmepumpe' })}
${value({ id: 'return', entity: e.return, x: 252, y: 368, name: 'Rücklauf Wärmepumpe' })}
${value({ id: 'circuit_setpoint', entity: e.circuit_setpoint, x: 690, y: 54, name: 'Vorlauf-Solltemperatur Heizkreis', w: 190 })}
${title(670, 228, l.buffer)}${small(670, 249, 'im Rücklauf')}
${title(670, 328, 'Warmwasser')}${small(670, 348, l.tank)}
${value({ id: 'hot_water', entity: e.hot_water, x: 690, y: 438, name: 'Warmwassertemperatur', w: 100, cls: 'big' })}
${value({ id: 'hot_water_setpoint', entity: e.hot_water_setpoint, x: 690, y: 466, name: 'Warmwasser-Solltemperatur', w: 100, cls: 'n' })}
${small(655, geo.taps + 32, 'Kaltwasser', 'end')}
<circle class="part" cx="835" cy="${geo.taps + 48}" r="13"/><path class="sym" d="M841 ${geo.taps + 40}V${geo.taps + 56}L826 ${geo.taps + 48}Z"/>
<rect class="box" x="900" y="${geo.taps}" width="290" height="64" rx="12"/><text class="t" x="914" y="${geo.taps + 27}">Zapfstellen</text>
${value({ id: 'circulation', entity: e.circulation, x: 914, y: geo.taps + 51, name: 'Leistung Zirkulationspumpe', w: 170, cls: 'n', a: 'start' })}
${config.floors.map((f, i) => floorSvg(f, i, config.floors, geo.boxes[i])).join('')}
${config.floors.some((f) => f.radiators.length) ? small(902, geo.note, l.note, 'start') : ''}
</svg>`;
}

const STYLE = `
:host{display:block}
.wrap{--vl:#d9483b;--rl:#3a80c9;--ww:#e0871b;--zi:#9560bf;--kw:#2496a5;--glow:#f59e0b;--bg:var(--ha-card-background,var(--card-background-color,#fff));padding:16px;overflow-x:auto;color:var(--primary-text-color,#1f2937)}
svg{display:block;width:100%;min-width:820px;max-width:1400px;margin:0 auto;height:auto;font-family:inherit}
text{fill:currentColor;font-size:15px}
.t{font-size:17px;font-weight:600}
.s{font-size:13px;fill:var(--secondary-text-color,#6b7280)}
.big{font-size:23px;font-weight:600}
.warm text{font-weight:600}
.box{fill:color-mix(in srgb,currentColor 4%,var(--bg));stroke:color-mix(in srgb,currentColor 24%,var(--bg));stroke-width:1.5}
.part{fill:var(--bg);stroke:color-mix(in srgb,currentColor 60%,var(--bg));stroke-width:1.8}
.sym{fill:color-mix(in srgb,currentColor 60%,var(--bg))}
.halo{fill:none;stroke:var(--bg);stroke-width:12}
.r{--c:var(--vl);fill:none;stroke:var(--c);stroke-width:6;stroke-linejoin:round;stroke-linecap:round}
.r.rl{--c:var(--rl)}.r.ww{--c:var(--ww)}.r.zi{--c:var(--zi)}.r.kw{--c:var(--kw)}
.r.aus{stroke:color-mix(in srgb,var(--c) 38%,var(--bg))}
.f{fill:none;stroke:#fff;stroke-opacity:.85;stroke-width:2.4;stroke-linecap:round;stroke-dasharray:7 17;animation:flow 1.5s linear infinite}
.f.slow{animation-duration:6s}
.coil{fill:none;stroke:color-mix(in srgb,var(--vl) 40%,var(--bg));stroke-width:4;stroke-linejoin:round}
.coil.on{stroke:var(--vl)}
.line{fill:none;stroke:color-mix(in srgb,currentColor 18%,var(--bg));stroke-width:1}
.fan{fill:color-mix(in srgb,currentColor 45%,var(--bg));transform-box:view-box;transform-origin:110px 245px}
.fan.on{fill:var(--glow);animation:spin 3s linear infinite}
.house path,.house rect{fill:none;stroke:color-mix(in srgb,currentColor 45%,var(--bg));stroke-width:2;stroke-linejoin:round}
.house .level{fill:color-mix(in srgb,currentColor 30%,var(--bg))}
.house.waiting path,.house.waiting rect{stroke:color-mix(in srgb,var(--glow) 55%,var(--bg))}
.house.waiting .level{fill:color-mix(in srgb,var(--glow) 38%,var(--bg))}
.house.on path,.house.on rect{stroke:var(--glow)}
.house.on .level{fill:var(--glow)}
.house.on{filter:drop-shadow(0 0 7px var(--glow))}
.heater.on rect{fill:var(--glow);stroke:var(--glow)}
.k rect{fill:transparent}
.k[data-e]{cursor:pointer;outline:none}
.k[data-e]:hover rect,.k[data-e]:focus-visible rect{fill:color-mix(in srgb,currentColor 12%,transparent)}
.k[data-e]:focus-visible rect{stroke:currentColor;stroke-width:1.5}
.alarm{display:flex;flex-direction:column;gap:2px;width:100%;box-sizing:border-box;margin:0 0 12px;padding:12px 14px;border:0;border-left:5px solid var(--error-color,#db4437);border-radius:8px;background:color-mix(in srgb,var(--error-color,#db4437) 14%,var(--bg));color:inherit;font:inherit;text-align:left;cursor:pointer}
.alarm.warn{border-left-color:var(--warning-color,#f59e0b);background:color-mix(in srgb,var(--warning-color,#f59e0b) 14%,var(--bg))}
.alarm b{font-size:16px}
@keyframes flow{to{stroke-dashoffset:-24}}
@keyframes spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.f,.fan.on{animation:none}}`;

/* ---------- Konfiguration prüfen und ergänzen ---------- */
function normalize(config) {
  if (!config || typeof config.entities !== 'object' || config.entities === null || Array.isArray(config.entities)) {
    throw new Error('Bitte unter "entities" die Entitäten der Wärmepumpe angeben.');
  }
  if (config.floors !== undefined && !Array.isArray(config.floors)) throw new Error('"floors" muss eine Liste sein.');
  const floors = (config.floors ?? []).map((f, i) => {
    if (!f?.name) throw new Error(`Etage ${i + 1}: "name" fehlt.`);
    const rooms = f.rooms ?? [];
    const radiators = (f.radiators ?? []).map((r) => (typeof r === 'string' ? { entity: r } : r));
    if (!Array.isArray(rooms) || rooms.some((r) => !r?.entity || !r?.name)) throw new Error(`${f.name}: Jeder Raum braucht "name" und "entity".`);
    if (radiators.some((r) => !r?.entity)) throw new Error(`${f.name}: Jeder Heizkörper braucht "entity".`);
    return { ...f, rooms, radiators };
  });
  return {
    ...config,
    floors,
    running_above: config.running_above ?? 100,
    circulation_above: config.circulation_above ?? 2,
    labels: { heat_pump: 'Wärmepumpe', buffer: 'Puffer', tank: '', note: 'Gezählt: nur Heizkörper mit Thermostat', ...config.labels },
  };
}

function usedEntities(config) {
  const ids = new Set(Object.values(config.entities));
  for (const f of config.floors) {
    ids.add(f.temperature);
    f.rooms.forEach((r) => ids.add(r.entity));
    f.radiators.forEach((r) => ids.add(r.entity).add(r.demand));
  }
  ids.delete(undefined);
  ids.delete(null);
  return [...ids];
}

/* ---------- Karte ---------- */
class WeishauptHeatpumpCard extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.addEventListener('click', (ev) => this._open(ev.target));
    root.addEventListener('keydown', (ev) => {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('g[data-e]')) {
        ev.preventDefault();
        this._open(ev.target);
      }
    });
  }

  setConfig(config) {
    this._config = normalize(config);
    this._ids = usedEntities(this._config);
    this._geo = layout(this._config.floors);
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card><div class="wrap"><div data-id="alarms"></div>${schemaSvg(this._config, this._geo)}</div></ha-card>`;
    this._el = {};
    this.shadowRoot.querySelectorAll('[data-id]').forEach((el) => (this._el[el.dataset.id] = el));
    this._seen = null;
    this._pipeKey = null;
    this._alarmKey = '[]';
    if (this._hass) this._update();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._config) this._update();
  }

  _update() {
    const hass = this._hass;
    // Home Assistant liefert bei jeder Änderung im Haus ein neues hass-Objekt. Nur eigene Entitäten zählen.
    const now = this._ids.map((id) => hass.states[id]);
    if (this._seen && this._formatter === hass.formatEntityState && now.every((s, i) => s === this._seen[i])) return;
    this._seen = now;
    this._formatter = hass.formatEntityState;

    const stateOf = (id) => (id ? hass.states[id] : undefined);
    const m = readModel(this._config, stateOf, (s) => (hass.formatEntityState ? hass.formatEntityState(s) : s.state));
    const e = this._config.entities;
    const show = (key, digits, unit) => fmt(stateOf(e[key])?.state, digits, unit);

    this._text('status', m.status);
    this._text('power', show('power', 0, ' W'));
    this._text('modulation', show('modulation', 0, ' %'));
    this._text('intake', `Ansaugluft ${show('intake')}`);
    this._text('outdoor', `Außen ${show('outdoor')}`);
    this._text('supply', show('supply'));
    this._text('return', show('return'));
    this._text('circuit_setpoint', `Vorlauf-Soll ${show('circuit_setpoint')}`);
    this._text('hot_water', show('hot_water'));
    this._text('hot_water_setpoint', `Soll ${show('hot_water_setpoint')}`);
    this._text('heaterText', 'E-Heizung', m.heater ? 'an' : 'aus');
    this._text('circulation', `Zirkulation ${m.tap === null ? '–' : m.tap ? 'läuft' : 'steht'}`);

    this._config.floors.forEach((f, i) => {
      const data = m.floors[i];
      this._text(`f${i}t`, fmt(data.temperature));
      this._text(`f${i}n`, this._count(data, f.radiators.length, m.heating));
      this._el[`f${i}n`]?.classList.toggle('warm', data.glow);
      this._el[`f${i}house`].classList.toggle('on', data.glow);
      this._el[`f${i}house`].classList.toggle('waiting', data.waiting);
      f.rooms.forEach((r, n) => this._text(`f${i}r${n}`, fmt(stateOf(r.entity)?.state)));
    });

    this._el.fan.classList.toggle('on', m.fan);
    this._el.heater.classList.toggle('on', m.heater);
    this._el.coil.classList.toggle('on', m.hotWater);
    this._pipes(m);
    this._alarms(m.alarms);
  }

  _count({ active }, total, heating) {
    if (active === null) return 'Heizkörper: –';
    if (active > 0 && !heating) return `${active} von ${total} ${active === 1 ? 'fordert' : 'fordern'} Wärme`;
    return `${active} von ${total} Heizkörpern ${active === 1 ? 'heizt' : 'heizen'}`;
  }

  _text(id, text, spoken = text) {
    const el = this._el[id];
    if (!el) return;
    const node = el.querySelector('text');
    if (node.textContent !== text) node.textContent = text;
    const label = `${el.dataset.name}: ${spoken}${el.dataset.e ? ', Verlauf öffnen' : ''}`;
    if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
  }

  _pipes(m) {
    const list = pipes(m, this._geo);
    const key = list.map((p) => (p[1] ? 1 : 0)).join('') + m.pause;
    if (key === this._pipeKey) return; // Strömung läuft ungestört weiter
    this._pipeKey = key;
    this._el.pipes.innerHTML = pipesSvg(list, m.pause);
  }

  _alarms(alarms) {
    const key = JSON.stringify(alarms);
    if (key === this._alarmKey) return;
    this._alarmKey = key;
    this._el.alarms.innerHTML = alarms
      .map((a) => `<button class="alarm${a.warn ? ' warn' : ''}" data-e="${esc(a.entity)}"><b>${esc(a.title)}</b><span>${esc(a.text)}</span></button>`)
      .join('');
  }

  _open(target) {
    const entityId = target.closest?.('[data-e]')?.dataset.e;
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId } }));
  }

  getCardSize() {
    return 10;
  }

  getGridOptions() {
    return { columns: 'full', min_columns: 6 };
  }

  static getStubConfig() {
    return { entities: {}, floors: [] };
  }
}

if (!customElements.get(TYPE)) {
  customElements.define(TYPE, WeishauptHeatpumpCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: TYPE, name: 'Weishaupt Wärmepumpe', description: 'Live-Schema der Heizungsanlage mit Etagen und Warmwasser', preview: false });
  console.info(`${TYPE} ${VERSION}`);
}
