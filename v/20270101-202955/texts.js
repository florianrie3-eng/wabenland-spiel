// Every German text the players see. Numbers that may be balanced later come from the rules core.
export const WARE = ['Holz', 'Lehm', 'Wolle', 'Korn', 'Erz', 'Gold', 'Fisch'];
export const WARE_ICON = ['holz', 'lehm', 'wolle', 'korn', 'erz', 'gold', 'fisch'];
export const LAND = { wald: 'Wald', lehm: 'Lehmgrube', weide: 'Weide', korn: 'Kornfeld', fels: 'Berg', gold: 'Goldfeld', heide: 'Heide', wolken: 'Wolken' };
const AT_LAND = { wald: 'einen Wald', lehm: 'eine Lehmgrube', weide: 'eine Weide', korn: 'ein Kornfeld', fels: 'einen Berg', gold: 'ein Goldfeld', heide: 'eine Heide' };
export const und = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' und ' + a.at(-1) : a[0] || '';
export const goods = res => und(res.map((n, w) => n ? `${n} ${WARE[w]}` : '').filter(Boolean)) || 'nichts';

export const BUILD = {
  road: { name: 'Weg', one: 'einen Weg', where: 'Tippe auf eine leuchtende Kante', text: 'Verbindet deine Häuser. Nur an deinen Wegen kannst du weiterbauen.' },
  hut: { name: 'Hütte', one: 'eine Hütte', where: 'Tippe auf eine leuchtende Ecke', text: 'Bringt 1 Punkt und Ertrag von allen Feldern daneben.' },
  town: { name: 'Dorf', one: 'ein Dorf', where: 'Tippe auf eine deiner Hütten', text: 'Wird aus einer Hütte. 2 Punkte und doppelter Ertrag.' },
  castle: { name: 'Burg', one: 'eine Burg', where: 'Tippe auf eines deiner Dörfer', text: 'Wird aus einem Dorf. 3 Punkte und dreifacher Ertrag.' },
  post: { name: 'Handelsposten', one: 'einen Handelsposten', where: 'Tippe auf eines deiner Häuser', text: 'Anbau an ein Haus. Die Bank tauscht dir alles 3 zu 1.' },
  tower: { name: 'Wachturm', one: 'einen Wachturm', where: 'Tippe auf eines deiner Häuser', text: 'Anbau an ein Haus. Der Bär darf nicht auf die Felder daneben.' },
  shop: { name: 'Werkstatt', one: 'eine Werkstatt', where: 'Tippe auf ein leuchtendes Feld', text: 'Steht auf einem Feld. Es bringt dir jedes Mal 1 Karte mehr.' },
  pave: { name: 'Pflaster', one: 'ein Pflaster', where: 'Tippe auf einen deiner Wege', text: 'Kommt auf einen eigenen Weg. Er zählt beim längsten Weg doppelt.' },
  bridge: { name: 'Brücke', one: 'eine Brücke', where: 'Tippe auf eine leuchtende Kante', text: 'Führt deinen Weg an einem fremden Haus vorbei.' },
  palace: { name: 'Honigpalast', one: 'einen Honigpalast', where: 'Tippe auf eines deiner Häuser', text: 'Wird aus einer Burg (ohne „Gebäude“ aus einem Dorf). 5 Punkte, vierfacher Ertrag, und bei einer 7 sind 3 Karten mehr sicher.' },
  balloon: { name: 'Ballonplatz', one: 'einen Ballonplatz', where: 'Tippe auf eines deiner Häuser', text: 'Anbau an ein Haus. Ab jetzt baust du Hütten überall auf der Insel, auch ohne Weg dorthin.' },
  kitchen: { name: 'Honigküche', one: 'eine Honigküche', where: 'Tippe auf eines deiner Häuser', text: 'Anbau an ein Haus. Einmal pro Zug tauscht dir die Bank 1 Karte gegen 1 andere.' },
  card: { name: 'Karte', one: 'eine Karte', text: 'Ziehe eine Karte vom Stapel. Niemand sonst sieht sie.' },
};
export const CARD = {
  wache: { name: 'Wächter', icon: 'schild', text: 'Schick den Bären weg und nimm dir eine Karte.', foe: 'Der Bär wird weggeschickt.' },
  wabe: { name: 'Goldene Wabe', icon: 'wabe', text: '1 Punkt. Zählt von selbst und bleibt geheim.' },
  haende: { name: 'Fleißige Hände', icon: 'hammer', text: 'Baue sofort 2 Wege, ganz ohne Rohstoffe.', foe: 'Zwei Wege, ganz ohne Rohstoffe.' },
  koerbe: { name: 'Volle Körbe', icon: 'korb', text: 'Nimm dir 2 Rohstoffe, die du dir aussuchst.', foe: 'Zwei Rohstoffe nach Wahl.' },
  ruf: { name: 'Sammelruf', icon: 'ruf', text: 'Nenne einen Rohstoff und bekomme alle davon, die die anderen haben.', foe: 'Eine ganze Sorte wechselt die Hand.' },
  ernte: { name: 'Erntefest', icon: 'fest', text: 'Wähle ein Feld. Es bringt sofort Ertrag.', foe: 'Ein Feld bringt sofort Ertrag.' },
  brief: { name: 'Schutzbrief', icon: 'brief', text: 'Der Bär stiehlt dir einmal nichts und geht nach Hause.', foe: 'Der Bär kann dort einmal nichts stehlen.' },
  meister: { name: 'Baumeister', icon: 'winkel', text: 'Dein nächster Bau kostet 2 Rohstoffe weniger.', foe: 'Der nächste Bau wird günstiger.' },
  spion: { name: 'Spion', icon: 'fernrohr', text: 'Sieh dir an, was jemand auf der Hand hat, und nimm eine Karte.', foe: 'Jemandem wird in die Karten geschaut, und eine ist gleich weg.' },
  wetter: { name: 'Unwetter', icon: 'wetter', text: 'Ein Feld deiner Wahl bringt eine Runde lang nichts.', foe: 'Ein Feld bringt eine Runde lang nichts.' },
};
export const EVENT = {
  ernte: { name: 'Gute Ernte', icon: 'fest', text: w => `Diese Runde bringt jedes Feld mit ${WARE[w]} 1 Karte mehr.` },
  nebel: { name: 'Nebel', icon: 'nebel', text: () => 'Diese Runde sind alle Häfen geschlossen.' },
  markt: { name: 'Markttag', icon: 'markt', text: () => 'Diese Runde tauscht die Bank alles 2 zu 1.' },
  wandern: { name: 'Der Bär geht heim', icon: 'tatze', text: () => 'Der Honigbär wandert zurück in die Heide.' },
  geschenk: { name: 'Geschenk vom Meer', icon: 'geschenk', text: w => `Alle bekommen 1 ${WARE[w]}.` },
  wegefest: { name: 'Wegefest', icon: 'weg', text: () => 'Diese Runde kostet jeder Weg nur 1 Holz.' },
};
export const MISSION = {
  hirte: { name: 'Hirte', icon: 'wolle', text: n => `Baue Häuser an ${n} verschiedenen Weiden.` },
  foerster: { name: 'Förster', icon: 'holz', text: n => `Baue Häuser an ${n} verschiedenen Wäldern.` },
  mueller: { name: 'Müller', icon: 'korn', text: n => `Baue Häuser an ${n} verschiedenen Kornfeldern.` },
  toepfer: { name: 'Töpfer', icon: 'lehm', text: n => `Baue Häuser an ${n} verschiedenen Lehmgruben.` },
  schmied: { name: 'Schmied', icon: 'erz', text: n => `Baue Häuser an ${n} verschiedenen Bergen.` },
  hafen: { name: 'Hafenmeister', icon: 'anker', text: n => `Baue Häuser an ${n} Häfen.` },
  wege: { name: 'Wegebauer', icon: 'weg', text: n => `Baue insgesamt ${n} Wege.` },
  siedler: { name: 'Siedler', icon: 'haus', text: n => `Besitze ${n} Häuser. Es zählen Hütten, Dörfer und alles Größere.` },
  wanderer: { name: 'Wanderer', icon: 'fahne', text: n => `Baue einen Weg, der ${n} Stück am Stück lang ist.` },
  haendler: { name: 'Händler', icon: 'tausch', text: n => `Tausche ${n}-mal, mit der Bank oder mit den anderen.` },
  sammler: { name: 'Sammler', icon: 'karten', text: n => `Ziehe ${n} Karten vom Stapel.` },
  hamster: { name: 'Hamster', icon: 'korb', text: n => `Habe ${n} Rohstoffkarten gleichzeitig auf der Hand.` },
  doerfer: { name: 'Bürgermeister', icon: 'haus', text: n => `Besitze ${n} Dörfer. Burgen zählen auch.` },
};
export const FISH = [
  { use: 'any', price: 2, name: 'Ein Rohstoff', icon: 'korb', text: 'Such dir einen Rohstoff aus.' },
  { use: 'bear', price: 3, name: 'Bär nach Hause', icon: 'tatze', text: 'Der Bär geht zurück in die Heide.' },
  { use: 'card', price: 5, name: 'Eine Karte', icon: 'karten', text: 'Zieh eine Karte vom Stapel.' },
];
export const EXT = {
  buildings: { name: 'Gebäude', icon: 'haus', text: 'Burg, Wachturm, Werkstatt, Handelsposten' },
  streets: { name: 'Straßen', icon: 'weg', text: 'Pflaster zählt doppelt, Brücken führen vorbei' },
  goods: { name: 'Gold und Fisch', icon: 'gold', text: 'Gold ersetzt alles, Fische helfen aus' },
  cards: { name: 'Mehr Karten', icon: 'karten', text: 'Fünf neue Karten, zum Beispiel der Spion' },
  events: { name: 'Ereignisse', icon: 'fest', text: 'Alle drei Runden passiert etwas auf der Insel' },
  hidden: { name: 'Verborgenes Land', icon: 'nebel', text: 'Der Rand der Insel liegt unter Wolken' },
  missions: { name: 'Geheimaufträge', icon: 'brief', text: 'Jeder hat ein geheimes Ziel für 2 Punkte' },
  trader: { name: 'Wanderhändler', icon: 'schnecke', text: 'Wer neben ihm wohnt, tauscht 2 zu 1' },
  rise: { name: 'Steigende Preise', icon: 'teurer', text: 'Je mehr du baust, desto teurer wird es' },
  wind: { name: 'Rückenwind', icon: 'wind', text: 'Hilft allen, die weit zurückliegen' },
  bloom: { name: 'Blütezeit', icon: 'bluete', text: 'Später kommen neue Gebäude und Regeln dazu' },
  extras: { name: 'Überraschungen', icon: 'geschenk', text: 'Was das ist? Lasst euch überraschen!' },
};
/** New rules of the second part of the game. */
export const BLOOM = [
  { name: 'Die Heide blüht', icon: 'bluete', text: 'Jede Heide bekommt eine Zahl. Wer dort wohnt, bekommt bei dieser Zahl das, was gerade am meisten fehlt. Sitzt der Bär dort, gibt es nichts.' },
  { name: 'Glückspasch', icon: 'wuerfel', text: 'Zeigen beide Würfel dieselbe Zahl, bekommen alle zusätzlich 1 Karte von dem, was ihnen am meisten fehlt.' },
];
export const POINTS = [['bauten', 'Häuser', 'haus'], ['weg', 'Wegmeister', 'weg'], ['wache', 'Wachmeister', 'schild'], ['waben', 'Goldene Waben', 'wabe'], ['auftrag', 'Geheimauftrag', 'brief']];
export const SKILL = [
  { name: 'Leicht', text: 'Übersehen oft etwas und schlagen von sich aus keinen Tausch vor.' },
  { name: 'Mittel', text: 'Spielen ordentlich, machen aber auch Fehler.' },
  { name: 'Schwer', text: 'Denken gut mit und nutzen jede Gelegenheit.' },
];
/** In the order in which the bots join. */
export const STYLE = { handel: 'handelt gern', karten: 'sammelt Karten', wege: 'baut lange Wege', haeuser: 'baut große Häuser', weite: 'breitet sich aus' };
export const FORM = { wabe: { name: 'Wabe', text: 'rund und ausgeglichen' }, ring: { name: 'Ring', text: 'mit einem See in der Mitte' }, lang: { name: 'Lang', text: 'schmal und weit gestreckt' } };
export const QUALITY = { auto: 'Automatisch', 0: 'Schön', 1: 'Mittel', 3: 'Sparsam' };

/** One sentence per event for the history; null when it is not worth a line. `v` is the view after it happened. */
export function story(e, v) {
  const me = v.you, who = (p, du, er) => p === me ? `Du ${du}` : `${v.players[p].name} ${er}`, dem = p => p === me ? 'dir' : v.players[p].name, all = v.players.map((_, p) => p);
  const sum = (items, p) => { const r = Array(7).fill(0); for (const i of items) if (i.p === p) r[i.ware] += i.n; return r; };
  switch (e.t) {
    case 'roll': return `${who(e.p, 'würfelst', 'würfelt')} eine ${e.d[0] + e.d[1]}.`;
    case 'gain': { const t = all.map(p => { const r = sum(e.items, p); return r.some(Boolean) ? `${who(p, 'bekommst', 'bekommt')} ${goods(r)}.` : ''; }).filter(Boolean); return t.join(' ') || (e.n ? 'Niemand bekommt etwas.' : null); }
    case 'build': return `${who(e.p, 'baust', 'baut')} ${BUILD[e.kind].one}.`;
    case 'card': return e.k ? `Du ziehst eine Karte: ${CARD[e.k].name}.` : `${who(e.p, 'ziehst', 'zieht')} eine Karte.`;
    case 'play': return `${who(e.p, 'spielst', 'spielt')} ${CARD[e.k].name}.`;
    case 'call': return `${who(e.p, 'bekommst', 'bekommt')} dadurch ${e.n} ${WARE[e.ware]} von ${und(all.filter(p => e.from[p]).map(dem)) || 'niemandem'}.`;
    case 'bear': return e.p == null ? 'Der Honigbär geht nach Hause in die Heide.' : `${who(e.p, 'schickst', 'schickt')} den Honigbären los.`;
    case 'steal': return `${who(e.p, 'nimmst', 'nimmt')} ${dem(e.from)} 1 ${e.ware == null ? 'Karte' : WARE[e.ware]} weg.`;
    case 'shield': return `Der Schutzbrief wehrt den Bären ab.`;
    case 'drop': return `${who(e.p, 'gibst', 'gibt')} ${e.n} Karten ab.`;
    case 'bank': return `${who(e.p, 'tauschst', 'tauscht')} ${e.n} ${WARE[e.give]} gegen 1 ${WARE[e.get]}.`;
    case 'deal': return `${who(e.from, 'gibst', 'gibt')} ${dem(e.to)} ${goods(e.give)} und ${e.from === me ? 'bekommst' : 'bekommt'} ${goods(e.want)}.`;
    case 'fish': return `${who(e.p, 'tauschst', 'tauscht')} Fische ein.`;
    case 'uncover': return `${who(e.p, 'entdeckst', 'entdeckt')} ${AT_LAND[e.land] || 'neues Land'}.`;
    case 'event': return `Ereignis: ${EVENT[e.k].name}. ${EVENT[e.k].text(e.ware)}`;
    case 'award': return e.p == null ? 'Niemand ist mehr Wegmeister.' : `${who(e.p, 'bist', 'ist')} jetzt ${e.k === 'weg' ? 'Wegmeister' : 'Wachmeister'}.`;
    case 'mission': return 'Du hast deinen Geheimauftrag geschafft.';
    case 'over': return v.team?.length ? `${und(all.filter(p => v.team[p] === v.team[e.p]).map(p => p === me ? 'Du' : v.players[p].name))} gewinnen die Partie!` : `${who(e.p, 'gewinnst', 'gewinnt')} die Partie!`;
    case 'star': return 'Eine Sternschnuppe fliegt über die Insel.';
    case 'wishes': return `Wünsche: ${und(e.w.map((w, p) => `${WARE[w]} für ${p === me ? 'dich' : v.players[p].name}`))}.`;
    case 'bloom': return 'Die Blütezeit beginnt. Es gibt neue Gebäude und neue Regeln.';
    case 'luck': return `Glückspasch! ${all.map(p => { const r = sum(e.items, p); return r.some(Boolean) ? `${who(p, 'bekommst', 'bekommt')} ${goods(r)}.` : ''; }).filter(Boolean).join(' ')}`;
    case 'wind': return `Rückenwind: ${who(e.p, 'bekommst', 'bekommt')} ${goods(sum(e.items, e.p))}.`;
    case 'found': return `${who(e.p, 'findest', 'findet')} das verlorene Schaf.`;
    case 'lamb': return 'Ein Schaf hat sich verlaufen.';
    case 'bottle': return 'Leere Flaschen werden angespült.';
    case 'sent': return `${who(e.p, 'wirfst', 'wirft')} eine Flaschenpost ins Meer.`;
    case 'letter': return e.p === me ? 'Eine Flaschenpost kommt bei dir an.' : `${e.from === me ? 'Deine' : 'Eine'} Flaschenpost kommt bei ${v.players[e.p].name} an.`;
  }
  return null;
}

/** Guide pages. `pic` names a picture, `max` tells how many pieces of a kind exist. */
export const guide = max => [
  { id: 'ziel', name: 'Das Ziel', icon: 'pokal', pics: ['hut0', 'town0', 'hut1'], text: [
    'Ihr lebt zusammen auf einer Insel. Sammelt Rohstoffe, baut Wege, Hütten und Dörfer und tauscht miteinander.',
    'Wer zuerst genug Punkte hat, gewinnt. Wie viele ihr braucht, stellt ihr vor dem Spiel ein, von 8 bis 50. Je mehr ihr seid und je höher das Ziel, desto größer ist die Insel.',
    'Die Form der Insel sucht ihr euch aus: eine runde Wabe, ein Ring mit einem See in der Mitte oder eine lange, schmale Insel. Am See gibt es keine Häfen.',
    '**Du gewinnst nur, wenn du selbst dran bist.** Erreichst du das Ziel, während jemand anders dran ist, musst du bis zu deinem Zug warten.'] },
  { id: 'start', name: 'Der Anfang', icon: 'fahne', pics: ['hut0', 'road0'], text: [
    'Jeder stellt zwei Hütten auf, jede mit einem Weg. Erst geht es reihum, dann rückwärts zurück. Wer als Letztes dran ist, baut also zweimal hintereinander.',
    'Für jede dieser Hütten bekommst du sofort je 1 Karte von den Feldern daneben.',
    'Zwischen zwei Häusern muss immer mindestens eine Ecke frei bleiben. Das gilt im ganzen Spiel.',
    'Welche Zahl zu welchem Feld gehört, seht ihr erst, wenn alle Hütten stehen. So hat niemand beim Aussuchen einen Vorteil.',
    '**Tipp:** Die Zahlenschilder zeigen, wie oft ein Feld Ertrag bringt. Je mehr Kanten leuchten, desto öfter kommt die Zahl. Rot (6 und 8) kommt am häufigsten.'] },
  { id: 'zug', name: 'Dein Zug', icon: 'wuerfel', text: [
    '**1. Würfeln.** Alle Felder mit der gewürfelten Zahl bringen Ertrag, und zwar für alle, die daran wohnen. Eine Hütte bringt 1 Karte, ein Dorf 2.',
    '**2. Handeln und bauen**, so oft du willst und kannst.',
    '**3. Zug beenden.** Dann ist die nächste Person dran.',
    'Hat die Bank zu wenig Karten einer Sorte für alle, bekommt niemand etwas davon.'] },
  { id: 'waren', name: 'Rohstoffe', icon: 'holz', goods: true, text: ['Jede Landschaft bringt einen Rohstoff. Die Heide bringt nichts, dort wohnt der Bär.'] },
  { id: 'bauen', name: 'Bauen', icon: 'hammer', kinds: ['road', 'hut', 'town', 'card'], text: [
    'Tippe rechts an, was du bauen willst. Alle erlaubten Plätze leuchten. Tippe auf einen davon und bestätige.',
    `Du hast ${max('road')} Wege, ${max('hut')} Hütten und ${max('town')} Dörfer. Wird aus einer Hütte ein Dorf, bekommst du die Hütte zurück. Bei mehr als 15 Punkten Ziel bekommt jeder mehr Teile.`] },
  { id: 'handeln', name: 'Handeln', icon: 'tausch', text: [
    'Nach dem Würfeln darfst du tauschen.',
    '**Mit der Bank:** 4 gleiche Karten gegen 1 andere.',
    '**Am Hafen:** Steht dein Haus an einem Steg, geht es günstiger. An manchen Häfen tauschst du alles 3 zu 1, an anderen einen bestimmten Rohstoff 2 zu 1.',
    '**Mit den anderen:** Schlag einen Tausch vor, allen zusammen oder nur einer Person. Wer gefragt wird, kann annehmen, ablehnen oder etwas anderes vorschlagen. Verschenken ist nicht erlaubt.'] },
  { id: 'teams', name: 'Teams', icon: 'team', text: [
    'Zu viert spielt ihr auf Wunsch 2 gegen 2, zu sechst 3 gegen 3. Bots zählen mit, du kannst also auch einen Bot als Partner haben.',
    '**Eure Punkte zählen zusammen.** Deshalb ist das Ziel höher. Oben rechts siehst du immer den Stand: erst euer Team, dann die anderen. Gewonnen habt ihr, wenn ihr das Ziel zusammen erreicht und jemand von euch dran ist.',
    'Die Teams sind abwechselnd dran. Jeder hat eigene Karten, Häuser und Wege. Mit deinem Partner tauschst du genauso wie mit allen anderen, Verschenken geht nicht. Seine geheimen Punkte kannst du sehen.',
    'Der Bär und der Spion nehmen deinem Partner nichts weg. Auch Rückenwind und Blütezeit richten sich nach den Punkten des ganzen Teams.'] },
  { id: 'bots', name: 'Allein und Bots', icon: 'bot', text: [
    'Beim neuen Spiel stellst du ein, wie viele Menschen und wie viele Bots mitspielen, zusammen 2 bis 6. Allein brauchst du kein zweites Tablet und keinen Code. Bots erkennst du an diesem Zeichen neben dem Namen.',
    '**Ehrlich:** Ein Bot sieht nur, was auch ein Mensch auf seinem Platz sehen würde. Deine Karten kennt er nicht.',
    '**Stärke:** Leicht, mittel oder schwer, das stellst du beim neuen Spiel ein. Leichte Bots übersehen viel, schwere fast nichts.',
    '**Charakter:** Frida Fuchs handelt gern, Ingo Igel sammelt Karten, Berta Biber baut lange Wege, Dieter Dachs baut große Häuser, und Hilde Hase breitet sich weit aus.',
    '**Handeln:** Ein Bot nimmt einen Tausch nur an, wenn er ihm wirklich hilft. Reicht ihm dein Vorschlag nicht, macht er manchmal einen Gegenvorschlag. Mittlere und schwere Bots schlagen auch selbst etwas vor. Bei Führenden sind sie vorsichtiger, und wer fast gewonnen hat, bekommt gar nichts mehr.',
    '**Ein Bot springt ein:** Muss jemand früher weg, tippt ihr im Menü auf „Ich muss weg“. Dann spielt ein Bot den Platz weiter, bis ihr „Selbst spielen“ antippt. Ist ein Tablet schon aus, geht das am ersten Tablet im Menü unter „Mitspieler“. Das erste Tablet muss immer an bleiben, denn dort läuft das Spiel.',
    'Spielst du allein, warten die Bots, solange ein Fenster offen ist.'] },
  { id: 'baer', name: 'Der Honigbär', icon: 'tatze', pics: ['bear'], text: [
    'Bei einer 7 gibt es keinen Ertrag. Wer zu viele Karten auf der Hand hat, muss die Hälfte abgeben.',
    '**So viele Karten sind sicher:** zu zweit 7, zu dritt 9, zu viert 11, zu fünft 13 und zu sechst 15. Denn je mehr mitspielen, desto mehr sammelt sich an, bis du wieder dran bist.',
    'Dann schickt die Person, die gewürfelt hat, den Bären auf ein anderes Feld. Dieses Feld bringt nichts, solange er dort sitzt.',
    'Wohnt dort jemand anders, nimmst du dieser Person eine zufällige Karte weg. Wohnen dort mehrere, suchst du dir jemanden aus.'] },
  { id: 'karten', name: 'Karten', icon: 'karten', cards: ['wache', 'wabe', 'haende', 'koerbe', 'ruf'], text: [
    'Gekaufte Karten bleiben geheim. Du kannst sie ab deinem nächsten Zug spielen, eine pro Zug, auch vor dem Würfeln.'] },
  { id: 'preise', name: 'Auszeichnungen', icon: 'krone', text: [
    '**Wegmeister (2 Punkte):** wer den längsten Weg hat, ab 5 Stück am Stück. Fremde Häuser unterbrechen den Weg. Baut jemand einen längeren, wandert der Titel.',
    '**Wachmeister (2 Punkte):** wer die meisten Wächter gespielt hat, ab 3 Stück.'] },
  { id: 'gebaeude', name: 'Mehr Gebäude', icon: 'haus', ext: 'buildings', kinds: ['castle', 'post', 'tower', 'shop'], text: ['An jedes Haus passt nur ein Anbau: Handelsposten oder Wachturm.'] },
  { id: 'strassen', name: 'Mehr Straßen', icon: 'weg', ext: 'streets', kinds: ['pave', 'bridge'], text: ['Eine Brücke baust du dort, wo dein Weg an einem fremden Haus endet.'] },
  { id: 'gold', name: 'Gold und Fisch', icon: 'gold', ext: 'goods', pics: ['gold', 'fisch'], text: [
    '**Gold** gibt es nur bei einer 2 oder 12. Es ersetzt beim Bauen jeden Rohstoff, der dir fehlt. Bei der Bank kannst du es nicht tauschen.',
    '**Fische** bekommst du an den Fischgründen vor der Küste, wenn ihre Zahl gewürfelt wird. Du kannst höchstens 9 haben.',
    '2 Fische: ein Rohstoff deiner Wahl. 3 Fische: der Bär geht nach Hause. 5 Fische: eine Karte.'] },
  { id: 'neuekarten', name: 'Neue Karten', icon: 'fest', ext: 'cards', cards: ['ernte', 'brief', 'meister', 'spion', 'wetter'], text: ['Diese Karten liegen zusätzlich im Stapel. Das Erntefest bringt allen Ertrag, die am gewählten Feld wohnen.'] },
  { id: 'ereignisse', name: 'Ereignisse', icon: 'glocke', ext: 'events', events: true, text: ['Alle drei Runden passiert etwas auf der Insel. Es gilt für alle gleich.'] },
  { id: 'land', name: 'Verborgenes Land', icon: 'nebel', ext: 'hidden', text: ['Der äußere Ring der Insel liegt unter Wolken. Baust du dorthin, verschwinden die Wolken, und du bekommst 1 Karte von dem neuen Feld.', 'Beim Aufstellen am Anfang wird auch aufgedeckt, aber ohne Geschenk.'] },
  { id: 'auftrag', name: 'Geheimaufträge', icon: 'brief', ext: 'missions', text: ['Jeder bekommt einen geheimen Auftrag, zum Beispiel 6 Wege zu bauen oder 4-mal zu tauschen. Geschafft sind das 2 Punkte.', 'Die anderen erfahren davon erst am Ende. Deinen Auftrag findest du links am Rand.'] },
  { id: 'haendler', name: 'Wanderhändler', icon: 'schnecke', ext: 'trader', pics: ['snail'], text: ['Der Wanderhändler kriecht jede Runde ein Feld weiter. Wohnst du an seinem Feld, tauscht die Bank dir alles 2 zu 1.'] },
  { id: 'bluete', name: 'Blütezeit', icon: 'bluete', ext: 'bloom', kinds: ['palace', 'balloon', 'kitchen'], text: [
    'Hat jemand 60 % der Punkte zum Gewinnen, beginnt für **alle** die Blütezeit. Bei Ziel 25 ist das bei 15 Punkten. Es zählen nur Punkte, die alle sehen können.',
    ...BLOOM.map(b => `**${b.name}:** ${b.text}`), 'Dazu gibt es drei neue Gebäude. Du findest sie unter „Mehr“:'] },
  { id: 'teurer', name: 'Steigende Preise', icon: 'teurer', ext: 'rise', text: [
    'Je mehr du schon gebaut hast, desto teurer wird das Nächste. Jeder hat seine eigenen Preise. Auf den Bauknöpfen siehst du immer, was es dich gerade kostet.',
    '**Wege und Hütten:** Nach je 2 Stück kostet das nächste 1 Karte mehr. Was du am Anfang umsonst aufstellst, zählt nicht mit. Ein Weg kostet höchstens 6 Karten, eine Hütte höchstens 8.',
    '**Dörfer:** Die ersten 3 kosten gleich viel. Ab dem vierten kommt 1 Erz dazu, ab dem sechsten auch 1 Korn, ab dem achten noch 1 Erz. Dabei bleibt es.',
    '**Alles andere:** Auch Burgen, Anbauten, Werkstätten, Pflaster und Brücken werden nach je 2 Stück um 1 Karte teurer, höchstens zweimal. Karten vom Stapel kosten immer gleich viel.'] },
  { id: 'wind', name: 'Rückenwind', icon: 'wind', ext: 'wind', text: [
    'Wer weit zurückliegt, bekommt Hilfe. Hat der Erste 10 Punkte, weht der Rückenwind für dich, bis du 6 hast. Bei 20 Punkten weht er bis 12, und so weiter. Es zählen nur Punkte, die alle sehen können.',
    '**Geschenk:** Zu Beginn deines Zuges bekommst du 1 Karte von dem, was du am wenigsten hast. Hast du nicht einmal 4 von 10 Punkten, sind es 2.',
    '**Bessere Preise:** Die Bank tauscht dir alles 3 zu 1.',
    '**Schutz:** Der Bär nimmt dir nichts weg.'] },
  { id: 'speichern', name: 'Speichern', icon: 'uhr', text: [
    'Das Spiel speichert sich nach jedem Zug von selbst, auf jedem Tablet. Ihr könnt also jederzeit aufhören: Menü, dann „Speichern und beenden“.',
    'Später tippt ihr auf dem Startbild auf „Gespeicherte Spiele“ und wählt auf allen Tablets dasselbe Spiel aus. Ihr könnt mehrere Spiele gleichzeitig angefangen haben.',
    '**Wichtig:** Das iPad räumt Webseiten auf, die man eine Woche lang nicht benutzt. Dann sind auch die gespeicherten Spiele weg. Das passiert nicht, wenn ihr Wabenland auf den Home-Bildschirm legt (Teilen-Knopf, dann „Zum Home-Bildschirm“) und immer von dort startet.'] },
  { id: 'auswertung', name: 'Auswertung und Bestenliste', icon: 'auswertung', text: [
    '**Auswertung:** Ist die Partie zu Ende, zeigt sie euch, wer wann vorne lag, wie oft jede Zahl gefallen ist und wer am meisten getauscht hat.',
    '**Bestenliste:** Auf dem Startbild findest du alle Siege und Rekorde. Jedes Tablet führt seine eigene Liste mit den Partien, die darauf gespielt wurden.'] },
  { id: 'extras', name: 'Überraschungen', icon: 'geschenk', ext: 'extras', text: ['Lasst euch überraschen!'] },
];
export const GOODS_INFO = ['aus dem Wald, für Wege und Hütten', 'aus der Lehmgrube, für Wege und Hütten', 'von der Weide, für Hütten und Karten', 'vom Kornfeld, für Hütten, Dörfer und Karten', 'vom Berg, für Dörfer und Karten'];
