// Sentence checks for rewritten posts. Runs in the browser and in Node (no dependencies).
// Every check here is deterministic: it does not trust the model's own report.
(function (global) {
  'use strict';

  function set(words) { var o = Object.create(null); words.split(/\s+/).forEach(function (w) { if (w) o[w] = true; }); return o; }

  // ---------- word lists ----------
  var AUX = set('is are was were am isnt arent wasnt werent aint do does did dont doesnt didnt can cant cannot could couldnt will wont would wouldnt shall should shouldnt may might must mustnt has have had hasnt havent hadnt');
  var CONTR_SUBJ = set('i you we they he she it that this there here what who where how everyone everybody someone nobody nothing something everything one');
  var PRON = set('i you we they he she it this that these those there here what who which everyone everybody someone somebody nobody people most many few some all both each none anyone anybody nothing something everything others mine yours ours theirs founders users readers buyers customers visitors folks');
  var DET = set('a an the my your our their his her its this that these those some every no any each another such which whose');
  var POSS = set('my your our their his her its');
  var PREP = set('of in on at for to from by with without about into onto over under after before since during until through across between among per via than like as off out up down around behind beyond near');
  var NUMW = set('one two three four five six seven eight nine ten eleven twelve twenty thirty forty fifty hundred thousand million first second third last next half few several many more less most least');
  var DISCOURSE = set('but so and also though honestly yeah yes ok okay well plus then now still actually basically sadly luckily oh hey sure anyway lol haha frankly anyways meanwhile besides');
  var SUBORD = set('when if after before since because while once as though although unless until whenever where whether so but and also then');
  var ADV_SKIP = set('just really actually never always still also often usually only even already finally rarely sometimes barely quickly slowly suddenly literally basically probably clearly simply mostly almost nearly totally');
  var SING_SUBJ = set('it he she this that everyone everybody someone somebody nobody something nothing everything anyone anything one who which what');
  var TIME_N = set('time day days week weeks month months year years morning mornings night nights evening afternoon weekend monday tuesday wednesday thursday friday saturday sunday');
  var TIME_1 = set('today yesterday tonight tomorrow now sometimes lately recently');
  var TIME_D = set('this last next every each one another that some');
  var QUANT = set('half most all some none many few one two three lots lot each either neither several majority plenty part rest');
  var ING_STOP = set('nothing something anything everything morning evening thing things king spring string ring wing during according ceiling bring sing sting swing cling fling sling ping wedding sibling darling pudding onboarding pricing marketing branding formatting billing hosting');

  // common verbs (base forms); inflected forms are derived
  var VERB_BASE = set(
    'accept add admit appreciate paste draft thank agree aim allow answer appear apply argue arrive ask assume attach avoid back bake ban base beat become begin believe belong bet block blame boost borrow bother break bring build burn buy call care carry catch cause change charge chase check choose claim clean clear click climb close coach collect come comment compare complain connect consider contain continue convert copy cost count cover crash create cross cut deal decide delete deliver depend describe design deserve destroy die dig disagree discover do double doubt drag draw dream drink drive drop earn eat edit email end enjoy enter escape expect explain fail fall feel fetch fight figure fill find finish fit fix flip fly focus follow forget form forward free gain get give go grab grow guess hand handle hang happen hate have head hear help hide hire hit hold hope hurt ignore imagine improve include increase invite join judge jump keep kick kill know land last laugh launch lead learn leave lend let lie lift like limit link list listen live load lock look lose love make manage mark match matter mean measure meet mention miss move need note notice offer open order own pay pick pitch place plan play post prefer prepare press pretend prove publish pull push put quit quote rank rate reach read realize recommend record reduce refuse remember remove repeat reply report rest return reveal review ride ring rise risk rule run save say scale scroll search see seem sell send serve set settle share shift ship shoot show shrink sign sit skip sleep slow solve sort sound speak spend split spot stand start stay steal stick stop struggle study suck suggest support suppose switch take talk teach tell tend test text thank think throw tie track trade train treat trust try turn type understand unlock update use visit trim shorten swap ditch replace wait wake walk want warn waste watch wear win wish wonder work worry write'
  );
  var IRREG = set('went gone got gotten made took taken came saw seen said found felt kept left lost built sent spent paid ran grew grown knew known thought told wrote written began begun became brought bought caught taught held meant met won sold gave given flew drew fell broke chose drove ate forgot hid rose shook spoke stole threw woke wore understood stood sat slept led fed fought heard hung lit hit cut put set let cost quit read shut spread split hurt beat bet');

  var SAME_FORM = set('cut put set hit quit shut split spread read let bet');

  // common words that may start a sentence in Title case without being names
  var COMMON = set('the this that these those it its your you my we our if when most one same yeah yes honestly also and but so a an try do what how i there here people nobody no not just maybe even for on in at with after before once since then they their every some any all zero been had have did worth might could would should start keep put move add show cut make tell ask let ok okay love nice congrats totally hey wow true fair real right great thanks thank glad curious agree good exactly interesting why who where which half more less now today last next only still most many few each both other another first second third');

  // ---------- helpers ----------
  function chars(s) { return Array.from(s || '').length; }
  function words(s) { return (String(s).match(/[A-Za-z0-9][A-Za-z0-9'’.%$+-]*/g) || []).length; }

  function splitParagraphs(text) {
    return String(text || '').split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
  }

  // A post line is its own unit; inside a line, split on . ! ? followed by a new sentence.
  function splitSentences(text) {
    var out = [];
    String(text || '').split(/\n+/).forEach(function (line) {
      line = line.replace(/^\s*([-*•→▪︎✓]|\d+[.)])\s+/, '').trim();
      if (!line) return;
      line.split(/(?<=[.!?…])\s+(?=["'“‘(]?[A-Za-z0-9$])/).forEach(function (s) {
        s = s.trim();
        if (/[A-Za-z]/.test(s)) out.push(s);
      });
    });
    return out;
  }

  // ---------- X layout ----------
  // How an X post is laid out, without AI: one thought per line, a blank line between lines, and a short list kept tight.
  // Why (research/調べ_X版のロジック_2026-12-02.md): the same writers got more views with blank lines than with one block.
  // input: the model's lines (an array) or a plain text.
  var LIST_MARK = /^\s*([-*•→▪︎✓✅❌]|\d+[.)])\s+/;
  function isList(lines) {
    if (lines.length < 2) return false;
    if (lines.every(function (l) { return LIST_MARK.test(l); })) return true;
    return lines.length > 2 && lines.every(function (l) { return chars(l) <= 48; });
  }
  function lineSentences(line) {
    var parts = line.split(/(?<=[.!?…])\s+(?=["'“‘(]?[A-Za-z0-9$])/).map(function (s) { return s.trim(); }).filter(Boolean);
    var out = [];
    parts.forEach(function (s) {
      // a tiny sentence ("So we stopped.") stays with its neighbour when the two still fit one line
      var prev = out[out.length - 1];
      if (prev && (chars(s) < 22 || chars(prev) < 22) && chars(prev) + chars(s) < 60) out[out.length - 1] = prev + ' ' + s;
      else out.push(s);
    });
    return out;
  }
  function layoutX(input) {
    var entries = Array.isArray(input) ? input : [input], blocks = [];
    entries.forEach(function (e) {
      splitParagraphs(String(e == null ? '' : e).replace(/\r/g, '')).forEach(function (p) {
        var lines = p.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
        if (isList(lines)) blocks.push(lines.join('\n'));
        else lines.forEach(function (l) { blocks = blocks.concat(lineSentences(l)); });
      });
    });
    return blocks.join('\n\n');
  }

  function tokens(sentence) {
    var s = String(sentence).replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/(\d),(\d)/g, '$1$2');
    var t = s.match(/[,:;—–]|[A-Za-z0-9$][A-Za-z0-9$%'.+\-]*[A-Za-z0-9%+]|[A-Za-z0-9]/g) || [];
    return t.map(function (w) { return /^[,:;—–]$/.test(w) ? ',' : w.replace(/\.+$/, ''); }).filter(Boolean);
  }

  function isNum(w) { return /^[$]?\d/.test(w) || !!NUMW[w]; }
  function plural(w) { return /[a-z]s$/.test(w) && !/(ss|us|is|ous|ics)$/.test(w); }

  function verbStem(w) {
    // returns true if w is an inflected form of a known verb
    var c = [];
    if (/ies$/.test(w)) c.push(w.slice(0, -3) + 'y');
    if (/es$/.test(w)) c.push(w.slice(0, -2));
    if (/s$/.test(w)) c.push(w.slice(0, -1));
    if (/ied$/.test(w)) c.push(w.slice(0, -3) + 'y');
    if (/ed$/.test(w)) { c.push(w.slice(0, -2)); c.push(w.slice(0, -1)); if (/(.)\1ed$/.test(w)) c.push(w.slice(0, -3)); }
    for (var i = 0; i < c.length; i++) if (VERB_BASE[c[i]]) return true;
    return false;
  }

  // Is token j the first finite verb? 'v' = verb, 'c' = pronoun contraction (it's, i'm), null = no.
  function verbAt(low, raw, j, start) {
    var w = low[j];
    var p = j - 1; while (p >= start && low[p] === ',') p--;
    var atStart = p < start || low[j - 1] === ',';
    var prev = p >= start ? low[p] : '';
    var prevRaw = p >= start ? raw[p] : '';
    var p2 = p - 1; while (p2 >= start && low[p2] === ',') p2--;
    var prev2 = p2 >= start ? low[p2] : '';
    var bare = w.replace(/'/g, '');
    var blocked = DET[prev] || POSS[prev] || PREP[prev];

    var m = w.match(/^([a-z]+)'(s|re|ve|d|ll|m)$/);
    if (m) { if (m[1] === 'let') return 'v'; return CONTR_SUBJ[m[1]] ? 'c' : null; }
    if (AUX[bare]) return 'v';
    if (/ly$/.test(w) || /ing$/.test(w)) return null;
    var nameBefore = p > start && /^[A-Z]/.test(prevRaw);
    var subjectish = function (t, tRaw) { return PRON[t] || (plural(t) && !AUX[t]) || (tRaw && /^[A-Z]/.test(tRaw) && tRaw !== raw[start]); };

    var demo = prev === 'this' || prev === 'that';
    // "cut the call", "set the price": a command, even though cut and set are also past forms
    var after = low[j + 1] || '';
    if (atStart && SAME_FORM[w] && (DET[after] || POSS[after] || after === 'it' || after === 'them')) return 'v';
    if (IRREG[w]) return ((blocked && !demo) || atStart) ? null : 'v';
    if (/ed$/.test(w) && w.length >= 4) {
      if ((blocked && !demo) || atStart) return null;
      if (demo) return 'v';
      if (verbStem(w)) return 'v';
      return (w.length >= 5 && (subjectish(prev, prevRaw) || nameBefore)) ? 'v' : null;
    }
    if (/s$/.test(w) && !atStart && plural(w) && SING_SUBJ[prev] && !AUX[w]) return 'v';
    var next = low[j + 1] || '';
    var nextVerbish = next === ',' || AUX[next.replace(/'/g, '')] || IRREG[next] || VERB_BASE[next] || (/ed$/.test(next) && next.length > 4);
    if (/s$/.test(w) && !atStart && plural(w) && (!blocked || demo) && !isNum(prev) && !nextVerbish) {
      if (verbStem(w)) return (PRON[prev] && !CONTR_SUBJ[prev] && prev !== 'people') ? null : 'v';
      // "a skeptic pastes", "the tool saves": determiner + singular lowercase noun + -s word
      if (!demo && (DET[prev2] || POSS[prev2]) && !plural(prev) && !/ing$/.test(prev) && /^[a-z]/.test(prevRaw)) return 'v';
    }
    // "i appreciate", "we also shipped": right after a personal pronoun comes the verb
    var PERS = { i: 1, we: 1, you: 1, they: 1, he: 1, she: 1 };
    if (/^[a-z]+$/.test(w) && !DET[w] && !PREP[w] && !POSS[w] && !NUMW[w] && !ADV_SKIP[w] && !SUBORD[w] && !DISCOURSE[w]) {
      if (PERS[prev] || ((ADV_SKIP[prev] || prev === 'now' || prev === 'then') && PERS[prev2])) return 'v';
    }
    if (VERB_BASE[w]) {
      if (atStart) return 'v';
      if (subjectish(prev, prevRaw) && !blocked) return 'v';
      if (ADV_SKIP[prev] && subjectish(prev2)) return 'v';
    }
    return null;
  }

  // "Thanks to everyone who helped" has no subject to shorten.
  var THANKS = /^["'“(]?(?:(?:many|huge|big|special|so) )?(?:thanks|thank you|grateful|kudos|props|congrats|congratulations|shout-?out)\b/i;

  // What comes before the main verb of one sentence.
  function analyzeSentence(sentence) {
    var raw = tokens(sentence);
    var low = raw.map(function (w) { return w.toLowerCase(); });
    var start = 0;
    while (start < low.length && (DISCOURSE[low[start]] || low[start] === ',')) start++;
    // "just show me the button i came for": still a command
    if (/^(just|please|simply|only|always|never)$/.test(low[start] || '') && VERB_BASE[low[start + 1]]) start++;
    var first = low[start] || '';
    var ingOpener = /^[a-z]{2,}ing$/.test(first) && first.length >= 5 && !ING_STOP[first];
    var v = -1, contraction = false;
    for (var j = start; j < low.length; j++) {
      if (low[j] === ',') continue;
      var r = verbAt(low, raw, j, start);
      if (r) { v = j; contraction = r === 'c'; break; }
    }
    if (v === -1 || THANKS.test(String(sentence).trim())) return { sentence: sentence, fragment: true, ingOpener: ingOpener, subject: '', words: 0 };
    var region = [], firstSeg = [], seg = 0;
    for (var k = start; k < v; k++) {
      if (low[k] === ',') { region = []; seg++; continue; }
      region.push(raw[k]); if (seg === 0) firstSeg.push(raw[k]);
    }
    // "my long posts, the ones i wrote, got fewer comments": the subject sits before the first comma
    if (!region.length && seg > 0 && !(VERB_BASE[low[v]] && !AUX[low[v].replace(/'/g, '')])) region = firstSeg.slice();
    var L = function (i) { return (region[i] || '').toLowerCase(); };
    var trim = function () {
      var moved = true;
      while (moved && region.length) {
        moved = false;
        if (SUBORD[L(0)] || TIME_1[L(0)]) { region.shift(); moved = true; }
        else if (TIME_D[L(0)] && TIME_N[L(1)] && region.length > 2) { region.splice(0, 2); moved = true; }
      }
      var n = region.length;
      if (n > 2 && TIME_D[L(n - 2)] && TIME_N[L(n - 1)]) region.splice(n - 2, 2);
      else if (n > 1 && TIME_1[L(n - 1)]) region.pop();
    };
    trim();
    if (contraction) region.push(raw[v].split("'")[0]);
    // "over the cap it's refused", "in my last post i said": a leading phrase, then the real subject
    if (region.length > 1 && PREP[L(0)]) {
      for (var q = region.length - 1; q > 0; q--) if (CONTR_SUBJ[L(q)] && !DET[L(q)] || L(q) === 'i' || L(q) === 'we' || L(q) === 'they' || L(q) === 'you') { region = region.slice(q); break; }
    }
    while (region.length > 1 && ADV_SKIP[region[region.length - 1].toLowerCase()]) region.pop();
    // "half of my followers", "most of the posts": count the words after "of", without a/the/my
    var count = region.length, rl = region.map(function (w) { return w.toLowerCase(); });
    if (rl.length > 2 && rl[1] === 'of' && (QUANT[rl[0]] || isNum(rl[0]))) {
      count = rl.slice(2).filter(function (w) { return !DET[w] && !POSS[w]; }).length;
    }
    return { sentence: sentence, fragment: false, ingOpener: ingOpener, subject: region.join(' '), words: count, verb: raw[v] };
  }

  // ---------- stock AI phrasing ----------
  var AI_PHRASES = [
    [/\bhere'?s (the thing|what|how|why|the deal|the truth|the kicker)\b/i, "here's the thing"],
    [/\bthe (result|catch|kicker|twist|best part|secret|truth|answer|lesson)\s*\?/i, 'the result? (reveal question)'],
    [/\bplot twist\b/i, 'plot twist'],
    [/\b(it'?s|this is|that'?s|this isn'?t|it isn'?t) not (just|only|about) [^.?!\n]{1,60}?[,;:—–]\s*(it'?s|this is|that'?s|but)\b/i, "it's not X, it's Y"],
    [/\bnot just [^.?!\n]{1,40}?,? but (also )?\b/i, 'not just X, but Y'],
    [/\bgame[- ]?chang(er|ers|ing)\b/i, 'game-changer'],
    [/\blet that sink in\b/i, 'let that sink in'],
    [/\bin today'?s (fast|digital|world|age|landscape|market|economy)/i, "in today's…"],
    [/\bin a world where\b/i, 'in a world where'],
    [/\bat the end of the day\b/i, 'at the end of the day'],
    [/\bwhen it comes to\b/i, 'when it comes to'],
    [/\bmove the needle\b|\bneedle[- ]moving\b/i, 'move the needle'],
    [/\b(deep[- ]dive|dive (in|into|deep)|delv(e|es|ed|ing))\b/i, 'dive into / delve'],
    [/\b(unlock|unleash|supercharg|elevat|empower|leverag|harness|streamlin|revolutioni[sz])(e|es|ed|ing|s)?\b/i, 'unlock / leverage / elevate'],
    [/\b(transformative|cutting[- ]edge|seamless(ly)?|robust|holistic|synerg(y|ies)|paradigm|tapestry|realm|multifaceted|nuanced|pivotal|testament to)\b/i, 'buzzword'],
    [/\b(thrilled|excited|humbled|honou?red|delighted) to (announce|share)\b/i, 'thrilled to announce'],
    [/\bbuckle up\b|\bspoiler( alert)?\s*:|\bhot take\s*:|\bunpopular opinion\s*:/i, 'hot take: / buckle up'],
    [/\bno fluff\b|\bwithout the fluff\b/i, 'no fluff'],
    [/\blet'?s (dive|break (it|this) down|unpack)\b|\blet me explain\b/i, "let's dive in"],
    [/\b(agree|thoughts)\s*\?\s*$|\bwhat do you think\s*\?|\blet me know in the comments\b|\bdrop (a|your) (comment|thoughts)\b|\btag (someone|a friend)\b|\bcomment ["'“]?\w+["'”]? (below|if|to|and)\b/im, 'engagement bait'],
    [/\b(the part|one thing|thing) i keep coming back to\b|\band it shows\b|\bthat'?s the part\b/i, "the part i keep coming back to"],
    [/\bquietly\b|\bload[- ]bearing\b|\bheavy lifting\b|\bthat'?s the real story\b/i, '2026 LinkedIn cliché'],
    [/\bjourney\b/i, 'journey'],
    [/—/, 'em dash']
  ];

  // ---------- names ----------
  // Words written with capitals in the user's text: mid-sentence capitals, inner capitals (LinkedIn), or acronyms.
  function extractNames(text) {
    var found = Object.create(null);
    splitSentences(text).forEach(function (s) {
      var toks = s.match(/[A-Za-z][A-Za-z0-9+#]*(?:[.-][A-Za-z0-9]+)*/g) || [];
      toks.forEach(function (w, i) {
        if (!/[A-Z]/.test(w) || w === 'I' || /^I'/.test(w)) return;
        var inner = /[a-z][A-Z]/.test(w) || /^[a-z]+[A-Z]/.test(w);
        var acronym = /^[A-Z0-9]{2,}$/.test(w) && /[A-Z]/.test(w);
        var midSentence = i > 0 && /^[A-Z]/.test(w);
        if (inner || acronym || midSentence) {
          if (midSentence && !inner && !acronym && COMMON[w.toLowerCase()]) return;
          found[w] = true;
        }
      });
    });
    return Object.keys(found).sort(function (a, b) { return b.length - a.length; });
  }

  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function nameMisses(text, names) {
    var misses = [];
    names.forEach(function (n) {
      var re = new RegExp('(^|[^A-Za-z0-9])(' + esc(n) + ')(?![A-Za-z0-9])', 'gi'), m;
      while ((m = re.exec(text))) { if (m[2] !== n) { misses.push({ wrote: m[2], name: n }); break; } }
    });
    return misses;
  }

  function fixNames(text, names) {
    names.forEach(function (n) {
      text = text.replace(new RegExp('(^|[^A-Za-z0-9])(' + esc(n) + ')(?![A-Za-z0-9])', 'gi'), function (m0, pre) { return pre + n; });
    });
    return text;
  }

  // Lowercase sentence starts and "I" for writers who write that way, without touching names.
  function tidyLowercase(text, names) {
    var keep = Object.create(null); (names || []).forEach(function (n) { keep[n] = true; });
    return String(text || '')
      .replace(/\bI(?=('m|'ve|'d|'ll|’m|’ve|’d|’ll)?\b)/g, 'i')
      .replace(/(^|[.!?…]\s+|\n\s*)([A-Z][a-z'’]*)/g, function (m0, pre, w) {
        var lw = w.toLowerCase().replace('’', "'");
        if (keep[w]) return m0;
        if (COMMON[lw] || PRON[lw] || DET[lw] || PREP[lw] || DISCOURSE[lw] || SUBORD[lw] || VERB_BASE[lw] || IRREG[lw] || AUX[lw.replace(/'/g, '')] || /^[a-z]+'(s|re|ve|d|ll|m|t)$/.test(lw)) return pre + w[0].toLowerCase() + w.slice(1);
        return m0;
      });
  }

  // The other way round: a writer who uses sentence case gets a capital at each line and sentence start, and "I".
  // (12/3: the prompt's lowercase examples leaked into sentence-case writers' X posts.)
  function tidySentenceCase(text, names) {
    var keep = Object.create(null); (names || []).forEach(function (n) { keep[n] = true; });
    return String(text || '')
      .replace(/(^|[^A-Za-z0-9'’./@])i(?=('m|'ve|'d|'ll|’m|’ve|’d|’ll)?([^A-Za-z0-9'’./@-]|$))/g, '$1I')
      .replace(/(^|[.!?…]\s+|\n\s*)([a-z][a-z'’]*)(?![A-Za-z0-9@/]|\.[a-z]|:\/\/)/g, function (m0, pre, w) {
        return keep[w] ? m0 : pre + w[0].toUpperCase() + w.slice(1);
      });
  }

  // ---------- voice ----------
  var EMOJI = /\p{Extended_Pictographic}/gu;
  function voiceProfile(samples) {
    var posts = String(samples || '').split(/^\s*-{3,}\s*$/m).map(function (p) { return p.trim(); }).filter(Boolean);
    samples = posts.join('\n\n');
    var sents = splitSentences(samples);
    var letterStart = sents.filter(function (s) { return /^["'“(]?[A-Za-z]/.test(s); });
    var lower = letterStart.filter(function (s) { return /^["'“(]?[a-z]/.test(s); }).length;
    var lowerShare = letterStart.length ? lower / letterStart.length : 0;
    var iLower = (samples.match(/(^|[^A-Za-z'])i(?=('m|'ve|'d|'ll)?[^A-Za-z'])/g) || []).length;
    var iUpper = (samples.match(/(^|[^A-Za-z'])I(?=('m|'ve|'d|'ll)?[^A-Za-z'])/g) || []).length;
    var n = Math.max(posts.length, 1);
    var wps = sents.length ? Math.round(sents.reduce(function (a, s) { return a + words(s); }, 0) / sents.length) : 0;
    var emoji = (samples.match(EMOJI) || []).length, tags = (samples.match(/(^|\s)#[\p{L}\d_]+/gu) || []).length;
    var lines = samples.split('\n').filter(function (l) { return l.trim(); }).length;
    var paras = splitParagraphs(samples).length;
    return {
      posts: posts.length, chars: chars(samples), sentences: sents.length,
      lowercase: letterStart.length >= 3 && lowerShare >= 0.6, lowerShare: Math.round(lowerShare * 100),
      iLower: iLower > iUpper,
      wordsPerSentence: wps,
      emojiPerPost: Math.round(emoji / n * 10) / 10, hashtagsPerPost: Math.round(tags / n * 10) / 10,
      emDash: /—/.test(samples), periods: (samples.match(/[a-z0-9][.](\s|$)/g) || []).length,
      oneLinePerParagraph: paras > 0 && lines / paras < 1.4
    };
  }

  function voiceChips(v) {
    if (!v || !v.sentences) return [];
    var c = [];
    c.push(v.lowercase ? 'lowercase starts' : 'Sentence case');
    c.push('~' + v.wordsPerSentence + ' words a sentence');
    c.push(v.emojiPerPost >= 0.5 ? 'uses emoji' : 'no emoji');
    c.push(v.hashtagsPerPost >= 0.5 ? 'uses hashtags' : 'no hashtags');
    if (v.oneLinePerParagraph) c.push('one line per paragraph');
    if (v.periods === 0) c.push('no full stops');
    return c;
  }

  // three-word phrases used twice, ignoring phrases made only of small words
  var SMALL = set('a an the i you we they it is are was were to of in on at for and but so or my your our their this that with from by be as not no do did just more than then');
  function repeats(text) {
    var w = (String(text).toLowerCase().replace(/[’']/g, "'").match(/[a-z0-9$%'][a-z0-9$%'.-]*/g) || []).map(function (x) { return x.replace(/\.+$/, ''); });
    // the hook's own words may come back once at the end (a callback), so phrases from the first paragraph are allowed
    var firstLen = (String(text).split(/\n\s*\n/)[0].toLowerCase().match(/[a-z0-9$%'][a-z0-9$%'.-]*/g) || []).length;
    var seen = Object.create(null), out = [];
    for (var i = 0; i + 2 < w.length; i++) {
      var g = w.slice(i, i + 3);
      if (g.every(function (x) { return SMALL[x]; })) continue;
      if (g.filter(function (x) { return !SMALL[x]; }).length < 2) continue;
      var k = g.join(' ');
      if (seen[k] && out.indexOf(k) === -1 && seen[k] < i - 2 && seen[k] - 1 >= firstLen) out.push(k);
      if (!seen[k]) seen[k] = i + 1;
    }
    return out;
  }

  // ---------- the post check ----------
  // kind: 'linkedin' | 'x'. ctx: {voice, names, samples}. modelSubjects: what the model said each subject was.
  // A change in the draft ("comments went from 3 to 11") must stay a change. "got 3 to 11 comments" or "3-11"
  // reads as a range, which flips the meaning (seen on a real page in testing). Rewrites like
  // "went from 3 to 11", "11, up from 3" or "3 → 11" pass.
  var NUM = '\\$?\\d[\\d,]*(?:\\.\\d+)?';
  function changePairs(draft) {
    var out = [], m, re = new RegExp('\\bfrom\\s+(?:about\\s+|around\\s+|~)?(' + NUM + ')\\s*(?:%|percent)?\\s+(?:to|→|->)\\s+(' + NUM + ')', 'gi');
    while ((m = re.exec(String(draft || '')))) out.push([m[1], m[2]]);
    return out;
  }
  function rangeMisreads(text, draft) {
    var bad = [], seen = Object.create(null);
    changePairs(draft).forEach(function (p) {
      var a = p[0].replace(/[$,]/g, ''), b = p[1].replace(/[$,]/g, '');
      var num = function (n) { return '\\$?' + esc(n).replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1,?'); };
      var re = new RegExp('(^|[^\\w$.,])(' + num(a) + '\\s*(?:%|percent)?\\s*(?:to|-|–|—)\\s*' + num(b) + '(?:\\s*(?:%|percent))?)(?![\\d,]*\\d)', 'gi'), m;
      while ((m = re.exec(text))) {
        var before = text.slice(Math.max(0, m.index - 40), m.index + m[1].length).toLowerCase();
        var key = m[2].toLowerCase();
        if (!/\bfrom\s+(?:about\s+|around\s+|~)?$/.test(before) && !seen[key]) { seen[key] = true; bad.push({ wrote: m[2].trim(), a: p[0], b: p[1] }); }
      }
    });
    return bad;
  }

  // The model's own list of subjects catches what the parser misses, but it also calls commands, whole sentences
  // and "if you…" clauses subjects. Those are not (12/2: they forced extra rounds and "you save this").
  function trustSubject(s, hit) {
    if (hit.fragment) return words(s) < words(hit.sentence) * 0.7 && !THANKS.test(hit.sentence.trim());
    if (hit.words === 0) return false;                                   // a command
    if (SUBORD[(s.split(/\s+/)[0] || '').toLowerCase()]) return false;    // "If your emails…"
    return s.toLowerCase().indexOf(hit.subject.toLowerCase()) !== -1;    // it must be about the same words
  }

  // "bullets and a short first line changed nothing": two short things joined by "and" read fine. Sending them back
  // made the model twist the fact ("that line changed nothing, bullets and…", 12/3), so they are not long subjects.
  function shortPair(subject) {
    var s = String(subject).toLowerCase().replace(/^both\s+/, '').replace(/\s+(both|all|each)$/, '');
    var parts = s.split(/\s+(?:and|or)\s+/);
    return parts.length === 2 && parts.every(function (part) {
      var w = part.split(/\s+/).filter(function (x) { return x && !DET[x] && !POSS[x]; });
      return w.length >= 1 && w.length <= 3 && !w.some(function (x) { return PREP[x] || x === ','; }) && !(/^[a-z]{2,}ing$/.test(w[0]) && !ING_STOP[w[0]]);
    });
  }

  // The writer's own sentence (as it stands in the draft) is kept: no check may push the model to reword it (12/3).
  function plain(s) { return String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9$%]+/g, ' ').trim(); }
  function ownSentence(s, draft) {
    var a = plain(s).replace(/^(?:so|but|and|also|then) /, '');
    return a.split(' ').length >= 3 && (' ' + plain(draft) + ' ').indexOf(' ' + a + ' ') !== -1;
  }

  // ---------- nothing added ----------
  // The post goes out under the writer's name, so something that happened must come from the draft.
  // A word check, not a reading of the meaning: it catches added events, added guesses and added metrics.
  var GUESS = /\b(my guess|i guess|i bet|i suspect|i think|i'd|maybe|probably|perhaps|might|could|if)\b|\?[^A-Za-z0-9]*$/i;
  var NEW_GUESS = /\b(my guess|i guess|i bet|i suspect)\b/i;
  var METRIC = set('engagement reach impressions views clicks followers revenue sales conversions traffic retention churn');
  var NUMBER_WORDS = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12', both: '2' };
  var IRREG_BASE = { grew: 'grow', grown: 'grow', went: 'go', gone: 'go', got: 'get', made: 'make', took: 'take', came: 'come', saw: 'see', found: 'find', felt: 'feel', kept: 'keep', left: 'leave', lost: 'lose', built: 'build', sent: 'send', paid: 'pay', ran: 'run', knew: 'know', thought: 'think', told: 'tell', wrote: 'write', written: 'write', brought: 'bring', bought: 'buy', held: 'hold', won: 'win', sold: 'sell', gave: 'give', did: 'do', had: 'have', began: 'begin', fell: 'fall' };
  function stem(w) {
    w = w.replace(/'s$/, '').replace(/[.,]+$/, '');
    if (NUMBER_WORDS[w]) return NUMBER_WORDS[w];
    if (IRREG_BASE[w]) return IRREG_BASE[w];
    if (/^[$]?\d/.test(w)) return w.replace(/,/g, '');
    return w.replace(/(?:ies)$/, 'y').replace(/(.)\1(?:ed|ing)$/, '$1').replace(/(?:ing|ed|es|s|e)$/, '');
  }
  function contentStems(s) {
    return tokens(String(s)).map(function (w) { return w.toLowerCase(); }).filter(function (w) {
      var b = w.replace(/'/g, '');
      return w !== ',' && !SMALL[w] && !AUX[b] && !PREP[w] && !DET[w] && !POSS[w] && !DISCOURSE[w] && !SUBORD[w] && !ADV_SKIP[w] && !PRON[w] && !/'(m|ve|re|d|ll)$/.test(w);
    }).map(stem);
  }
  function tellsPast(s) {
    return tokens(s).some(function (w, i, all) {
      var l = w.toLowerCase().replace(/'/g, '');
      if (/^(was|were|wasnt|werent|did|didnt|had|hadnt)$/.test(l)) return true;
      var prev = (all[i - 1] || '').toLowerCase();
      if (i === 0 || DET[prev] || POSS[prev] || PREP[prev]) return false;
      return (IRREG[l] && !SAME_FORM[l] && l !== 'cost' && l !== 'beat' && l !== 'hurt') || (/ed$/.test(l) && verbStem(l));
    });
  }
  // "top quarter of engagement" when the draft only says "top quarter": drop the added words on the spot, no round needed.
  function dropAddedMetric(text, draft) {
    var low = String(draft || '').toLowerCase();
    return String(text || '').replace(/\b(top (?:quarter|half|third|tenth|\d+%)) (?:of|for|in|by) ([a-z]+)\b/gi, function (m0, head, w) {
      return METRIC[w.toLowerCase()] && low.indexOf(w.toLowerCase().replace(/s$/, '')) === -1 ? head : m0;
    });
  }
  function addedClaims(text, draft, isNote) {
    if (!draft) return [];
    var have = Object.create(null), out = [];
    var stems = contentStems(draft);
    stems.forEach(function (x) { have[x] = true; });
    var draftLow = String(draft).toLowerCase();
    splitSentences(text).forEach(function (s) {
      var guess = s.match(NEW_GUESS);
      if (guess && !isNote && !NEW_GUESS.test(draft)) { out.push({ sentence: s, why: 'guess' }); return; }
      var metric = tokens(s).map(function (w) { return w.toLowerCase(); }).filter(function (w) { return METRIC[w] && draftLow.indexOf(w.replace(/s$/, '')) === -1; })[0];
      if (metric && !GUESS.test(s)) { out.push({ sentence: s, why: 'metric', word: metric }); return; }
      var past = tellsPast(s);
      if (/\?[^A-Za-z0-9]*$/.test(s) || (GUESS.test(s) && (isNote || /\b(my guess|i guess|i bet|i suspect)\b/i.test(s)))) return;
      if (isNote && !past) return;
      var c = contentStems(s);
      if (c.length < 2) return;
      var known = function (x) { return have[x] || (x.length >= 4 && stems.some(function (y) { return y.length >= 4 && (y.indexOf(x) !== -1 || x.indexOf(y) !== -1); })); };
      var hit = c.filter(known).length, anchored = c.some(function (x) { return /\d/.test(x) && have[x]; });
      if (past && hit / c.length < 0.3) out.push({ sentence: s, why: 'event' });
      else if (!isNote && !anchored && hit / c.length < 0.4) out.push({ sentence: s, why: 'claim' });
    });
    return out;
  }

  // A short draft gives a short post. A fixed 300 to 400 made the model pad a 131-character draft with new claims (12/3).
  function lengthAim(draft, isNote) {
    var d = chars(String(draft || '').trim());
    if (!d) return { min: 260, max: 400, short: false };
    if (isNote) return { min: Math.min(160, Math.max(60, d)), max: 320, short: false };
    if (d >= 300) return { min: Math.min(260, Math.round(d * 0.6)), max: 400, short: false };
    return { min: Math.max(25, Math.round(d * 0.6)), max: Math.max(120, Math.round(d * 1.15)), short: true };
  }

  function checkPost(text, kind, ctx, modelSubjects) {
    ctx = ctx || {};
    var v = ctx.voice || {}, samples = ctx.samples || '';
    text = String(text || '').trim();
    var sents = splitSentences(text);
    var items = [], fixes = [];
    var label = kind === 'x' ? 'X' : 'LinkedIn';

    // 1. short subjects + 2. no -ing openers
    var longSubj = [], ing = [];
    var analyses = sents.map(analyzeSentence);
    analyses.forEach(function (a) {
      if (ctx.draft && ownSentence(a.sentence, ctx.draft)) return;
      if (!a.fragment && a.words > 3 && !shortPair(a.subject)) longSubj.push(a);
      if (a.ingOpener) ing.push(a);
    });
    (modelSubjects || []).forEach(function (s) {
      s = String(s || '').trim();
      if (s.split(/\s+/).filter(Boolean).length > 3 && !shortPair(s) && !longSubj.some(function (a) { return a.subject.toLowerCase() === s.toLowerCase(); })) {
        var hit = analyses.filter(function (a) { return a.sentence.toLowerCase().indexOf(s.toLowerCase()) !== -1; })[0];
        if (hit && (!trustSubject(s, hit) || (ctx.draft && ownSentence(hit.sentence, ctx.draft)))) return;
        longSubj.push({ sentence: hit ? hit.sentence : s, subject: s, words: s.split(/\s+/).length });
      }
    });
    items.push({ id: 'subject', ok: !longSubj.length, label: 'Short subjects', detail: longSubj.length ? longSubj.map(function (a) { return '"' + a.subject + '" (' + a.words + ' words)'; }).join(', ') : 'every subject is short', bad: longSubj.map(function (a) { return a.sentence; }) });
    longSubj.forEach(function (a) { fixes.push(label + ': in "' + a.sentence + '" the subject "' + a.subject + '" is ' + a.words + ' words. Rewrite it so the subject is 1 to 3 words (i, you, they, most founders) and the verb comes right after, e.g. move those words behind the verb. Keep the same fact and say it plainly; if you can\'t, leave the point out.'); });
    items.push({ id: 'ing', ok: !ing.length, label: 'No -ing openers', detail: ing.length ? ing.map(function (a) { return '"' + a.sentence.split(/\s+/).slice(0, 4).join(' ') + '…"'; }).join(', ') : 'no sentence starts with an -ing word', bad: ing.map(function (a) { return a.sentence; }) });
    ing.forEach(function (a) { fixes.push(label + ': "' + a.sentence + '" starts with an -ing phrase. Start with a short subject instead ("i learned it building in public", not "building in public taught me").'); });

    // 3. stock AI phrasing (phrases the writer uses in their own samples are allowed)
    var ai = [];
    AI_PHRASES.forEach(function (p) {
      var m = text.match(p[0]);
      if (m && !p[0].test(samples)) ai.push({ phrase: m[0].trim(), label: p[1] });
    });
    items.push({ id: 'ai', ok: !ai.length, label: 'No stock AI phrasing', detail: ai.length ? ai.map(function (a) { return '"' + a.phrase + '"'; }).join(', ') : 'none found', bad: [] });
    ai.forEach(function (a) { fixes.push(label + ': remove the stock phrase "' + a.phrase + '" (' + a.label + ') and say it plainly in the writer\'s words.'); });

    // 4. names keep their capitals
    var nm = nameMisses(text, ctx.names || []);
    items.push({ id: 'names', ok: !nm.length, label: 'Names keep capitals', detail: nm.length ? nm.map(function (x) { return '"' + x.wrote + '" → "' + x.name + '"'; }).join(', ') : ((ctx.names || []).length ? 'kept: ' + ctx.names.slice(0, 4).join(', ') : 'no names to keep'), bad: [] });
    nm.forEach(function (x) { fixes.push(label + ': write "' + x.name + '" exactly like that, with its capitals (you wrote "' + x.wrote + '").'); });

    // 4b. no repeated phrase (the same three words twice reads robotic)
    // words the draft itself repeats ("sent 40 … sent 40 more") may come back
    var draftWords = plain(ctx.draft || '').split(' ');
    var rep = repeats(text).filter(function (g) {
      return !g.split(' ').every(function (w) { return SMALL[w] || draftWords.filter(function (d) { return d === plain(w); }).length >= 2; });
    });
    items.push({ id: 'repeat', ok: !rep.length, label: 'No repeated phrases', detail: rep.length ? rep.map(function (r) { return '"' + r + '"'; }).join(', ') : 'no phrase used twice', bad: [] });
    rep.forEach(function (r) { fixes.push(label + ': "' + r + '" appears twice. Say it once and use the space for something new.'); });

    // 4c. a change stays a change (only shown when the draft has a "from X to Y")
    if (changePairs(ctx.draft).length) {
      var rr = rangeMisreads(text, ctx.draft);
      items.push({ id: 'change', ok: !rr.length, label: 'Changes stay changes', detail: rr.length ? rr.map(function (r) { return '"' + r.wrote + '" reads as a range'; }).join(', ') : 'every "from X to Y" still reads as a change',
        bad: sents.filter(function (s) { return rr.some(function (r) { return s.indexOf(r.wrote) !== -1; }); }) });
      rr.forEach(function (r) { fixes.push(label + ': "' + r.wrote + '" reads as a range, but the draft says it went from ' + r.a + ' to ' + r.b + '. Write it as a change, e.g. "went from ' + r.a + ' to ' + r.b + '" or "' + r.b + ', up from ' + r.a + '".'); });
    }

    // 4d. nothing added: no event, guess or metric that isn't in the draft
    if (ctx.draft) {
      var add = addedClaims(text, ctx.draft, ctx.isNote);
      items.push({ id: 'added', ok: !add.length, label: 'Nothing added', detail: add.length ? add.map(function (a) { return '"' + a.sentence + '"'; }).join(', ') : 'no event, guess or metric that isn\'t in your draft (a word check)', bad: add.map(function (a) { return a.sentence; }) });
      add.forEach(function (a) {
        fixes.push(label + ': "' + a.sentence + '" ' + (a.why === 'guess' ? 'is a guess the INPUT doesn\'t make. Remove it and end on the INPUT\'s own strongest fact or advice.'
          : a.why === 'metric' ? 'adds "' + a.word + '", which the INPUT doesn\'t say. Use only the INPUT\'s words for that number.'
          : a.why === 'claim' ? 'says something the INPUT doesn\'t say. Remove it, or say the INPUT\'s own point in its own words. A shorter post is fine.'
          : 'says something happened that the INPUT doesn\'t say. Remove it' + (ctx.isNote ? ', or turn it into a guess ("my guess is …") or advice' : '') + '.'));
      });
    }

    // 5. shape
    var n = chars(text);
    if (kind === 'x') {
      var dLen = chars(String(ctx.draft || '').trim()), xMin = dLen && dLen < 100 && !ctx.isNote ? Math.max(25, Math.round(dLen * 0.6)) : 60;
      var okLen = n >= xMin && n <= 280;
      items.push({ id: 'length', ok: okLen, label: 'Fits one post', detail: n + ' / 280 characters', bad: [] });
      if (!okLen) fixes.push('X: the post is ' + n + ' characters, blank lines included. ' + (n > 280 ? 'Cut it to at most 250: drop the least important line, keep the others as they are.' : 'Make it at least ' + xMin + ' characters.'));
      var blocksX = splitParagraphs(text), hook = (text.split('\n')[0] || '').trim();
      var okHook = chars(hook) <= 70;
      items.push({ id: 'hook', ok: okHook, label: 'Short first line', detail: 'first line ' + chars(hook) + ' characters (aim for 60 or fewer)', bad: okHook ? [] : [hook] });
      if (!okHook) fixes.push('X: the first line is ' + chars(hook) + ' characters. Make it at most 55: only the result or the claim. Move the rest to the next line.');
      var starts = blocksX.filter(function (b) { return b.indexOf('\n') === -1; }).map(function (b) { return plain(b).split(' ')[0]; });
      var sameStart = starts.length >= 3 && starts.every(function (w) { return w === starts[0]; });
      var longX = [], minBlocks = n < 60 ? 1 : n < 110 ? 2 : 3;
      blocksX.forEach(function (b) { b.split('\n').forEach(function (l) { if (chars(l) > 100) longX.push(l); }); });
      var okLay = !longX.length && !sameStart && blocksX.length >= minBlocks && blocksX.length <= 7;
      items.push({ id: 'layout', ok: okLay, label: 'Spaced lines', detail: longX.length ? longX.length + ' line(s) over 100 characters' : sameStart ? 'every line starts with "' + starts[0] + '"' : blocksX.length + ' lines or lists with a blank line between', bad: longX });
      if (sameStart) fixes.push('X: every line starts with "' + starts[0] + '". Start at least one line another way; a line the writer wrote in the INPUT is best.');
      longX.forEach(function (l) { fixes.push('X: "' + l + '" is ' + chars(l) + ' characters on one line. Split it into two lines of one thought each, or cut it to 70 characters.'); });
      if (!longX.length && !sameStart && !okLay) fixes.push('X: the post has ' + blocksX.length + ' line' + (blocksX.length > 1 ? 's' : '') + '. Write 3 to 6 lines, one thought each.');
    } else {
      var paras = splitParagraphs(text);
      var firstP = paras[0] || '';
      var aim = lengthAim(ctx.draft, ctx.isNote);
      var okLen2 = n >= aim.min && n <= 460;
      items.push({ id: 'length', ok: okLen2, label: 'Length', detail: n + ' characters (aim ' + (aim.short ? 'about as long as your draft, no padding' : '300–400') + ')', bad: [] });
      if (!okLen2) fixes.push('LinkedIn: the post is ' + n + ' characters. Make it ' + (aim.short && n > 460 ? 'at most 400 characters.' : aim.short ? 'at least ' + aim.min + ' characters, using only what the INPUT says.' : '300 to 400 characters.'));
      var okFold = chars(firstP) <= 210 && chars(firstP) >= 20;
      items.push({ id: 'fold', ok: okFold, label: 'Point before …more', detail: 'first paragraph ' + chars(firstP) + ' characters (LinkedIn cuts at about 210)', bad: okFold ? [] : [firstP] });
      if (!okFold) fixes.push('LinkedIn: the first paragraph is ' + chars(firstP) + ' characters. Put the main point in a first paragraph of at most 200 characters, then a blank line.');
      var walls = paras.filter(function (p) { return chars(p) > 240 || splitSentences(p).length > 3; });
      items.push({ id: 'paras', ok: !walls.length, label: 'Short paragraphs', detail: walls.length ? walls.length + ' paragraph(s) too long' : paras.length + ' paragraphs, none over 240 characters', bad: walls });
      walls.forEach(function (p) { fixes.push('LinkedIn: split this paragraph into short ones of 1 or 2 sentences with a blank line between: "' + p.slice(0, 80) + '…"'); });
    }

    // 6. extras that should follow the writer's habits
    var extra = [];
    var tagN = (text.match(/(^|\s)#[\p{L}\d_]+/gu) || []).length, emoN = (text.match(EMOJI) || []).length, qN = (text.match(/\?/g) || []).length;
    if (tagN && (v.hashtagsPerPost || 0) < 0.5) extra.push(['hashtags', 'remove the hashtags; the writer does not use them']);
    else if (tagN > 3) extra.push(['hashtags', 'use at most 3 hashtags']);
    if (emoN && (v.emojiPerPost || 0) < 0.5) extra.push(['emoji', 'remove the emoji; the writer does not use them']);
    else if (emoN > 3) extra.push(['emoji', 'use at most 3 emoji']);
    if (qN > 1) extra.push(['questions', 'ask at most one question']);
    items.push({ id: 'extras', ok: !extra.length, label: 'Matches your habits', detail: extra.length ? extra.map(function (e) { return e[0]; }).join(', ') : 'hashtags, emoji and questions match your posts', bad: [] });
    extra.forEach(function (e) { fixes.push(label + ': ' + e[1] + '.'); });

    return { ok: items.every(function (i) { return i.ok; }), sentences: sents.length, chars: n, items: items, fixes: fixes, failed: items.filter(function (i) { return !i.ok; }).map(function (i) { return i.id; }) };
  }

  global.LPKChecks = {
    splitSentences: splitSentences, splitParagraphs: splitParagraphs, analyzeSentence: analyzeSentence,
    extractNames: extractNames, nameMisses: nameMisses, fixNames: fixNames, tidyLowercase: tidyLowercase, tidySentenceCase: tidySentenceCase,
    voiceProfile: voiceProfile, voiceChips: voiceChips, checkPost: checkPost, chars: chars, layoutX: layoutX, addedClaims: addedClaims, dropAddedMetric: dropAddedMetric, lengthAim: lengthAim
  };
})(typeof window !== 'undefined' ? window : globalThis);
