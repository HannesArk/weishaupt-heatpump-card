/*
 * weishaupt-heatpump-card
 * Live-Schema einer Weishaupt-Wärmepumpe für Home-Assistant-Dashboards.
 * Eine Datei, keine Abhängigkeiten, kein Build-Schritt.
 */
const VERSION = '0.3.0';
const TYPE = 'weishaupt-heatpump-card';

/* ---------- Betriebsanzeige der Wärmepumpe (letzte Zahl im Zustand) ---------- */
const CODE = {
  DEFROST: [7, 8],
  STANDSTILL: 15, // Standzeit nach einem Verdichterstopp
  HEATING: 19,
  HOT_WATER: [20, 21, 39], // Warmwasser, Legionellenschutz, Warmwasser über SG Ready
  IDLE_TEXT: [16, 19, 20], // bei stehendem Verdichter als "Pause" anzeigen
};
const PHASES = {
  heating: 'Heizen',
  pause: 'Pause',
  standstill: 'Standzeit',
  hot_water: 'Warmwasser',
  defrost: 'Abtauen',
  other: 'Sonstiges',
};
const NO_ERROR = '65535';

/* ---------- Fehlercodes ----------
 * Sinngemäß nach der Montage- und Betriebsanleitung Evoblock WEB (Innengerät), 83336001, Kap. 10.2.
 * Codes des Außengeräts sind fünfstellig. Bei wiederholtem Auftreten zählt die erste Ziffer hoch
 * (10003 wird zu 50003), deshalb sind sie hier nur mit den letzten vier Ziffern eingetragen.
 */
const ERRORS = {
  32: 'Außengerät passt nicht zum Innengerät',
  33: 'Keine Verbindung zum Erweiterungsmodul',
  37: 'Druck im Heizkreis zu hoch',
  38: 'Druck im Heizkreis zu gering',
  40: 'Volumenstrom zu gering',
  41: 'Vorlauf kälter als Rücklauf',
  47: 'Außengerät ohne Spannung, Bus unterbrochen oder Sperre durch den Energieversorger',
  48: 'Kältesatz im Außengerät nicht bereit',
  50: 'Außenfühler (B1) unterbrochen',
  51: 'Außenfühler (B1) kurzgeschlossen',
  52: 'Weichenfühler (B2) unterbrochen',
  53: 'Weichenfühler (B2) kurzgeschlossen',
  54: 'Warmwasserfühler (B3) unterbrochen',
  55: 'Warmwasserfühler (B3) kurzgeschlossen',
  58: 'Vorlauffühler (B7) unterbrochen',
  59: 'Vorlauffühler (B7) kurzgeschlossen',
  62: 'Rücklauffühler (B9) kurzgeschlossen',
  63: 'Rücklauffühler (B9) unterbrochen',
  66: 'Drucksensor Heizkreis (B12) unterbrochen',
  67: 'Drucksensor Heizkreis (B12) kurzgeschlossen',
  70: 'Vorlauffühler zweiter Heizkreis unterbrochen',
  71: 'Vorlauffühler zweiter Heizkreis kurzgeschlossen',
  72: 'Fühler T1 unterbrochen',
  73: 'Fühler T1 kurzgeschlossen',
  74: 'Fühler T2 unterbrochen',
  75: 'Fühler T2 kurzgeschlossen',
  98: 'Interner Fehler',
  99: 'Nicht definierter Fehler',
  213: 'Heizwasser zu kalt zum Abtauen',
  x0003: 'Druck im Kältekreis zu niedrig',
  x0004: 'Hochdruckschalter hat ausgelöst',
  x0008: 'DIP-Schalter im Außengerät falsch eingestellt',
  x0011: 'Sauggasfühler liefert unzulässigen Wert',
  x0015: 'Frostschutz beim Abtauen hat ausgelöst',
  x0016: 'Druckgasfühler liefert unzulässigen Wert',
  x0017: 'Verdampferfühler liefert unzulässigen Wert',
  x0019: 'Luftansaugfühler liefert unzulässigen Wert',
  x0020: 'Frostschutzfühler liefert unzulässigen Wert',
  x0023: 'Hochdruck über dem Grenzwert',
  x0024: 'Druckgas zu heiß',
  x0025: 'Hochdrucksensor liefert unzulässigen Wert',
  x0026: 'Niederdrucksensor liefert unzulässigen Wert',
  x0029: 'Expansionsventil weicht von der Kennlinie ab',
  x0031: 'Vorlauffühler (B4) liefert unzulässigen Wert',
  x0032: 'Rücklauffühler (B9) liefert unzulässigen Wert',
  x0033: 'Vorlauftemperatur, Volumenstrom oder Druck im Kältekreis zu niedrig',
  x0034: 'Volumenstromsensor liefert unzulässigen Wert',
  x0042: 'Verflüssigerfühler liefert unzulässigen Wert',
  x0045: 'Verdichterdrehzahl weicht vom Sollwert ab',
  x0047: 'Druck im Kältekreis beim Abtauen zu niedrig',
  x0057: 'Inverter: Überstrom',
  x0058: 'Inverter: Überstrom',
  x0059: 'Inverter: Überspannung im Zwischenkreis',
  x0061: 'Inverter: Überspannung am Netzeingang',
  x0063: 'Inverter: Phasen ungleich oder Sicherung ausgelöst',
  x0065: 'Inverter: Übertemperatur',
  x0067: 'Ventilator dreht nicht wie erwartet',
  x0073: 'Inverter: Motor dreht zu schnell',
  x0076: 'Inverter: Kommunikation gestört',
  x0079: 'Inverter: Übertemperatur im Schaltkreis',
  x0088: 'Inverter: Schaltkreis zu kalt',
  x0089: 'Inverter: Wert unter dem zulässigen Bereich',
  x0093: 'Kommunikation zwischen Steuerplatine und Inverter gestört',
  x0094: 'Kommunikation zwischen Steuerplatine und Inverter gestört',
  x0095: 'Inverter: Sammelfehler 1',
  x0096: 'Inverter: Sammelfehler 2',
  x0097: 'Inverter: Sammelfehler 1',
  x0098: 'Inverter: Sammelfehler 2',
  x0099: 'Ölsumpffühler liefert unzulässigen Wert',
  x0100: 'Niederdruck zu lange unter der Grenze',
  x0101: 'Niederdruck zu lange über der Grenze',
  x0102: 'Verdichter außerhalb der Einsatzgrenze',
  x0103: 'Hochdruck zu lange unter der Grenze',
  x0104: 'Hochdruck zu lange über der Grenze',
  x0105: 'Verdichter außerhalb der Einsatzgrenze',
  x0124: 'Volumenstrom beim Abtauen zu gering',
  x0133: 'Ventilator dreht nicht',
  x0135: 'Inverter: Eingangsstrom begrenzt',
  x0136: 'Inverter: Ausgangsstrom begrenzt',
  x0137: 'Inverter: Phase fehlt',
  x0138: 'Inverter: Leistungsmodul',
  x0139: 'Inverter: Netzspannungssensor',
  x0140: 'Inverter: Strommessung Motor',
  x0141: 'Inverter: Strommessung PFC',
  x0143: 'Inverter: Messung Motorwiderstand',
  x0144: 'Inverter: Wiederanlauf',
  x0145: 'Inverter: Abschaltung wegen Motorüberstrom',
  x0148: 'Inverter: Kurzschluss an den Motorphasen',
  x0149: 'Inverter: SVM-Funktion',
  x0308: 'Inverter: Sammelfehler 3',
  x0420: 'Verdichtermodul: Kurzschluss Motorphase',
  x0421: 'Verdichtermodul: Kommunikation gestört',
  x0424: 'Verdichtermodul: Kurzschluss Ventilator',
  x0426: 'Verdichtermodul: PFC-Temperatur unplausibel',
  x0427: 'Verdichtermodul: PFC über 100 °C',
  x0428: 'Verdichtermodul: PFC fehlerhaft',
  x0429: 'Verdichtermodul: Kondensator-Kurzschluss',
  x0458: 'Inverter: Sammelfehler 4',
  x0468: 'Ölsumpf zu heiß',
  x0495: 'Zu wenig Volumenstrom zum Start des Kühlbetriebs',
  x0496: 'Umschaltventil hat nicht geschaltet',
  x0500: 'Umwälzpumpe ließ sich beim Sicherheitstest nicht abschalten',
  x0501: 'Sicherheitsventil lässt sich bei der Funktionsprüfung nicht verfahren',
  x0502: 'Kein Volumenstrom bei der Funktionsprüfung',
  x0503: 'Gaswarnung der Propanerkennung',
  x0504: 'Steuerplatine hat ein Update durchgeführt',
  x0506: 'Update der Steuerplatine fehlgeschlagen',
  x0509: 'Keine Verbindung zur Propanerkennung',
  x0513: 'Funktionstest nicht möglich, Verbindung zum Außengerät gestört',
};
const LOCKED = new Set(['50003', '50004', '50015', '50029', '50047', '50495', '50501', '50502']);
// Endziffern, bei denen Kältemittel in den Heizkreis gelangt sein kann
const NO_VENTING = new Set(['0003', '0047', '0503']);
const VENT_WITH_CARE = new Set(['10503', '20033']);

function describeError(code) {
  const text = ERRORS[code] ?? (/^\d{5}$/.test(code) ? ERRORS[`x${code.slice(1)}`] : undefined);
  if (!text) return { text: '', hint: 'Bedeutung bitte am Gerät oder im Handbuch nachsehen.' };
  let hint = 'Beheben darf das nur Fachpersonal. Näheres steht im Handbuch des Innengeräts, Kapitel 10.2.';
  if (LOCKED.has(code)) hint = `Mehrfach aufgetreten, die Wärmepumpe ist verriegelt. ${hint}`;
  if (code === '40' || code === '41') hint = `Nach drei Warnungen verriegelt die Anlage. ${hint}`;
  if (VENT_WITH_CARE.has(code)) hint = `Vor dem Entlüften Kapitel 5.2 im Handbuch lesen: Im Heizwasser kann brennbares Kältemittel sein. ${hint}`;
  else if (code.length === 5 && NO_VENTING.has(code.slice(1))) hint = `Keine Heizkörper entlüften: Im Heizwasser kann brennbares Kältemittel sein. ${hint}`;
  return { text, hint };
}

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
const clock = (t) => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const duration = (ms) => {
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min} min`;
  return min % 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min / 60} h`;
};

/* ---------- Auswertung: Zustände -> Modell ---------- */
/* Grundlage für das Schema und für das 24-Stunden-Band. `state` liefert den Zustand zu einem Schlüssel aus `entities`. */
function readOperation(state, config) {
  const codeText = tail(state('status'));
  const code = /^\d+$/.test(codeText) ? Number(codeText) : -1;
  // In der Standzeit hinkt die Leistungsmessung kurz nach, der Verdichter steht aber.
  const running =
    code !== CODE.STANDSTILL && ((num(state('modulation')) ?? 0) > 0 || (num(state('power')) ?? 0) >= config.running_above);
  const heater = tail(state('heater_1')) === '1' || tail(state('heater_2')) === '1';
  const producing = running || heater;
  const isHotWater = CODE.HOT_WATER.includes(code);

  let phase = null;
  if (isHotWater) phase = 'hot_water';
  else if (CODE.DEFROST.includes(code)) phase = 'defrost';
  else if (code === CODE.STANDSTILL) phase = 'standstill';
  else if (code >= 0) phase = producing ? 'heating' : code === CODE.HEATING ? 'pause' : 'other';
  return { code, running, heater, producing, isHotWater, phase };
}

function readFloor(floor, stateOf) {
  const state = (id) => stateOf(id)?.state;

  let temperature = num(state(floor.temperature));
  if (!floor.temperature) {
    const values = floor.rooms.map((r) => num(state(r.entity))).filter((v) => v !== null);
    temperature = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  }

  let known = false;
  let active = 0;
  const demanding = new Set(); // Namen der Räume, deren Heizkörper Wärme anfordern
  const count = (r) => {
    active += 1;
    demanding.add(r.room);
  };
  for (const r of floor.radiators) {
    if (r.above !== undefined) {
      // Gemessene Ventilöffnung
      const opening = num(state(r.entity));
      if (opening === null) continue;
      known = true;
      if (opening > r.above) count(r);
    } else {
      // Raumregelung fordert Wärme an und das Thermostat ist eingeschaltet
      const demand = stateOf(r.demand ?? r.entity);
      if (!demand || missing(demand.state)) continue;
      known = true;
      if (demand.attributes?.hvac_action === 'heating' && !missing(state(r.entity)) && state(r.entity) !== 'off') count(r);
    }
  }
  return {
    temperature,
    active: known ? active : null,
    rooms: floor.rooms.map((r) => ({ demand: demanding.has(r.name), window: readWindow(r.windows, stateOf) })),
    window: readWindow(floor.windows, stateOf),
  };
}

/* Ein Raum gilt als offen, sobald ein Fenster offen ist. Fehlt ein Kontakt, ist "zu" nicht sicher. */
const WINDOW_OPEN = new Set(['on', 'open', 'tilted', 'opening', 'closing']);
const WINDOW_CLOSED = new Set(['off', 'closed']);
function readWindow(ids, stateOf) {
  if (!ids.length) return null;
  const state = (id) => stateOf(id)?.state;
  const open = ids.filter((id) => WINDOW_OPEN.has(state(id)));
  if (open.length) return { state: 'open', entity: open[0], text: open.length > 1 ? `${open.length} Fenster offen` : 'Fenster offen' };
  const silent = ids.filter((id) => !WINDOW_CLOSED.has(state(id)));
  if (!silent.length) return { state: 'closed', entity: ids[0], text: 'Fenster geschlossen' };
  return { state: 'unknown', entity: silent[0], text: ids.length > 1 ? `${silent.length} von ${ids.length} Fensterkontakten ohne Daten` : 'Fensterkontakt ohne Daten' };
}

function readAlarms(state, entities, offline) {
  const alarms = [];
  if (offline) {
    alarms.push({ entity: entities.status, title: 'Keine Daten von der Wärmepumpe', text: 'Home Assistant erreicht die Anlage gerade nicht. Die Werte unten fehlen deshalb.' });
  }
  const add = (key, word, warn) => {
    const { text, hint } = describeError(tail(state(key)));
    alarms.push({ entity: entities[key], warn, title: `${word} ${tail(state(key))}${text ? `: ${text}` : ''}`, text: hint });
  };
  const error = tail(state('error'));
  if (error && error !== NO_ERROR) {
    add('error', 'Fehler', false);
  } else if (tail(state('error_free')) === '0' || tail(state('fault')) === '0') {
    alarms.push({
      entity: tail(state('error_free')) === '0' ? entities.error_free : entities.fault,
      title: 'Störung an der Wärmepumpe',
      text: 'Es wird kein Fehlercode übertragen. Bitte am Gerät nachsehen.',
    });
  }
  const warning = tail(state('warning'));
  if (warning && warning !== NO_ERROR) add('warning', 'Warnung', true);
  return alarms;
}

function readModel(config, stateOf, statusText) {
  const e = config.entities;
  const state = (key) => stateOf(e[key])?.state;
  const { code, running, heater, producing, isHotWater, phase } = readOperation(state, config);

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
  return {
    running, heater, producing, hotWater, heating, pause, circulating, status, floors, phase,
    alarms: readAlarms(state, e, offline),
    fan: running && !CODE.DEFROST.includes(code),
    tap: circulation === null ? null : circulation >= config.circulation_above,
  };
}

/* ---------- 24-Stunden-Band ---------- */
const HISTORY_KEYS = ['status', 'modulation', 'power', 'heater_1', 'heater_2'];
const SHORTEST = 60000; // kürzere Abschnitte entstehen nur, weil Sensoren nacheinander eintreffen

function join(segments, absorb) {
  const out = [];
  for (const s of segments) {
    const last = out[out.length - 1];
    if (last && (last.value === s.value || absorb(s))) last.end = s.end;
    else out.push({ ...s });
  }
  return out;
}

/* Fügt erst gleiche Nachbarn zusammen und schlägt danach sehr kurze Abschnitte dem vorherigen zu. */
function condense(segments) {
  return join(join(segments, () => false), (s) => s.end - s.start < SHORTEST);
}

function buildTimeline(history, config, start, end) {
  const events = [];
  for (const key of HISTORY_KEYS) {
    for (const row of history[config.entities[key]] ?? []) {
      events.push({ t: Math.max(start, (row.lu ?? row.lc) * 1000), key, state: row.s });
    }
  }
  events.sort((a, b) => a.t - b.t);
  const now = {};
  const phases = [];
  const runs = [];
  events.forEach((ev, i) => {
    now[ev.key] = ev.state;
    const until = Math.min(end, events[i + 1]?.t ?? end);
    if (until <= ev.t) return;
    const { phase, running } = readOperation((key) => now[key], config);
    phases.push({ start: ev.t, end: until, value: phase });
    // In einer Datenlücke gilt der letzte bekannte Zustand weiter, sonst zählt sie als Verdichterstart.
    const known = phase && !(missing(now.modulation) && missing(now.power));
    if (known) runs.push({ start: ev.t, end: until, value: running });
  });
  const segments = condense(phases).filter((s) => s.value);
  const totals = {};
  for (const s of segments) totals[s.value] = (totals[s.value] ?? 0) + s.end - s.start;
  const starts = condense(runs).filter((s, i) => i > 0 && s.value).length;
  return { start, end, segments, totals, starts };
}

function ticks(start, end, step) {
  const list = [];
  const d = new Date(start);
  d.setMinutes(0, 0, 0);
  do d.setHours(d.getHours() + 1);
  while (d.getHours() % step);
  for (; d.getTime() < end; d.setHours(d.getHours() + step)) {
    const at = (d.getTime() - start) / (end - start);
    if (at > 0.03 && at < 0.97) list.push({ at, text: clock(d.getTime()) });
  }
  return list;
}

/* ---------- Geometrie ----------
 * Zwei Zeichnungen: breit (Etagen rechts) und schmal fürs Handy (Etagen untereinander).
 * Rohre sind [Farbe, fließt, Pfad]; die Pfadrichtung ist die Fließrichtung.
 */
function stack(floors, top, gap) {
  let y = top;
  const boxes = floors.map((f) => {
    const h = f.rooms.length ? 108 + 24 * f.rooms.length : 112;
    const box = { y, h, supply: y + 30, back: y + 80 };
    y += h + gap;
    return box;
  });
  return { boxes, bottom: y - gap };
}

const helpers = (m) => {
  const open = m.floors.map((f) => f.open);
  return {
    open,
    any: open.some(Boolean),
    from: (i) => open.slice(i).some(Boolean),
    upTo: (i) => open.slice(0, i + 1).some(Boolean),
    c: m.circulating,
    main: m.producing || m.pause,
    tap: m.tap === true,
  };
};

const WIDE = {
  name: 'wide',
  layout(floors) {
    const { boxes, bottom } = stack(floors, 40, 16);
    return { boxes, note: bottom + 24, taps: Math.max(568, bottom + 68) };
  },
  pipes(m, geo) {
    const { open, any, from, upTo, c, main, tap } = helpers(m);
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
      if (i > 0) list.push(['vl', c && from(i), `M870 ${geo.boxes[i - 1].supply}V${b.supply}`]);
      list.push(['vl', c && open[i], `M870 ${b.supply}H897`]);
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
      ['ww', tap, `M752 345H790V${geo.taps + 22}H897`],
      ['zi', tap, `M900 ${geo.taps + 48}H765V480H753`],
      ['kw', false, `M665 ${geo.taps + 57}V553`],
    );
    return list;
  },
  svg(config, geo) {
    const e = config.entities;
    const l = config.labels;
    const t = geo.taps;
    return `<svg class="wide" viewBox="8 28 1206 ${t + 42}" role="group" aria-label="Schema der Heizungsanlage">${TANK_FILL}
<rect class="box" x="15" y="130" width="190" height="270" rx="14"/>
<rect class="box" x="300" y="120" width="205" height="270" rx="14" stroke-dasharray="6 5"/>${small(314, 142, 'Innengerät', 'start')}
<rect class="box" x="590" y="180" width="160" height="105" rx="12"/>
<rect class="box" x="590" y="300" width="160" height="250" rx="12"/><rect x="591" y="301" width="158" height="248" rx="11" fill="url(#tank)"/>
<g data-id="pipes"></g>
<path class="coil" data-id="coil" d="M590 380H610L630 402L606 424L630 446L606 468L630 490L610 520H590"/>
${pumpSvg('mainPump', 'Umwälzpumpe', 340, 190, 1.13, 90)}${small(340, 226, 'Pumpe')}
<g class="heater" data-id="heater"><rect class="part" x="376" y="175" width="60" height="30" rx="5"/></g><path class="sym" d="M408 178L399 192H405L402 202L413 187H407Z"/>
${value({ id: 'heaterText', entity: e.heater_1, x: 406, y: 226, name: 'E-Heizung', w: 72, cls: 's' })}
<path class="part" d="M457 180L470 190L457 200ZM483 180L470 190L483 200ZM460 203L470 190L480 203Z"/>
<path class="part" d="M420 327L430 340L440 327ZM420 353L430 340L440 353ZM417 330L430 340L417 350Z"/>
<path class="part" d="M780 128H800L780 150H800Z"/>${small(774, 136, 'Überström-', 'end')}${small(774, 152, 'ventil', 'end')}
${title(110, 158, l.heat_pump)}${fan(110, 245, 1)}
${value({ id: 'status', entity: e.status, x: 110, y: 342, name: 'Betriebsanzeige', w: 170, cls: 't' })}
${value({ id: 'power', entity: e.power, x: 62, y: 374, name: 'Leistungsaufnahme Wärmepumpe' })}
${value({ id: 'modulation', entity: e.modulation, x: 158, y: 374, name: 'Leistungsanforderung', w: 70 })}
${value({ id: 'intake', entity: e.intake, x: 110, y: 114, name: 'Luftansaugtemperatur Wärmepumpe', w: 160, prefix: 'Ansaugluft ' })}
${value({ id: 'outdoor', entity: e.outdoor, x: 110, y: 84, name: 'Außentemperatur an der Wärmepumpe', w: 140, prefix: 'Außen ' })}
${small(252, 152, 'Vorlauf')}${small(252, 388, 'Rücklauf')}
${value({ id: 'supply', entity: e.supply, x: 252, y: 174, name: 'Vorlauf Wärmepumpe' })}
${value({ id: 'return', entity: e.return, x: 252, y: 368, name: 'Rücklauf Wärmepumpe' })}
${value({ id: 'circuit_setpoint', entity: e.circuit_setpoint, x: 690, y: 54, name: 'Vorlauf-Solltemperatur Heizkreis', w: 190, prefix: 'Vorlauf-Soll ' })}
${title(670, 228, l.buffer)}${small(670, 249, 'im Rücklauf')}
${title(670, 328, 'Warmwasser')}${small(670, 348, l.tank)}
${value({ id: 'hot_water', entity: e.hot_water, x: 690, y: 438, name: 'Warmwassertemperatur', w: 100, cls: 'big' })}
${value({ id: 'hot_water_setpoint', entity: e.hot_water_setpoint, x: 690, y: 466, name: 'Warmwasser-Solltemperatur', w: 100, cls: 'n', prefix: 'Soll ' })}
${small(655, t + 32, 'Kaltwasser', 'end')}
${pumpSvg('pump', 'Zirkulationspumpe', 835, t + 48, 1, -90)}
<rect class="box" x="900" y="${t}" width="306" height="64" rx="12"/><text class="t" x="914" y="${t + 27}">Zapfstellen</text>
${value({ id: 'circulation', entity: e.circulation, x: 914, y: t + 51, name: 'Leistung Zirkulationspumpe', w: 170, cls: 'n', a: 'start' })}
${config.floors.map((f, i) => floorSvg(f, i, config.floors, geo.boxes[i], 900, 306)).join('')}
${noteSvg(config, 902, geo.note)}</svg>`;
  },
};

const NARROW = {
  name: 'narrow',
  layout(floors) {
    const { boxes, bottom } = stack(floors, 572, 14);
    return { boxes, note: bottom + 22 };
  },
  pipes(m, geo) {
    const { open, any, from, c, main, tap } = helpers(m);
    const JOIN = 377; // Höhe des Überströmventils
    const list = [];
    geo.boxes.forEach((b, i) => {
      const above = geo.boxes[i - 1];
      list.push(
        ['rl', c && open[i], `M330 ${b.back}H350`],
        ['rl', c && from(i), `M350 ${b.back}V${above ? above.back : JOIN}`],
        ['vl', c && from(i), `M388 ${above ? above.supply : JOIN}V${b.supply}`],
        ['vl', c && open[i], `M388 ${b.supply}H333`],
      );
    });
    list.push(
      ['rl', c, `M350 ${JOIN}V323H333`],
      ['rl', c, 'M270 296V223H190'],
      ['rl', m.hotWater, 'M165 432H190V223'],
      ['rl', main, 'M190 223H163'],
      ['vl', c && !any, `M388 ${JOIN}H353`],
      ['vl', m.hotWater, 'M328 128V276H40V305'],
      ['vl', c, `M328 128H388V${JOIN}`],
      ['vl', main, 'M160 128H328'],
      ['ww', tap, 'M60 471V495'],
      ['zi', tap, 'M130 498V471'],
    );
    return list;
  },
  svg(config, geo) {
    const e = config.entities;
    const l = config.labels;
    return `<svg class="narrow" viewBox="4 0 392 ${geo.note + 12}" role="group" aria-label="Schema der Heizungsanlage">${TANK_FILL}
<rect class="box" x="10" y="58" width="150" height="200" rx="14"/>
<rect class="box" x="172" y="58" width="174" height="200" rx="14" stroke-dasharray="6 5"/>${small(182, 77, 'Innengerät', 'start')}
<rect class="box" x="205" y="296" width="125" height="54" rx="12"/>
<rect class="box" x="10" y="308" width="155" height="160" rx="12"/><rect x="11" y="309" width="153" height="158" rx="11" fill="url(#tank)"/>
<rect class="box" x="10" y="498" width="320" height="50" rx="12"/>
<g data-id="pipes"></g>
<path class="coil" data-id="coil" d="M40 308V357L28 369L52 381L28 393L52 405L40 417V432H165"/>
${pumpSvg('mainPump', 'Umwälzpumpe', 205, 128, 0.95, 90)}
<g class="heater" data-id="heater"><rect class="part" x="232" y="115" width="50" height="26" rx="5"/></g><path class="sym" d="M259 117L250 129H256L253 139L264 126H258Z"/>
${small(205, 160, 'Pumpe')}${value({ id: 'heaterText', entity: e.heater_1, x: 265, y: 160, name: 'E-Heizung', w: 72, cls: 's', h: 24 })}
<path class="part" d="M315 118L328 128L315 138ZM341 118L328 128L341 138ZM318 141L328 128L338 141Z"/>
<path class="part" d="M180 236L190 223L200 236ZM203 213L190 223L203 233ZM177 213L190 223L177 233Z"/>
<path class="part" d="M361 368L377 386V368L361 386Z"/>${small(343, 382, 'Überströmventil', 'end')}
${title(85, 83, l.heat_pump)}${fan(85, 139, 0.68)}
${value({ id: 'status', entity: e.status, x: 85, y: 212, name: 'Betriebsanzeige', w: 148, cls: 't status' })}
${value({ id: 'power', entity: e.power, x: 47, y: 241, name: 'Leistungsaufnahme Wärmepumpe', w: 70 })}
${value({ id: 'modulation', entity: e.modulation, x: 125, y: 241, name: 'Leistungsanforderung', w: 62 })}
${value({ id: 'outdoor', entity: e.outdoor, x: 85, y: 20, name: 'Außentemperatur an der Wärmepumpe', w: 150, prefix: 'Außen ', h: 25 })}
${value({ id: 'intake', entity: e.intake, x: 85, y: 46, name: 'Luftansaugtemperatur Wärmepumpe', w: 150, prefix: 'Ansaugluft ', h: 25 })}
${value({ id: 'supply', entity: e.supply, x: 182, y: 104, name: 'Vorlauf Wärmepumpe', w: 134, a: 'start', prefix: 'Vorlauf ' })}
${value({ id: 'return', entity: e.return, x: 182, y: 200, name: 'Rücklauf Wärmepumpe', w: 138, a: 'start', prefix: 'Rücklauf ' })}
${title(268, 320, l.buffer)}${small(268, 339, 'im Rücklauf')}
${value({ id: 'circuit_setpoint', entity: e.circuit_setpoint, x: 272, y: 418, name: 'Vorlauf-Solltemperatur Heizkreis', w: 152, prefix: 'Vorlauf-Soll ' })}
${title(104, 333, 'Warmwasser')}${small(104, 351, l.tank)}
${value({ id: 'hot_water', entity: e.hot_water, x: 108, y: 392, name: 'Warmwassertemperatur', w: 100, cls: 'big' })}
${value({ id: 'hot_water_setpoint', entity: e.hot_water_setpoint, x: 108, y: 417, name: 'Warmwasser-Solltemperatur', w: 100, cls: 'n', prefix: 'Soll ', h: 24 })}
${pumpSvg('pump', 'Zirkulationspumpe', 130, 483, 0.72, 0)}
<text class="t" x="24" y="529">Zapfstellen</text>
${value({ id: 'circulation', entity: e.circulation, x: 318, y: 529, name: 'Leistung Zirkulationspumpe', w: 160, cls: 'n', a: 'end' })}
${config.floors.map((f, i) => floorSvg(f, i, config.floors, geo.boxes[i], 10, 320)).join('')}
${noteSvg(config, 12, geo.note)}</svg>`;
  },
};

/* ---------- SVG-Bausteine ---------- */
const TANK_FILL = '<defs><linearGradient id="tank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0871b" stop-opacity=".34"/><stop offset="1" stop-color="#2496a5" stop-opacity=".2"/></linearGradient></defs>';
const small = (x, y, text, a = 'middle') => `<text class="s" x="${x}" y="${y}" text-anchor="${a}">${esc(text)}</text>`;
const title = (x, y, text) => `<text class="t" x="${x}" y="${y}" text-anchor="middle">${esc(text)}</text>`;
const noteSvg = (config, x, y) => (config.floors.some((f) => f.radiators.length) ? small(x, y, config.labels.note, 'start') : '');

function value({ id, entity, x, y, name, w = 80, cls = '', a = 'middle', h = 30, prefix = '' }) {
  const left = x - (a === 'middle' ? w / 2 : a === 'end' ? w : 0);
  const click = entity ? ` data-e="${esc(entity)}" role="button" tabindex="0"` : '';
  return `<g class="k" data-id="${id}" data-name="${esc(name)}" data-prefix="${prefix}"${click}><title>${esc(name)}</title><rect x="${left}" y="${y - 6 - Math.floor(h / 2)}" width="${w}" height="${h}" rx="6"/><text x="${x}" y="${y}" text-anchor="${a}" class="${cls}"></text></g>`;
}

function fan(x, y, scale) {
  const blades = [0, 72, 144, 216, 288]
    .map((w) => `<path transform="rotate(${w})" d="M-4 -5C-20 -23 -18 -49 0 -58C16 -53 16 -27 4 -5Z"/>`)
    .join('');
  // Der unsichtbare Kreis gibt der Drehung einen festen Mittelpunkt.
  return `<circle class="part" cx="${x}" cy="${y}" r="${66 * scale}"/><g transform="translate(${x} ${y}) scale(${scale})"><g class="fan" data-id="fan"><circle r="60" fill="none"/>${blades}<circle r="10"/></g></g>`;
}

/* Pumpe: im Stillstand das Pumpensymbol (zeigt in Fließrichtung), im Betrieb ein drehendes Laufrad. */
function pumpSvg(id, name, x, y, scale, angle) {
  const wheel = [0, 120, 240].map((w) => `<path transform="rotate(${w})" d="M0 0C-1 -5 2 -9 8 -9C9 -4 6 0 0 0Z"/>`).join('');
  return `<g class="pump ${id}" data-id="${id}" transform="translate(${x} ${y}) scale(${scale})"><title>${name}</title><circle class="part" r="15"/><path class="sym still" transform="rotate(${angle})" d="M-8 6H8L0 -9Z"/><g class="wheel"><circle r="12" fill="none"/>${wheel}</g></g>`;
}

/* Fenstersymbol, 18 x 18, Mittelpunkt bei x/y. Zustand als Klasse: closed, open, unknown. */
function windowSvg(id, x, y) {
  return `<g class="window" data-id="${id}" role="button" tabindex="0" transform="translate(${x} ${y})"><title></title><rect class="hit" x="-12" y="-11" width="24" height="22" rx="5"/><rect class="frame" x="-8" y="-8" width="16" height="16" rx="1.5"/><path class="bars" d="M0 -8V8M-8 0H8"/><path class="sash" d="M-8 -8L2 -5V11L-8 8Z"/><text class="ask" y="5" text-anchor="middle">?</text></g>`;
}

const FLAME = 'M0 -8C1 -4 5 -2 5 3A5 5 0 0 1 -5 3C-5 0 -3 -1 -3 -4C-1 -3 0 -5 0 -8Z';

function houseSvg(index, floors) {
  const step = 54 / floors.length;
  const cellar = floors.findIndex((f) => f.underground);
  const ground = 24 + step * (cellar < 0 ? floors.length : cellar);
  const levels = floors.map((_, i) => `<rect class="${i === index ? 'level' : 'empty'}" x="8" y="${24 + step * i}" width="48" height="${step}"/>`).join('');
  return `<path d="M2 24L32 3L62 24Z"/>${levels}<path d="M-2 ${ground}H8M56 ${ground}H66"/>`;
}

/* Staucht lange Raumnamen auf den freien Platz. Gemessen wird in der fetten Schrift der Wärmeanforderung. */
let pen;
function fitted(text, room) {
  pen ??= document.createElement('canvas').getContext('2d');
  pen.font = '600 15px Roboto, "Segoe UI", sans-serif';
  return pen.measureText(text).width > room ? ` textLength="${room}" lengthAdjust="spacingAndGlyphs"` : '';
}

function floorSvg(f, i, floors, box, x, w) {
  const info = f.info ?? (f.rooms.length > 1 ? `Ø aus ${f.rooms.length} Räumen` : '');
  const first = f.radiators[0];
  const right = w - 10;
  const windows = f.rooms.some((r) => r.windows.length);
  const rooms = f.rooms
    .map((r, n) => {
      const y = 119 + 24 * n;
      const end = windows ? right - 24 : right;
      return `<g class="room" data-id="f${i}d${n}"><title></title><path class="flame" transform="translate(74 ${y - 4})" d="${FLAME}"/><text class="n" x="86" y="${y}"${fitted(r.name, end - 144)}>${esc(r.name)}</text></g>${value({ id: `f${i}r${n}`, entity: r.entity, x: end, y, name: `Temperatur ${r.name}`, w: 60, cls: 'n', a: 'end', h: 23 })}${r.windows.length ? windowSvg(`f${i}w${n}`, right - 9, y - 5) : ''}`;
    })
    .join('');
  return `<g transform="translate(${x} ${box.y})"><rect class="box" width="${w}" height="${box.h}" rx="12"/>
<g class="house" data-id="f${i}house" transform="translate(12 22)">${houseSvg(i, floors)}</g>
${info ? `<text class="t" x="86" y="30">${esc(f.name)}</text>` : ''}<g class="room" data-id="f${i}d"><title></title>${info ? `<text class="s" x="86" y="49">${esc(info)}</text>` : `<text class="t" x="86" y="30">${esc(f.name)}</text>`}<path class="flame after" d="${FLAME}"/></g>
${value({ id: `f${i}t`, entity: f.temperature, x: right, y: 37, name: `${f.rooms.length > 1 ? 'Durchschnittstemperatur' : 'Temperatur'} ${f.name}`, w: 86, cls: 'big', a: 'end' })}
${f.radiators.length ? value({ id: `f${i}n`, entity: f.count_entity ?? first?.demand ?? first?.entity, x: 86, y: 82, name: `Heizkörper aktiv ${f.name}`, w: right - 86, cls: 'n', a: 'start' }) : ''}
${f.windows.length ? windowSvg(`f${i}w`, right - 9, 57) : ''}
${f.rooms.length ? `<path class="line" d="M86 97H${right}"/>` : ''}${rooms}</g>`;
}

function pipesSvg(list, slow) {
  let out = '';
  // Stehende Rohre zuerst, damit fließende an Kreuzungen oben liegen.
  for (const flowing of [false, true]) {
    for (const color of ['rl', 'vl', 'ww', 'zi', 'kw']) {
      const group = list.filter((p) => p[0] === color && p[1] === flowing);
      out += group.map((p) => `<path class="halo" d="${p[2]}"/>`).join('');
      for (const p of group) {
        out += `<path class="r ${color}${flowing ? '' : ' off'}" d="${p[2]}"/>`;
        if (flowing) out += `<path class="f${slow && (color === 'rl' || color === 'vl') ? ' slow' : ''}" d="${p[2]}"/>`;
      }
    }
  }
  return out;
}

/* ---------- Kennzahlen und Band unter dem Schema ---------- */
const TILES = [
  { key: 'cop_month', label: 'Arbeitszahl Monat', digits: 2, unit: '' },
  { key: 'cop_yesterday', label: 'Arbeitszahl gestern', digits: 2, unit: '' },
  { key: 'electricity_today', label: 'Strom heute', digits: 0, unit: ' kWh' },
  { key: 'heat_today', label: 'Wärme heute', digits: 0, unit: ' kWh' },
];

function panelHtml(config) {
  const e = config.entities;
  const tiles = TILES.filter((t) => e[t.key])
    .map((t) => `<button class="tile" data-id="${t.key}" data-e="${esc(e[t.key])}"><span>${t.label}</span><b></b></button>`)
    .join('');
  const band = config.history
    ? `<div class="band" data-id="band" hidden><div class="head"><button class="plain" data-e="${esc(e.status)}">Letzte 24 Stunden</button><span data-id="starts"></span></div>
<div class="strip" data-id="strip" role="img" tabindex="0"></div><div class="ticks" data-id="ticks"></div><div class="legend" data-id="legend"></div><div class="tip" data-id="tip" role="status" hidden></div></div>`
    : '';
  return tiles || band ? `<div class="panel">${tiles ? `<div class="tiles">${tiles}</div>` : ''}${band}</div>` : '';
}

const STYLE = `
:host{display:block}
.wrap{--vl:#d9483b;--rl:#3a80c9;--ww:#e0871b;--zi:#9560bf;--kw:#2496a5;--glow:#f59e0b;--bg:var(--ha-card-background,var(--card-background-color,#fff));padding:16px;color:var(--primary-text-color,#1f2937)}
.wrap{--heating:#f47230;--hot_water:#6a4ce2;--defrost:#00b894;--pause:color-mix(in srgb,currentColor 20%,var(--bg));--standstill:color-mix(in srgb,currentColor 55%,var(--bg));--other:color-mix(in srgb,currentColor 35%,var(--bg))}
.wrap{--demand:#b45309;--open:#1d6fc4}
.wrap.dark{--demand:#f59e0b;--open:#5aa9f0;--heating:#e76624;--hot_water:#9887ef;--defrost:#00a888}
.wrap.small{padding:10px 8px}
svg{display:block;width:100%;height:auto;margin:0 auto;font-family:inherit}
svg.wide{max-width:1400px}
svg.narrow{max-width:520px}
text{fill:currentColor;font-size:15px}
.t{font-size:17px;font-weight:600}
.s{font-size:13px;fill:var(--secondary-text-color,#6b7280)}
.big{font-size:23px;font-weight:600}
.narrow .status{font-size:16px}
.narrow .s{font-size:14px}
.warm text{font-weight:600}
.box{fill:color-mix(in srgb,currentColor 4%,var(--bg));stroke:color-mix(in srgb,currentColor 24%,var(--bg));stroke-width:1.5}
.part{fill:var(--bg);stroke:color-mix(in srgb,currentColor 60%,var(--bg));stroke-width:1.8}
.sym{fill:color-mix(in srgb,currentColor 60%,var(--bg))}
.halo{fill:none;stroke:var(--bg);stroke-width:12}
.r{--c:var(--vl);fill:none;stroke:var(--c);stroke-width:6;stroke-linejoin:round;stroke-linecap:round}
.r.rl{--c:var(--rl)}.r.ww{--c:var(--ww)}.r.zi{--c:var(--zi)}.r.kw{--c:var(--kw)}
.r.off{stroke:color-mix(in srgb,var(--c) 38%,var(--bg))}
.f{fill:none;stroke:#fff;stroke-opacity:.85;stroke-width:2.4;stroke-linecap:round;stroke-dasharray:7 17;animation:flow 1.5s linear infinite}
.f.slow{animation-duration:6s}
.coil{fill:none;stroke:color-mix(in srgb,var(--vl) 40%,var(--bg));stroke-width:4;stroke-linejoin:round}
.coil.on{stroke:var(--vl)}
.line{fill:none;stroke:color-mix(in srgb,currentColor 18%,var(--bg));stroke-width:1}
.fan{fill:color-mix(in srgb,currentColor 45%,var(--bg));transform-box:fill-box;transform-origin:center}
.fan.on{fill:var(--glow);animation:spin 3s linear infinite}
.house path,.house rect{fill:none;stroke:color-mix(in srgb,currentColor 45%,var(--bg));stroke-width:2;stroke-linejoin:round}
.house .level{fill:color-mix(in srgb,currentColor 30%,var(--bg))}
.house.waiting path,.house.waiting rect{stroke:color-mix(in srgb,var(--glow) 55%,var(--bg))}
.house.waiting .level{fill:color-mix(in srgb,var(--glow) 38%,var(--bg))}
.house.on path,.house.on rect{stroke:var(--glow)}
.house.on .level{fill:var(--glow)}
.house.on{filter:drop-shadow(0 0 7px var(--glow))}
.room text{transition:fill .6s}
.room.on text{fill:var(--demand);font-weight:600}
.flame{fill:var(--demand);opacity:0;transition:opacity .6s}
.room.on .flame{opacity:1}
.window{cursor:pointer;outline:none}
.window .hit{fill:transparent}
.window:hover .hit,.window:focus-visible .hit{fill:color-mix(in srgb,currentColor 12%,transparent)}
.window:focus-visible .hit{stroke:currentColor;stroke-width:1.5}
.window .frame,.window .bars{fill:none;stroke:color-mix(in srgb,currentColor 50%,var(--bg));stroke-width:1.6}
.window .sash,.window .ask{display:none}
.window.open .frame{stroke:var(--open)}
.window.open .bars{display:none}
.window.open .sash{display:inline;fill:color-mix(in srgb,var(--open) 40%,var(--bg));stroke:var(--open);stroke-width:1.6;stroke-linejoin:round}
.window.unknown .frame{stroke-dasharray:3 2}
.window.unknown .bars{display:none}
.window.unknown .ask{display:inline;font-size:13px;font-weight:600}
.pump{--c:var(--zi)}.pump.mainPump{--c:var(--vl)}
.pump .wheel{display:none;fill:var(--c);transform-box:fill-box;transform-origin:center}
.pump.on .part{stroke:var(--c)}
.pump.on .still{display:none}
.pump.on .wheel{display:inline;animation:spin 1.2s linear infinite}
.pump.slow .wheel{animation-duration:4.8s}
.heater.on rect{fill:var(--glow);stroke:var(--glow)}
.k rect{fill:transparent}
.k[data-e]{cursor:pointer;outline:none}
.k[data-e]:hover rect,.k[data-e]:focus-visible rect{fill:color-mix(in srgb,currentColor 12%,transparent)}
.k[data-e]:focus-visible rect{stroke:currentColor;stroke-width:1.5}
button{color:inherit;font:inherit;text-align:left;cursor:pointer}
button:focus-visible,.strip:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.alarm{display:flex;flex-direction:column;gap:2px;width:100%;box-sizing:border-box;margin:0 0 12px;padding:12px 14px;border:0;border-left:5px solid var(--error-color,#db4437);border-radius:8px;background:color-mix(in srgb,var(--error-color,#db4437) 14%,var(--bg))}
.alarm.warn{border-left-color:var(--warning-color,#f59e0b);background:color-mix(in srgb,var(--warning-color,#f59e0b) 14%,var(--bg))}
.alarm b{font-size:16px}
.panel{display:flex;flex-direction:column;gap:18px;max-width:1386px;margin:20px auto 4px}
.small .strip i{min-width:3px;box-shadow:none}
.small .strip i.sel{box-shadow:inset 0 0 0 2px var(--primary-text-color,#1f2937)}
.small .panel{max-width:504px;margin-top:14px;padding:0 5px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.tile{display:flex;flex-direction:column;gap:2px;padding:10px 14px;border:1.5px solid color-mix(in srgb,currentColor 24%,var(--bg));border-radius:12px;background:color-mix(in srgb,currentColor 4%,var(--bg))}
.tile:hover{background:color-mix(in srgb,currentColor 12%,var(--bg))}
.tile span{font-size:13px;color:var(--secondary-text-color,#6b7280)}
.tile b{font-size:23px;font-weight:600}
.band{position:relative}
.head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 12px;margin-bottom:8px;font-size:14px}
.plain{padding:0;border:0;background:none;font-size:16px;font-weight:600}
.plain:hover{text-decoration:underline}
.strip{position:relative;height:24px;border-radius:4px;overflow:hidden;background:color-mix(in srgb,currentColor 6%,var(--bg));touch-action:pan-y;cursor:crosshair}
.strip i{position:absolute;top:0;bottom:0;min-width:2px;box-shadow:inset -1px 0 var(--bg)}
.strip i.sel{z-index:1;box-shadow:inset 0 0 0 2px var(--primary-text-color,#1f2937)}
.ticks{position:relative;height:18px;margin-top:4px;font-size:12px;font-variant-numeric:tabular-nums;color:var(--secondary-text-color,#6b7280)}
.ticks span{position:absolute;transform:translateX(-50%)}
.legend{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:6px;font-size:14px}
.legend span{display:inline-flex;align-items:center;gap:6px}
.legend i{width:12px;height:12px;border-radius:3px}
.legend small{font-size:13px;color:var(--secondary-text-color,#6b7280)}
.tip{position:absolute;top:0;padding:4px 8px;border-radius:6px;background:var(--primary-text-color,#1f2937);color:var(--bg);font-size:13px;white-space:nowrap;pointer-events:none}
[hidden]{display:none!important}
@keyframes flow{to{stroke-dashoffset:-24}}
@keyframes spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.f,.fan.on,.pump.on .wheel{animation:none}.room text,.flame{transition:none}}`;

/* ---------- Konfiguration prüfen und ergänzen ---------- */
function normalize(config) {
  if (!config || typeof config.entities !== 'object' || config.entities === null || Array.isArray(config.entities)) {
    throw new Error('Bitte unter "entities" die Entitäten der Wärmepumpe angeben.');
  }
  if (config.floors !== undefined && !Array.isArray(config.floors)) throw new Error('"floors" muss eine Liste sein.');
  const floors = (config.floors ?? []).map((f, i) => {
    if (!f?.name) throw new Error(`Etage ${i + 1}: "name" fehlt.`);
    const list = f.rooms ?? [];
    const radiators = (f.radiators ?? []).map((r) => (typeof r === 'string' ? { entity: r } : r));
    if (!Array.isArray(list) || list.some((r) => !r?.entity || !r?.name)) throw new Error(`${f.name}: Jeder Raum braucht "name" und "entity".`);
    if (radiators.some((r) => !r?.entity)) throw new Error(`${f.name}: Jeder Heizkörper braucht "entity".`);
    const rooms = list.map((r) => ({ ...r, windows: [r.window ?? []].flat() }));
    const stray = radiators.find((r) => r.room !== undefined && !rooms.some((x) => x.name === r.room));
    if (stray) throw new Error(`${f.name}: Der Heizkörper ${stray.entity} nennt den Raum "${stray.room}", der unter "rooms" fehlt.`);
    const twice = radiators.find((r) => r.room !== undefined && rooms.filter((x) => x.name === r.room).length > 1);
    if (twice) throw new Error(`${f.name}: Der Raum "${twice.room}" steht mehrfach unter "rooms".`);
    const windows = [f.window ?? []].flat();
    if ([...windows, ...rooms.flatMap((r) => r.windows)].some((id) => typeof id !== 'string' || !id)) {
      throw new Error(`${f.name}: "window" braucht eine Entität oder eine Liste von Entitäten.`);
    }
    return { ...f, rooms, radiators, windows };
  });
  return {
    ...config,
    floors,
    history: config.history !== false && Boolean(config.entities.status),
    running_above: config.running_above ?? 100,
    circulation_above: config.circulation_above ?? 2,
    labels: { heat_pump: 'Wärmepumpe', buffer: 'Puffer', tank: '', note: 'Gezählt: nur Heizkörper mit Thermostat', ...config.labels },
  };
}

function usedEntities(config) {
  const ids = new Set(Object.values(config.entities));
  for (const f of config.floors) {
    ids.add(f.temperature);
    f.windows.forEach((id) => ids.add(id));
    f.rooms.forEach((r) => [r.entity, ...r.windows].forEach((id) => ids.add(id)));
    f.radiators.forEach((r) => ids.add(r.entity).add(r.demand));
  }
  ids.delete(undefined);
  ids.delete(null);
  return [...ids];
}

/* ---------- Karte ---------- */
const DAY = 24 * 3600 * 1000;
const RELOAD = 5 * 60 * 1000;
const AFTER_CHANGE = 10 * 1000; // so lange braucht Home Assistant, um einen Wechsel zu speichern
const NARROW_BELOW = 840;

class WeishauptHeatpumpCard extends HTMLElement {
  constructor() {
    super();
    this._view = WIDE;
    const root = this.attachShadow({ mode: 'open' });
    root.addEventListener('click', (ev) => this._open(ev.target));
    root.addEventListener('keydown', (ev) => {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('g[role=button]')) {
        ev.preventDefault();
        this._open(ev.target);
      } else if ((ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && ev.target === this._el?.strip) {
        ev.preventDefault();
        this._step(ev.key === 'ArrowRight' ? 1 : -1);
      }
    });
    this._onVisible = () => this._load();
    this._resize = new ResizeObserver((entries) => this._fit(entries[entries.length - 1].contentRect.width));
  }

  connectedCallback() {
    this._resize.observe(this);
    document.addEventListener('visibilitychange', this._onVisible);
    this._timer = setInterval(() => this._load(), RELOAD);
    this._load();
  }

  disconnectedCallback() {
    this._resize.disconnect();
    document.removeEventListener('visibilitychange', this._onVisible);
    clearInterval(this._timer);
    clearTimeout(this._soon);
  }

  setConfig(config) {
    this._config = normalize(config);
    this._ids = usedEntities(this._config);
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card><div class="wrap" data-id="wrap"><div data-id="alarms"></div><div data-id="schema"></div>${panelHtml(this._config)}</div></ha-card>`;
    this._alarmKey = '[]';
    this._timeline = null;
    this._draw();
    this._bindStrip();
    this._load();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (!this._config) return;
    this._update();
    if (first) this._load();
  }

  /* Zeichnung passend zur Breite wählen. Der Abstand zwischen den Schwellen verhindert Hin- und Herspringen. */
  _fit(width) {
    if (!width || !this._config) return;
    const view = width < NARROW_BELOW ? NARROW : width >= NARROW_BELOW + 20 ? WIDE : this._view;
    if (view === this._view) return;
    this._view = view;
    this._draw();
    this._drawBand();
  }

  _draw() {
    this._geo = this._view.layout(this._config.floors);
    this.shadowRoot.querySelector('[data-id=schema]').innerHTML = this._view.svg(this._config, this._geo);
    this._el = {};
    this.shadowRoot.querySelectorAll('[data-id]').forEach((el) => (this._el[el.dataset.id] = el));
    this._el.wrap.classList.toggle('small', this._view === NARROW);
    this._seen = null;
    this._pipeKey = null;
    if (this._hass) this._update();
  }

  _update() {
    const hass = this._hass;
    // Home Assistant liefert bei jeder Änderung im Haus ein neues hass-Objekt. Nur eigene Entitäten zählen.
    const now = this._ids.map((id) => hass.states[id]);
    const dark = Boolean(hass.themes?.darkMode);
    if (this._seen && this._dark === dark && this._formatter === hass.formatEntityState && now.every((s, i) => s === this._seen[i])) return;
    this._seen = now;
    this._dark = dark;
    this._formatter = hass.formatEntityState;

    const stateOf = (id) => (id ? hass.states[id] : undefined);
    const m = readModel(this._config, stateOf, (s) => (hass.formatEntityState ? hass.formatEntityState(s) : s.state));
    const e = this._config.entities;
    const show = (key, digits, unit) => fmt(stateOf(e[key])?.state, digits, unit);

    this._el.wrap.classList.toggle('dark', dark);
    this._text('status', m.status);
    this._text('power', show('power', 0, ' W'));
    this._text('modulation', show('modulation', 0, ' %'));
    for (const key of ['intake', 'outdoor', 'supply', 'return', 'circuit_setpoint', 'hot_water', 'hot_water_setpoint']) this._text(key, show(key));
    this._text('heaterText', 'E-Heizung', m.heater ? 'an' : 'aus');
    this._text('circulation', `Zirkulation ${m.tap === null ? '–' : m.tap ? 'läuft' : 'steht'}`);
    for (const t of TILES) {
      const node = this._el[t.key]?.querySelector('b');
      const text = show(t.key, t.digits, t.unit);
      if (node && node.textContent !== text) node.textContent = text;
    }

    this._config.floors.forEach((f, i) => {
      const data = m.floors[i];
      this._text(`f${i}t`, fmt(data.temperature));
      this._text(`f${i}n`, this._count(data, f.radiators.length, m.heating));
      this._el[`f${i}n`]?.classList.toggle('warm', data.glow);
      this._el[`f${i}house`].classList.toggle('on', data.glow);
      this._el[`f${i}house`].classList.toggle('waiting', data.waiting);
      f.rooms.forEach((r, n) => {
        this._text(`f${i}r${n}`, fmt(stateOf(r.entity)?.state));
        this._demand(`f${i}d${n}`, data.rooms[n].demand);
        this._window(`f${i}w${n}`, data.rooms[n].window, r.name);
      });
      // Etage mit nur einem Raum: Dessen Name steht in der Zeile unter dem Etagennamen.
      this._demand(`f${i}d`, !f.rooms.length && data.wants);
      this._window(`f${i}w`, data.window, f.info ?? f.name);
    });

    this._el.fan.classList.toggle('on', m.fan);
    this._el.heater.classList.toggle('on', m.heater);
    this._el.coil.classList.toggle('on', m.hotWater);
    this._el.pump.classList.toggle('on', m.tap === true);
    this._el.mainPump.classList.toggle('on', m.producing || m.pause);
    this._el.mainPump.classList.toggle('slow', m.pause);
    this._pipes(m);
    this._alarms(m.alarms);

    if (this._phase !== undefined && this._phase !== m.phase && this.isConnected) {
      clearTimeout(this._soon);
      this._soon = setTimeout(() => this._load(), AFTER_CHANGE);
    }
    this._phase = m.phase;
  }

  _count({ active }, total, heating) {
    if (active === null) return 'Heizkörper: –';
    if (active > 0 && !heating) return `${active} von ${total} ${active === 1 ? 'fordert' : 'fordern'} Wärme`;
    return `${active} von ${total} Heizkörpern ${active === 1 ? 'heizt' : 'heizen'}`;
  }

  _demand(id, on) {
    const el = this._el[id];
    if (el.classList.contains('on') === on) return;
    el.classList.toggle('on', on);
    const flame = el.querySelector('.after');
    if (flame) {
      // Hinter dem Text, dessen Breite erst im Browser feststeht
      const text = el.querySelector('text');
      const width = text.getComputedTextLength() || text.textContent.length * 8;
      flame.setAttribute('transform', `translate(${86 + width + 11} ${text.getAttribute('y') - 5})`);
    }
    el.querySelector('title').textContent = on ? 'Fordert Wärme an' : '';
  }

  _window(id, data, room) {
    const el = this._el[id];
    if (!el || !data) return;
    const label = `${room}: ${data.text}`;
    if (el.dataset.e === data.entity && el.getAttribute('aria-label') === `${label}, Verlauf öffnen`) return;
    el.setAttribute('class', `window ${data.state}`);
    el.dataset.e = data.entity;
    el.setAttribute('aria-label', `${label}, Verlauf öffnen`);
    el.querySelector('title').textContent = label;
  }

  _text(id, text, spoken = text) {
    const el = this._el[id];
    if (!el) return;
    const node = el.querySelector('text');
    const shown = el.dataset.prefix + text;
    if (node.textContent !== shown) node.textContent = shown;
    const label = `${el.dataset.name}: ${spoken}${el.dataset.e ? ', Verlauf öffnen' : ''}`;
    if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
  }

  _pipes(m) {
    const list = this._view.pipes(m, this._geo);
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

  /* ----- 24-Stunden-Band ----- */
  async _load() {
    const hass = this._hass;
    const config = this._config;
    if (!config?.history || !hass?.callWS || !this.isConnected || document.hidden) return;
    if (this._loading === config) {
      this._again = true; // nach der laufenden Abfrage noch einmal laden
      return;
    }
    this._loading = config;
    this._again = false;
    const end = Date.now();
    const start = end - DAY;
    try {
      const history = await hass.callWS({
        type: 'history/history_during_period',
        start_time: new Date(start).toISOString(),
        end_time: new Date(end).toISOString(),
        entity_ids: HISTORY_KEYS.map((key) => config.entities[key]).filter((id) => id && hass.states[id]),
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      if (config !== this._config) return;
      this._timeline = buildTimeline(history, config, start, end);
      this._drawBand();
    } catch (err) {
      console.warn(`${TYPE}: Verlauf nicht lesbar`, err); // das bisherige Band bleibt stehen
    } finally {
      if (this._loading === config) {
        this._loading = null;
        if (this._again) this._load();
      }
    }
  }

  _drawBand() {
    const t = this._timeline;
    if (!t || !this._el.band) return;
    const span = t.end - t.start;
    this._el.band.hidden = !t.segments.length;
    const selectedAt = this._selectedAt;
    this._el.tip.hidden = true;
    this._selected = -1;
    this._el.starts.textContent = `${t.starts} ${t.starts === 1 ? 'Verdichterstart' : 'Verdichterstarts'}`;
    this._el.strip.innerHTML = t.segments
      .map((s) => `<i style="left:${((s.start - t.start) / span) * 100}%;width:${((s.end - s.start) / span) * 100}%;background:var(--${s.value})"></i>`)
      .join('');
    this._el.ticks.innerHTML = ticks(t.start, t.end, this._view === NARROW ? 6 : 3)
      .map((x) => `<span style="left:${x.at * 100}%">${x.text}</span>`)
      .join('');
    const shown = Object.keys(PHASES).filter((p) => t.totals[p]);
    this._el.legend.innerHTML = shown.map((p) => `<span><i style="background:var(--${p})"></i>${PHASES[p]} <small>${duration(t.totals[p])}</small></span>`).join('');
    this._el.strip.setAttribute('aria-label', `Betrieb der letzten 24 Stunden: ${shown.map((p) => `${PHASES[p]} ${duration(t.totals[p])}`).join(', ')}. Mit den Pfeiltasten durchgehen.`);
    // Eine offene Auswahl übersteht das Nachladen.
    if (selectedAt) this._select(t.segments.findIndex((s) => selectedAt >= s.start && selectedAt < s.end));
  }

  _bindStrip() {
    const strip = this._el.strip;
    if (!strip) return;
    const point = (ev) => {
      const box = strip.getBoundingClientRect();
      const t = this._timeline;
      if (!t || !box.width) return;
      const at = t.start + ((ev.clientX - box.left) / box.width) * (t.end - t.start);
      this._select(t.segments.findIndex((s) => at >= s.start && at < s.end));
    };
    strip.addEventListener('pointermove', point);
    strip.addEventListener('pointerdown', point);
    strip.addEventListener('pointerleave', (ev) => ev.pointerType === 'mouse' && this._select(-1));
    strip.addEventListener('blur', () => this._select(-1));
  }

  _step(by) {
    const count = this._timeline?.segments.length ?? 0;
    if (!count) return;
    this._select(this._selected < 0 ? count - 1 : Math.min(count - 1, Math.max(0, this._selected + by)));
  }

  _select(index) {
    if (index === this._selected) return;
    const { strip, tip, band } = this._el;
    strip.children[this._selected]?.classList.remove('sel');
    this._selected = index;
    const s = this._timeline?.segments[index];
    this._selectedAt = s ? (s.start + s.end) / 2 : null;
    tip.hidden = !s;
    if (!s) return;
    strip.children[index].classList.add('sel');
    tip.textContent = `${PHASES[s.value]} ${clock(s.start)}–${clock(s.end)}, ${duration(s.end - s.start)}`;
    const t = this._timeline;
    const middle = (((s.start + s.end) / 2 - t.start) / (t.end - t.start)) * strip.offsetWidth;
    tip.style.left = `${Math.max(0, Math.min(band.offsetWidth - tip.offsetWidth, middle - tip.offsetWidth / 2))}px`;
    tip.style.top = `${strip.offsetTop - tip.offsetHeight - 4}px`;
  }

  _open(target) {
    const entityId = target.closest?.('[data-e]')?.dataset.e;
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId } }));
  }

  getCardSize() {
    return 12;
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
