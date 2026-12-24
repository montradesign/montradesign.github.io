/* ==========================================================================
   MONTRA — interactions
   No dependencies. Each block is independent and safe to remove.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  // matchMedia is missing or partial in some old and embedded browsers
  function mq(query) {
    try { return window.matchMedia ? window.matchMedia(query) : null; } catch (err) { return null; }
  }
  function onMq(query, fn) {
    var m = mq(query);
    if (!m) return;
    if (m.addEventListener) m.addEventListener('change', fn);
    else if (m.addListener) m.addListener(fn);   // Safari 13 and older
  }
  var reduceMotion = !!(mq('(prefers-reduced-motion: reduce)') || {}).matches;
  var finePointer = !!(mq('(hover: hover) and (pointer: fine)') || {}).matches;

  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var easeInOut = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 4); };

  /* ---------- Wording the script writes, per page language ---------------- */
  var WORDS = {
    'Close': ['Fermer', 'Schließen', 'Chiudi'],
    'Menu': ['Menu', 'Menü', 'Menu'],
    'Play': ['Lecture', 'Abspielen', 'Riproduci'],
    'Pause': ['Pause', 'Pause', 'Pausa'],
    'Send message': ['Envoyer', 'Nachricht senden', 'Invia messaggio'],
    'Continue in email': ['Continuer par e-mail', 'Weiter per E-Mail', 'Continua via email'],
    'Sending': ['Envoi en cours', 'Wird gesendet', 'Invio in corso'],
    'Please enter your name.': ['Veuillez indiquer votre nom.', 'Bitte geben Sie Ihren Namen ein.', 'Inserisci il tuo nome.'],
    'Please enter your email address.': ['Veuillez indiquer votre adresse e-mail.', 'Bitte geben Sie Ihre E-Mail-Adresse ein.', 'Inserisci il tuo indirizzo email.'],
    'That email doesn’t look right. Check for typos, e.g. name@company.com.': ['Cette adresse semble incorrecte. Vérifiez la saisie, par ex. nom@entreprise.com.', 'Diese E-Mail-Adresse sieht nicht richtig aus. Bitte prüfen, z. B. name@firma.de.', 'Questa email non sembra corretta. Controlla, es. nome@azienda.it.'],
    'Please choose a project type.': ['Veuillez choisir un type de projet.', 'Bitte wählen Sie eine Art von Projekt.', 'Scegli il tipo di progetto.'],
    'Please say a little about the project.': ['Dites-nous quelques mots sur le projet.', 'Bitte erzählen Sie kurz etwas zum Projekt.', 'Raccontaci qualcosa del progetto.'],
    'A few more details help you get a proper reply (at least 20 characters).': ['Quelques détails de plus permettent une vraie réponse (20 caractères minimum).', 'Mit ein paar Details mehr können wir richtig antworten (mindestens 20 Zeichen).', 'Qualche dettaglio in più aiuta a risponderti bene (almeno 20 caratteri).'],
    'Name': ['Nom', 'Name', 'Nome'],
    'Email': ['E-mail', 'E-Mail', 'Email'],
    'Business': ['Entreprise', 'Unternehmen', 'Attività'],
    'Project type': ['Type de projet', 'Art des Projekts', 'Tipo di progetto'],
    'One more step: press send in your email app.': ['Encore une étape : appuyez sur Envoyer dans votre messagerie.', 'Noch ein Schritt: Drücken Sie in Ihrem E-Mail-Programm auf Senden.', 'Ancora un passo: premi Invia nella tua app di posta.'],
    'It should open with your message ready. If nothing opens, copy the message and send it to {email}.': ['Elle devrait s’ouvrir avec votre message prêt. Si rien ne s’ouvre, copiez le message et envoyez-le à {email}.', 'Es sollte sich mit Ihrer fertigen Nachricht öffnen. Falls nicht, kopieren Sie die Nachricht und senden Sie sie an {email}.', 'Dovrebbe aprirsi con il messaggio già pronto. Se non si apre nulla, copia il messaggio e invialo a {email}.'],
    'Copy the message': ['Copier le message', 'Nachricht kopieren', 'Copia il messaggio'],
    'Copied': ['Copié', 'Kopiert', 'Copiato'],
    'Your message': ['Votre message', 'Ihre Nachricht', 'Il tuo messaggio'],
    'Website enquiry from {name}': ['Demande via le site de {name}', 'Website-Anfrage von {name}', 'Richiesta dal sito di {name}'],
    'Thank you, {name}. Your message is on its way.': ['Merci, {name}. Votre message est en route.', 'Danke, {name}. Ihre Nachricht ist unterwegs.', 'Grazie, {name}. Il tuo messaggio è in viaggio.'],
    'You’ll get a reply at {email}.': ['La réponse arrivera à {email}.', 'Die Antwort geht an {email}.', 'Riceverai una risposta a {email}.'],
    'Your message didn’t send.': ['Votre message n’est pas parti.', 'Ihre Nachricht wurde nicht gesendet.', 'Il messaggio non è stato inviato.'],
    'Something went wrong on this side. Your details are still in the form, so please try again in a moment.': ['Une erreur s’est produite de notre côté. Vos informations sont toujours dans le formulaire : réessayez dans un instant.', 'Bei uns ist etwas schiefgelaufen. Ihre Angaben stehen noch im Formular, bitte versuchen Sie es gleich noch einmal.', 'Qualcosa è andato storto dalla nostra parte. I dati sono ancora nel modulo: riprova tra poco.'],
    'You can also write to {email}.': ['Vous pouvez aussi écrire à {email}.', 'Sie können auch an {email} schreiben.', 'Puoi anche scrivere a {email}.']
  };
  var col = ['fr', 'de', 'it'].indexOf(root.lang);
  // the English text is the key; {name} and {email} are filled in afterwards
  var t = function (text, fill) {
    var out = col > -1 && WORDS[text] ? WORDS[text][col] : text;
    return out.replace(/\{(\w+)\}/g, function (m, key) { return fill && key in fill ? fill[key] : m; });
  };

  /* One scroll/resize loop for everything that follows the scroll position */
  var frameTasks = [];
  var ticking = false;
  function requestFrame() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY || root.scrollTop || 0;
      var vh = window.innerHeight;
      // one failing task must never freeze the others (nav, tone, reveals)
      for (var i = 0; i < frameTasks.length; i++) {
        try { frameTasks[i](y, vh); } catch (err) { frameTasks.splice(i--, 1); }
      }
    });
  }
  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame);

  /* ---------- Text splitting: words rise out of a mask -------------------- */
  function splitWords(el) {
    var index = 0;
    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          child.textContent.split(/([ \t\r\n]+)/).forEach(function (part) {
            if (!part) return;
            if (/^[ \t\r\n]+$/.test(part)) { frag.appendChild(doc.createTextNode(' ')); return; }
            var mask = doc.createElement('span'); mask.className = 'wm';
            var inner = doc.createElement('span'); inner.className = 'wi';
            inner.style.setProperty('--i', index++);
            inner.textContent = part;
            mask.appendChild(inner); frag.appendChild(mask);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) { walk(child); }
      });
    }
    el.setAttribute('aria-label', el.textContent.replace(/[ \t\r\n]+/g, ' ').trim());
    walk(el);
  }
  $$('[data-split]').forEach(splitWords);

  /* Statement: words light up as you read down the page */
  var statement = $('[data-words]');
  var statementWords = [];
  if (statement) {
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          child.textContent.split(/([ \t\r\n]+)/).forEach(function (part) {
            if (!part) return;
            if (/^[ \t\r\n]+$/.test(part)) { frag.appendChild(doc.createTextNode(' ')); return; }
            var w = doc.createElement('span'); w.className = 'w'; w.textContent = part;
            statementWords.push(w); frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) { wrap(child); }
      });
    })(statement);
    if (!reduceMotion) {
      frameTasks.push(function (y, vh) {
        var r = statement.getBoundingClientRect();
        var p = clamp((vh * 0.88 - r.top) / (vh * 0.55 + r.height * 0.5), 0, 1);
        var n = statementWords.length;
        for (var i = 0; i < n; i++) {
          var o = clamp(p * (n + 4) - i, 0, 1);
          statementWords[i].style.setProperty('--o', (0.16 + 0.84 * o).toFixed(3));
        }
      });
    }
  }

  /* Footer lockup: spread the small line to the width of the wordmark */
  $$('[data-spread]').forEach(function (el) {
    var text = el.textContent;
    el.textContent = '';
    text.split('').forEach(function (ch) {
      var s = doc.createElement('span');
      if (ch === ' ') { s.style.width = '0.35em'; } else { s.textContent = ch; }
      s.setAttribute('aria-hidden', 'true');
      el.appendChild(s);
    });
  });

  /* ---------- Reveal on scroll ------------------------------------------- */
  var revealEls = $$('[data-reveal], [data-split]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { revealIO.observe(el); });
    // Safety net: never leave content hidden if the observer has not fired
    window.setTimeout(function () {
      revealEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-in');
      });
    }, 2500);
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Page tone + thread strength follow the section in view ------ */
  var hero = $('.hero');
  var heroPin = $('.hero__pin');
  function heroProgress() {
    if (!hero || !heroPin) return 0;
    var span = Math.max(1, hero.offsetHeight - heroPin.offsetHeight);
    return ((window.scrollY || root.scrollTop || 0) - hero.offsetTop) / span;
  }
  var tonedSections = $$('[data-tone]').filter(function (el) { return el !== body; });
  var thread = $('.thread');
  var toneKey = '';
  var has3d = false;
  frameTasks.push(function (y, vh) {
    var probe = vh * 0.52;
    var current = tonedSections[0];
    for (var i = 0; i < tonedSections.length; i++) {
      if (tonedSections[i].getBoundingClientRect().top <= probe) current = tonedSections[i];
    }
    if (!current) return;
    var tone = current.getAttribute('data-tone');
    var strength = current.getAttribute('data-thread') || '0';
    if (current === hero && has3d) {
      var hp = heroProgress();
      // by now the metal covers the view (or, with the context lost, the curtain does)
      if (hp > (hero.classList.contains('gl-lost') ? 0.9 : 0.56)) tone = 'dark';
      if (hp > 0.12) strength = '0';      // the band steps aside for the camera move
    }
    // while the pinned hero still covers the top of the screen it would cut the band in half
    else if (has3d && hero && hero.getBoundingClientRect().bottom > 0) strength = '0';
    var key = tone + '|' + strength;
    if (key === toneKey) return;
    toneKey = key;
    body.setAttribute('data-tone', tone);
    if (thread) thread.style.setProperty('--thread-o', strength);
  });

  /* ---------- Navigation -------------------------------------------------- */
  var nav = $('.nav');
  var lastY = 0;
  if (nav) frameTasks.push(function (y, vh) {
    nav.classList.toggle('is-scrolled', y > (hero ? hero.offsetTop + hero.offsetHeight - vh * 0.5 : 24));
    var goingDown = y > lastY + 4;
    var goingUp = y < lastY - 4;
    if (!body.classList.contains('menu-open')) {
      if (goingDown && y > vh * 0.9) nav.classList.add('is-hidden');
      else if (goingUp || y < vh * 0.9) nav.classList.remove('is-hidden');
    }
    if (goingDown || goingUp) lastY = y;
  });

  // Current section in the nav
  var navLinks = $$('.nav__links .nav__link');
  var linkTargets = navLinks.map(function (a) {
    var id = (a.getAttribute('href') || '').replace(/^#/, '');
    return id ? doc.getElementById(id) : null;
  });
  frameTasks.push(function (y, vh) {
    var active = -1;
    linkTargets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top <= vh * 0.45) active = i; });
    // Studio stays current through the founders and process sections
    navLinks.forEach(function (a, i) {
      if (i === active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  });

  // Mobile menu
  var toggle = $('.nav__toggle');
  var menu = $('#menu');
  var toggleText = $('.nav__toggle-text');
  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    toggle.setAttribute('aria-expanded', String(open));
    if (toggleText) toggleText.textContent = t(open ? 'Close' : 'Menu');
    body.classList.toggle('menu-open', open);
    if (nav) nav.classList.remove('is-hidden');
    $$('a', menu).forEach(function (a) { a.tabIndex = open ? 0 : -1; });
    if (open) {
      var first = $('a', menu);
      // only move focus if the menu is still open once the panel has slid in
      if (first) window.setTimeout(function () { if (menu.classList.contains('is-open')) first.focus({ preventScroll: true }); }, 350);
    }
  }
  if (toggle && menu) {
    setMenu(false);
    toggle.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    doc.addEventListener('keydown', function (e) {
      if (!menu.classList.contains('is-open')) return;
      if (e.key === 'Escape') { setMenu(false); toggle.focus(); }
      if (e.key === 'Tab') { // keep focus inside the open menu
        var focusables = [toggle].concat($$('a', menu));
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    onMq('(min-width: 861px)', function (m) { if (m.matches) setMenu(false); });
  }

  // Language menu: closes on Escape or a click elsewhere
  var lang = $('.lang');
  if (lang) {
    doc.addEventListener('click', function (e) { if (!lang.contains(e.target)) lang.open = false; });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && lang.open) { lang.open = false; $('summary', lang).focus(); }
    });
  }

  /* ---------- Hero: the symbol as a real 3D object -------------------------
     The MONTRA symbol is modelled as a solid (two posts, two woven diagonals)
     and ray-marched in a fragment shader, so it has true depth, reflections
     and parallax. Scrolling drives one camera move: the object turns once,
     then the camera falls into the metal until it fills the screen, which is
     the cut to the dark sections below. Falls back to the still image when
     WebGL is unavailable or reduced motion is requested. */
  var symbol = $('#symbol');
  var heroFades = $$('.hero__fade');
  var heroLetters = $$('.hero__wordmark > g');
  var heroCurtain = $('.hero__curtain');
  var heroCanvas = $('.hero__gl');
  var statementSection = $('.statement');
  heroLetters.forEach(function (g, i) { g.style.setProperty('--i', i); });

  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes;uniform mat3 uRot;uniform vec3 uFocus;uniform float uDist;',
    'uniform vec2 uShift;uniform float uTan;uniform float uFlat;uniform float uPx;',
    // Model dimensions (object is 2 units wide)
    'const float X=1.0;const float HW=0.19;const float HD=0.115;const float HWD=0.17;',
    'const float XC=0.81;const float RAD=0.016;const float CT=0.78716;const float ST=0.61674;',
    'const float ZD=0.111;const float ZE=0.012;const float GR=0.056;',
    'float box(vec3 p,vec3 b){vec3 q=abs(p)-b+RAD;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-RAD;}',
    // posts lean from the front diagonal at one end to the back diagonal at the other,
    // so the band reads as one continuous woven loop with every member straight
    'float leg(vec3 p){float ax=abs(p.x);',
    '  float zc=sign(p.x)*(ZD-ZE)*p.y;',
    '  float d=box(vec3(ax-XC,p.y,p.z-zc),vec3(HW,2.5,HD))*0.994;',
    '  d=max(d,-ST*ax+CT*p.y-HWD);d=max(d,-(ST*ax+CT*p.y)-HWD);return d;}',
    // front diagonal: bottom-left to top-right. back diagonal is its mirror.
    'float diagF(vec3 p){float u=CT*p.x+ST*p.y;float v=-ST*p.x+CT*p.y;',
    '  return max(box(vec3(u,v,p.z-ZD),vec3(3.,HWD,HD)),abs(p.x)-X);}',
    'float diagB(vec3 p){float u=CT*p.x-ST*p.y;float v=ST*p.x+CT*p.y;',
    '  return max(box(vec3(u,v,p.z+ZD),vec3(3.,HWD,HD)),abs(p.x)-X);}',
    'float map(vec3 p){return min(leg(p),min(diagF(p),diagB(p)));}',
    'vec3 nrm(vec3 p){vec2 e=vec2(0.0012,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}',
    // Studio environment: soft overhead box, a key light, two strip lights, dark floor
    'vec3 env(vec3 r){',
    '  float up=smoothstep(-0.3,1.,r.y);',
    '  vec3 c=mix(vec3(0.01),vec3(0.17),up*up);',
    // key softbox, upper left front
    '  c+=vec3(1.5)*smoothstep(0.78,0.96,dot(r,normalize(vec3(-0.52,0.62,0.58))));',
    // fill, right
    '  c+=vec3(0.55)*smoothstep(0.86,0.98,dot(r,normalize(vec3(0.8,0.2,0.56))));',
    // overhead strip and two vertical strips: these are what slide across the faces as it turns
    '  c+=vec3(0.8)*smoothstep(0.09,0.,abs(r.y-0.82))*smoothstep(0.9,0.2,abs(r.x));',
    '  c+=vec3(0.42)*smoothstep(0.07,0.,abs(r.x+0.66-r.y*0.22))*smoothstep(-0.6,0.3,r.y);',
    '  c+=vec3(0.3,0.3,0.36)*smoothstep(0.1,0.,abs(r.x-0.46+r.z*0.25))*smoothstep(-0.3,0.5,r.z);',
    // the bright page behind the camera and a dim floor bounce
    '  c+=vec3(0.085)*smoothstep(0.2,1.,r.z);',
    '  c+=vec3(0.05)*smoothstep(0.5,0.,abs(r.y+0.15));',
    '  return c;}',
    'vec3 shade(vec3 p,vec3 rd,float t){',
    '  vec3 n=nrm(p);',
    '  float dl=leg(p);float df=diagF(p);float db=diagB(p);',
    // engraved inset line on the broad faces, like the supplied render
    '  float v;float hw;',
    '  if(df<=dl&&df<=db){v=-ST*p.x+CT*p.y;hw=HWD;}else if(db<=dl){v=ST*p.x+CT*p.y;hw=HWD;}else{v=abs(p.x)-XC;hw=HW;}',
    '  float face=smoothstep(0.75,0.95,abs(n.z));',
    '  float w=max(uPx*t*1.6,0.0052);',
    '  float g=abs(abs(v)-(hw-GR));',
    '  float groove=face*(1.-smoothstep(w*0.5,w*1.7,g));',
    '  float lip=face*(1.-smoothstep(w*0.4,w*1.6,abs(abs(v)-(hw-GR+w*2.4))));',
    '  vec3 nw=uRot*n;vec3 rdw=uRot*rd;',
    '  vec3 r=reflect(rdw,nw);',
    '  float nv=clamp(dot(nw,-rdw),0.,1.);',
    '  float fres=0.5+0.5*pow(1.-nv,4.);',
    '  float ao=clamp(0.35+0.65*map(p+n*0.11)/0.11,0.,1.);',
    '  vec3 col=env(r)*fres*vec3(0.92,0.93,0.97);',
    '  col+=vec3(0.018)*(0.5+0.5*nw.y);',
    '  col*=ao;',
    '  col*=1.-groove*0.78;col+=vec3(0.2)*lip;',
    '  col=col/(1.+col*0.55);',
    '  col=pow(col,vec3(0.4545));',
    '  return mix(col,vec3(0.0627),uFlat);}',
    'void main(){',
    '  vec2 uv=(gl_FragCoord.xy-0.5*uRes)/(0.5*uRes.y);',
    '  vec3 rd=normalize(vec3((uv-uShift)*uTan,-1.))*uRot;',
    '  vec3 ro=vec3(0.,0.,uDist)*uRot+uFocus;',
    '  float b=dot(ro,rd);float c=dot(ro,ro)-2.6;float h=b*b-c;',
    '  if(h<0.){gl_FragColor=vec4(0.);return;}',
    '  h=sqrt(h);float t=max(-b-h,0.);float tmax=-b+h;',
    '  float best=1e9;float tb=t;float hit=0.;',
    '  for(int i=0;i<84;i++){',
    '    float d=map(ro+rd*t);',
    '    float cone=uPx*t+0.00035;',
    '    if(d<cone*0.5){hit=1.;break;}',
    '    float q=d/cone;if(q<best){best=q;tb=t;}',
    '    t+=d*0.9;if(t>tmax)break;}',
    '  if(hit>0.5){gl_FragColor=vec4(shade(ro+rd*t,rd,t),1.);return;}',
    // silhouette antialiasing: rays that graze the edge get partial coverage
    '  float a=1.-smoothstep(0.5,1.6,best);',
    '  if(a<=0.003){gl_FragColor=vec4(0.);return;}',
    '  gl_FragColor=vec4(shade(ro+rd*tb,rd,tb)*a,a);}'
  ].join('\n');

  var FOCUS_Z = 0.111 + 0.115;   // front face of the front diagonal at the crossing
  var TAN_HALF = Math.tan(13 * Math.PI / 180);

  function initSymbol3D() {
    if (!heroCanvas || !symbol || reduceMotion) return false;
    var gl = null;
    try {
      // failIfMajorPerformanceCaveat: software-only GL would turn the ray-march into a slideshow
      var opts = { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true };
      gl = heroCanvas.getContext('webgl', opts) || heroCanvas.getContext('experimental-webgl', opts);
    } catch (err) { gl = null; }
    if (!gl) return false;

    // Everything the GPU holds is built here, so it can be rebuilt after a lost context
    var U = {};
    // Asking for a compile or link result makes the page wait for the graphics driver, which froze
    // first visits. Where the browser can say when it has finished, ask only then.
    function build(done) {
      try {
        var parallel = gl.getExtension('KHR_parallel_shader_compile');
        var prog = gl.createProgram();
        [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (part) {
          var s = gl.createShader(part[0]);
          gl.shaderSource(s, part[1]); gl.compileShader(s); gl.attachShader(prog, s);
        });
        gl.linkProgram(prog);
        var finish = function () {
          // a shader that failed to compile fails the link too
          if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { done(false); return; }
          gl.useProgram(prog);
          var buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
          var loc = gl.getAttribLocation(prog, 'p');
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
          ['uRes', 'uRot', 'uFocus', 'uDist', 'uShift', 'uTan', 'uFlat', 'uPx'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
          done(true);
        };
        if (!parallel) { finish(); return; }
        (function wait() {
          if (gl.isContextLost()) return;   // the restore handler starts again
          if (gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) finish(); else requestAnimationFrame(wait);
        })();
      } catch (err) { done(false); }
    }

    var dpr = 1, cw = 0, ch = 0, quality = 2;
    var stage = { cx: 0, cy: 0, w: 1 };
    function measure() {
      var pin = heroCanvas.parentNode;
      cw = pin.clientWidth; ch = pin.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, cw < 861 ? 1.5 : 2, quality);
      // keep the pixel count sane on large and high-density displays
      while (cw * ch * dpr * dpr > 3800000 && dpr > 1) dpr -= 0.125;
      // phones fire resize as the address bar moves; reallocating an unchanged canvas would stutter
      var pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
      if (heroCanvas.width !== pw || heroCanvas.height !== ph) { heroCanvas.width = pw; heroCanvas.height = ph; }
      gl.viewport(0, 0, heroCanvas.width, heroCanvas.height);
      var pr = pin.getBoundingClientRect(), sr = symbol.getBoundingClientRect();
      stage.cx = sr.left - pr.left + sr.width / 2;
      stage.cy = sr.top - pr.top + sr.height / 2;
      stage.w = Math.max(1, sr.width);
    }
    measure();
    window.addEventListener('resize', measure);

    // Context lost (GPU reset, tab put to sleep, too many contexts): keep the layout exactly
    // as it is and show the still image; pick the 3D back up if the browser restores it.
    var lost = false, gaveUp = false, ready = false, stillTimer = 0;
    function built(ok) {
      window.clearTimeout(stillTimer);
      if (!ok) {          // no 3D after all: the plain hero with the still image
        gaveUp = true; has3d = false;
        hero.classList.remove('has-3d', 'gl-lost'); hero.classList.add('no-3d');
        requestFrame();
        return;
      }
      ready = true; hero.classList.remove('gl-lost'); run();
    }
    heroCanvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; hero.classList.add('gl-lost'); });
    heroCanvas.addEventListener('webglcontextrestored', function () {
      if (gaveUp) return;
      lost = false; ready = false; measure(); build(built);
    });

    var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    if (finePointer) {
      window.addEventListener('pointermove', function (e) {
        pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
        pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }

    var introStart = 0;
    var lerp = function (a, b, t) { return a + (b - a) * t; };
    var seg = function (p, a, b) { return clamp((p - a) / (b - a), 0, 1); };

    function draw(now) {
      if (lost || !cw || !ch) return;
      var p = clamp(heroProgress(), 0, 1);
      if (!introStart) introStart = now;
      var intro = 1 - easeOut(clamp((now - introStart) / 2100, 0, 1));   // 1 → 0
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;

      var calm = 1 - easeInOut(seg(p, 0, 0.3));          // idle motion fades as the move starts
      var time = now / 1000;
      // one full turn, ending square to the camera
      var ry = lerp(-0.42, Math.PI * 2, easeInOut(seg(p, 0, 0.74)))
             + calm * (Math.sin(time * 0.45) * 0.1 + pointer.x * 0.2) - intro * 2.5;
      // the camera rises a little through the turn so the edge-on moments show depth, not a sliver
      var rx = 0.13 * (1 - seg(p, 0, 0.7)) + Math.sin(seg(p, 0, 0.66) * Math.PI) * 0.3
             + calm * (Math.sin(time * 0.33) * 0.035 + pointer.y * 0.1) + intro * 0.35;
      var rz = Math.sin(seg(p, 0.08, 0.78) * Math.PI) * -0.16;

      // camera: start framed to the hero slot, then fall into the front band
      var dist0 = ch / (TAN_HALF * stage.w * 0.93);
      var f = seg(p, 0.04, 0.92);
      var fall = f * f * (1.7 - 0.7 * f);                // slow start, steady dive
      var dist = Math.exp(lerp(Math.log(dist0), Math.log(0.17), fall));
      dist *= 1 + intro * 0.45;
      var foc = easeInOut(seg(p, 0.28, 0.72));
      var settle = 1 - easeInOut(seg(p, 0, 0.32));
      var sx = (stage.cx - cw / 2) / (ch / 2) * settle;
      var sy = -(stage.cy - ch / 2) / (ch / 2) * settle + calm * Math.sin(time * 0.7) * 0.008;

      var cx = Math.cos(rx), sxn = Math.sin(rx), cy = Math.cos(ry), syn = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
      // R = Rx * Ry * Rz (object → view), column-major
      var m = [
        cy * cz, sxn * syn * cz + cx * sz, -cx * syn * cz + sxn * sz,
        -cy * sz, -sxn * syn * sz + cx * cz, cx * syn * sz + sxn * cz,
        syn, -sxn * cy, cx * cy
      ];
      gl.uniform2f(U.uRes, heroCanvas.width, heroCanvas.height);
      gl.uniformMatrix3fv(U.uRot, false, m);
      gl.uniform3f(U.uFocus, 0, 0, FOCUS_Z * foc);
      gl.uniform1f(U.uDist, dist);
      gl.uniform2f(U.uShift, sx, sy);
      gl.uniform1f(U.uTan, TAN_HALF);
      gl.uniform1f(U.uFlat, easeInOut(seg(p, 0.76, 0.92)));
      gl.uniform1f(U.uPx, 2 * TAN_HALF / heroCanvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // Render only while the hero is on screen
    var visible = true, running = false;
    function run() {
      if (running) return;
      running = true;
      var last = 0, slow = 0, crawl = 0, counted = 0, strikes = 0;
      requestAnimationFrame(function frame(now) {
        if (!visible || doc.hidden || lost || !ready) { running = false; return; }
        // if the device struggles, step the render resolution down (a little soft beats stuttering)
        if (last) {
          var dt = now - last;
          if (dt < 200) { counted++; if (dt > 26) slow++; if (dt > 50) crawl++; }
          if (counted >= 20) {
            if (slow > 11 && quality > 0.6) { quality = Math.max(0.6, Math.min(quality, dpr) - 0.25); measure(); }
            // still under 20 fps at the lowest resolution, six checks in a row: the still image serves better
            strikes = (quality <= 0.6 && crawl > 15) ? strikes + 1 : 0;
            if (strikes >= 6) { gaveUp = true; lost = true; hero.classList.add('gl-lost'); running = false; return; }
            counted = 0; slow = 0; crawl = 0;
          }
        }
        last = now;
        draw(now);
        requestAnimationFrame(frame);
      });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) run(); }).observe(hero);
    }
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden) run(); });
    hero.classList.add('has-3d');
    build(built);
    if (gaveUp) return false;
    // still preparing after a moment: show the still image meanwhile
    if (!ready) stillTimer = window.setTimeout(function () { if (!ready) hero.classList.add('gl-lost'); }, 600);
    return true;
  }

  if (hero) {
    has3d = initSymbol3D();
    if (!has3d) hero.classList.add('no-3d');
    // Intro: copy and wordmark arrive once the page is ready
    window.setTimeout(function () { hero.classList.add('is-loaded'); }, 120);
    // after the intro the wordmark letters follow the scroll directly
    window.setTimeout(function () { hero.classList.add('is-settled'); }, 2600);

    frameTasks.push(function () {
      var p = heroProgress();
      var out = clamp(p / 0.22, 0, 1);
      heroFades.forEach(function (el) {
        el.style.opacity = 1 - out;
        el.style.transform = reduceMotion ? '' : 'translateY(' + (-out * 40).toFixed(1) + 'px)';
        el.style.pointerEvents = out > 0.7 ? 'none' : '';
      });
      if (!reduceMotion && hero.classList.contains('is-settled')) {
        // letters drop out one after another as the camera move begins
        heroLetters.forEach(function (g, i) {
          var t = easeInOut(clamp((p - 0.05 - i * 0.022) / 0.2, 0, 1));
          g.style.transform = t > 0 ? 'translateY(' + (t * 112).toFixed(1) + '%)' : '';
        });
      }
      if (symbol) symbol.style.setProperty('--shadow-o', clamp(1 - p * 6, 0, 1).toFixed(2));
      if (heroCurtain) heroCurtain.style.opacity = has3d ? clamp((p - 0.86) / 0.08, 0, 1).toFixed(3) : 0;
      // The philosophy block is already in place under the metal; it appears as the dive lands
      if (statementSection) {
        if (hero.classList.contains('has-3d')) {
          var so = clamp((p - 0.86) / 0.1, 0, 1);
          statementSection.style.opacity = so.toFixed(3);
          statementSection.style.pointerEvents = so < 0.5 ? 'none' : '';
        } else if (statementSection.style.opacity !== '') {
          statementSection.style.opacity = ''; statementSection.style.pointerEvents = '';
        }
      }
    });
  }

  /* ---------- Thread ------------------------------------------------------ */
  if (thread && !reduceMotion) {
    var threadPaths = $$('path', thread);
    var tState = { t: 0, target: 0, running: false };
    var drawThread = function () {
      var w = window.innerWidth, h = window.innerHeight, t = tState.t;
      thread.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      var y0 = h * (0.56 + 0.3 * Math.sin(t * 0.95 + 0.41));
      var y1 = h * (0.44 + 0.3 * Math.sin(t * 0.8 + 0.56));
      var c1y = y0 + h * 0.34 * Math.sin(t * 0.7 + 0.36);
      var c2y = y1 - h * 0.34 * Math.sin(t * 0.6 + 0.36);
      var d = 'M' + (-60) + ' ' + y0.toFixed(1) +
              ' C' + (w * 0.3).toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + (w * 0.7).toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + (w + 60) + ' ' + y1.toFixed(1);
      for (var i = 0; i < threadPaths.length; i++) threadPaths[i].setAttribute('d', d);
    };
    var runThread = function () {
      if (tState.running) return;
      tState.running = true;
      (function frame() {
        tState.t += (tState.target - tState.t) * 0.085;
        drawThread();
        if (Math.abs(tState.target - tState.t) > 0.0008) requestAnimationFrame(frame); else tState.running = false;
      })();
    };
    frameTasks.push(function (y, vh) { tState.target = y / vh; runThread(); });
    drawThread();
    thread.classList.add('is-ready');
  }

  /* ---------- Project previews: tilt toward the pointer ------------------- */
  if (finePointer && !reduceMotion) {
    $$('[data-tilt]').forEach(function (media) {
      var set = $('.device-set', media);
      if (!set) return;
      var flip = media.closest('.project--flip') ? 1 : -1;
      media.addEventListener('pointermove', function (e) {
        var r = media.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        set.style.setProperty('--ry', (px * 9).toFixed(2) + 'deg');
        set.style.setProperty('--rx', (-py * 7).toFixed(2) + 'deg');
        set.style.transitionDuration = '0.25s';
      });
      media.addEventListener('pointerleave', function () {
        set.style.transitionDuration = '';
        set.style.setProperty('--ry', (flip * 7) + 'deg');
        set.style.setProperty('--rx', '2.5deg');
      });
    });
  }

  /* ---------- Frames tip up into place, and tall screenshots scroll along -- */
  if (!reduceMotion) {
    var medias = $$('.project__media').map(function (el) {
      return { el: el, set: $('.device-set', el), pans: $$('.shot--pan > img', el) };
    });
    var stage = $('.feature__stage');
    var tagline = $('.tagline');
    frameTasks.push(function (y, vh) {
      var i, r;
      for (i = 0; i < medias.length; i++) {
        var m = medias[i];
        r = m.el.getBoundingClientRect();
        if (r.top > vh * 1.5 || r.bottom < -vh * 0.5) continue;
        m.set.style.setProperty('--lift', easeInOut(clamp((r.top - vh * 0.3) / (vh * 0.75), 0, 1)).toFixed(3));
        // starts once the frame is well in view, ends as it leaves at the top
        var p = clamp((vh * 0.12 - r.top) / (vh * 0.55), 0, 1);
        m.pans.forEach(function (img) {
          var room = Math.max(0, img.offsetHeight - img.parentNode.clientHeight);
          img.style.transform = 'translate3d(0,' + (-p * room).toFixed(1) + 'px,0)';
        });
      }
      if (stage) {
        r = stage.getBoundingClientRect();
        if (r.top < vh * 1.2 && r.bottom > -vh * 0.2) stage.style.setProperty('--grow', easeInOut(clamp((vh * 0.95 - r.top) / (vh * 0.75), 0, 1)).toFixed(4));
      }
      if (tagline) {
        r = tagline.getBoundingClientRect();
        if (r.top < vh * 1.2 && r.bottom > 0) tagline.style.setProperty('--shift', Math.pow(clamp((r.top - vh * 0.42) / (vh * 0.55), 0, 1), 2).toFixed(4));
      }
    });
  }

  /* ---------- Clips: load when near, play when seen, pause on request ------ */
  $$('.clip-toggle').forEach(function (btn) {
    var video = doc.getElementById(btn.getAttribute('data-clip'));
    if (!video || typeof video.play !== 'function') return;
    var label = $('.clip-toggle__text', btn);
    var saveData = !!(navigator.connection && navigator.connection.saveData);
    var held = reduceMotion || saveData;   // true: only the visitor starts it
    var near = false;
    var loadClip = function () {
      if (video.getAttribute('src')) return;
      var small = video.getAttribute('data-src-small');
      video.src = small && window.innerWidth < 861 ? small : video.getAttribute('data-src');
    };
    var paint = function () {
      btn.classList.toggle('is-paused', video.paused);
      if (label) label.textContent = t(video.paused ? 'Play' : 'Pause');
    };
    var start = function () {
      loadClip();
      var pr = video.play();
      if (pr && pr.catch) pr.catch(function () { paint(); });   // the poster simply stays
    };
    btn.hidden = false;
    paint();
    video.addEventListener('play', paint);
    video.addEventListener('pause', paint);
    // a clip that can't be shown keeps its still picture and loses its button
    video.addEventListener('error', function () { btn.hidden = true; });
    btn.addEventListener('click', function () {
      if (video.paused) { held = false; start(); } else { held = true; video.pause(); }
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es, io) {
        if (es[0].isIntersecting && !held) { video.preload = 'auto'; loadClip(); io.disconnect(); }
      }, { rootMargin: '700px 0px' }).observe(video);
      new IntersectionObserver(function (es) {
        near = es[es.length - 1].isIntersecting;
        if (near && !held) start(); else if (!near && !video.paused) video.pause();
      }, { threshold: 0.2 }).observe(video);
    }

    // The stops under The long way home: a progress line, and a way to jump
    var stopsBox = btn.parentNode.classList.contains('stops') ? btn.parentNode : null;
    if (!stopsBox) return;
    var stops = $$('.stops__list button', stopsBox);
    var at = stops.map(function (b) { return parseFloat(b.getAttribute('data-at')) || 0; });
    var current = -1;
    var follow = function () {
      var t = video.currentTime, end = video.duration || 16.333;
      var now = 0;
      for (var i = 0; i < at.length; i++) if (t >= at[i] - 0.17) now = i;   // the cross-fade starts a little early
      stops.forEach(function (b, i) {
        var stop = i + 1 < at.length ? at[i + 1] : end;
        b.style.setProperty('--p', i < now ? 1 : (i > now ? 0 : clamp((t - at[i]) / (stop - at[i]), 0, 1).toFixed(3)));
      });
      if (now !== current) {
        current = now;
        stops.forEach(function (b, i) { if (i === now) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      }
      if (!video.paused) requestAnimationFrame(follow);
    };
    follow();
    video.addEventListener('play', follow);
    video.addEventListener('seeked', follow);
    stops.forEach(function (b, i) {
      b.addEventListener('click', function () {
        loadClip();
        var jump = function () { video.currentTime = at[i] + 0.02; if (!held) start(); };
        if (video.readyState >= 1) jump(); else { video.addEventListener('loadedmetadata', jump, { once: true }); video.load(); }
      });
    });
  });

  /* ---------- Buttons lean a little toward the pointer -------------------- */
  if (finePointer && !reduceMotion) {
    $$('.btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * 0.22).toFixed(1) + 'px';
      });
      b.addEventListener('pointerleave', function () { b.style.translate = ''; });
    });
  }

  /* ---------- Process rail ------------------------------------------------ */
  var steps = $('.steps');
  if (steps) {
    var rail = $('.steps__rail i', steps);
    var stepEls = $$('.step', steps);
    frameTasks.push(function (y, vh) {
      var r = steps.getBoundingClientRect();
      var p = reduceMotion ? 1 : clamp((vh * 0.82 - r.top) / (vh * 0.5), 0, 1);
      if (rail) rail.style.setProperty('--p', p.toFixed(3));
      stepEls.forEach(function (el, i) { el.classList.toggle('is-on', p >= i / stepEls.length + 0.02); });
    });
  }

  /* ---------- Badge swing when it enters ---------------------------------- */
  var badge = $('.badge-wrap');
  if (badge && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es, io) {
      if (es[0].isIntersecting) { badge.classList.add('is-in'); io.disconnect(); }
    }, { threshold: 0.4 }).observe(badge);
  }

  /* ---------- Contact form ------------------------------------------------ */
  var form = $('#contact-form');
  var formStatus = form && $('.form__status', form);
  var formSubmit = form && $('button[type="submit"]', form);
  if (form && formStatus && formSubmit) {
    var status = formStatus;
    var submitBtn = formSubmit;
    var btnText = $('.btn__text', submitBtn) || submitBtn;
    var knob = $('.btn__knob', submitBtn);
    var knobIcon = knob ? knob.innerHTML : '';
    var IDLE_TEXT = (form.getAttribute('data-endpoint') || '').trim() ? t('Send message') : t('Continue in email');
    btnText.textContent = IDLE_TEXT;
    var studioEmail = (form.getAttribute('data-email') || '').trim();
    var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    var rules = {
      name: function (v) { return v.trim().length < 2 ? t('Please enter your name.') : ''; },
      email: function (v) { return !v.trim() ? t('Please enter your email address.') : (!EMAIL.test(v.trim()) ? t('That email doesn’t look right. Check for typos, e.g. name@company.com.') : ''); },
      projectType: function (v) { return !v ? t('Please choose a project type.') : ''; },
      message: function (v) { var n = v.trim().length; return n === 0 ? t('Please say a little about the project.') : (n < 20 ? t('A few more details help you get a proper reply (at least 20 characters).') : ''); }
    };

    var validateField = function (input) {
      var rule = rules[input.name];
      var field = input.closest('.field');
      if (!rule || !field) return true;
      var msg = rule(input.value);
      field.classList.toggle('is-invalid', !!msg);
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      var errorEl = $('.field__error', field);
      if (errorEl) errorEl.textContent = msg;
      return !msg;
    };

    $$('input, select, textarea', form).forEach(function (input) {
      input.addEventListener('blur', function () { var f = input.closest('.field'); if (f && (input.value || f.classList.contains('is-invalid'))) validateField(input); });
      input.addEventListener('input', function () { if (input.closest('.field') && input.closest('.field').classList.contains('is-invalid')) validateField(input); });
      input.addEventListener('change', function () { validateField(input); });
    });

    var showStatus = function (kind, title, text) {
      status.setAttribute('data-kind', kind);
      status.innerHTML = '';
      var s = doc.createElement('strong'); s.textContent = title;
      var p = doc.createElement('p'); p.textContent = text;
      status.appendChild(s); status.appendChild(p);
      status.classList.remove('is-visible'); void status.offsetWidth; status.classList.add('is-visible');
    };
    var setBusy = function (busy) {
      submitBtn.disabled = busy;
      btnText.textContent = busy ? t('Sending') : IDLE_TEXT;
      if (knob) knob.innerHTML = busy ? '<span class="spinner"></span>' : knobIcon;
    };

    // Only ever post to a real https address (never http, javascript: or a relative path)
    var safeEndpoint = function (raw) {
      try {
        var u = new URL(raw);
        return u.protocol === 'https:' ? u.href : '';
      } catch (err) { return ''; }
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (submitBtn.disabled) return;   // already sending
      var inputs = $$('input, select, textarea', form).filter(function (i) { return rules[i.name]; });
      var firstBad = null;
      inputs.forEach(function (i) { if (!validateField(i) && !firstBad) firstBad = i; });
      if (firstBad) {
        status.classList.remove('is-visible');
        firstBad.focus();
        return;
      }
      var el = form.elements;
      var val = function (name, max) {
        var field = el.namedItem(name);
        return field && typeof field.value === 'string' ? field.value.trim().slice(0, max) : '';
      };
      if (val('website', 10)) return; // honeypot: silently drop bots

      var data = {
        name: val('name', 100),
        email: val('email', 254),
        business: val('business', 120),
        projectType: val('projectType', 60),
        message: val('message', 4000)
      };
      var endpoint = safeEndpoint((form.getAttribute('data-endpoint') || '').trim());
      var accessKey = (form.getAttribute('data-access-key') || '').trim();
      if (accessKey) data.access_key = accessKey;   // Web3Forms
      var orEmail = studioEmail ? ' ' + t('You can also write to {email}.', { email: studioEmail }) : '';

      // No backend connected: hand the finished message to the visitor's own email app
      if (!endpoint || typeof window.fetch !== 'function') {
        var colon = root.lang === 'fr' ? '\u00a0: ' : ': ';
        var lines = [t('Name') + colon + data.name, t('Email') + colon + data.email];
        if (data.business) lines.push(t('Business') + colon + data.business);
        lines.push(t('Project type') + colon + data.projectType, '', data.message);
        var letter = lines.join('\n');
        showStatus('info', t('One more step: press send in your email app.'),
          t('It should open with your message ready. If nothing opens, copy the message and send it to {email}.', { email: studioEmail }));
        var copy = doc.createElement('button');
        copy.type = 'button'; copy.className = 'btn btn--sm btn--plain'; copy.textContent = t('Copy the message');
        copy.addEventListener('click', function () {
          var done = function () { copy.textContent = t('Copied'); };
          var select = function () {   // no clipboard access: show the text, ready to copy by hand
            var box = doc.createElement('textarea');
            box.readOnly = true; box.rows = 6; box.value = letter; box.className = 'form__letter'; box.setAttribute('aria-label', t('Your message'));
            copy.parentNode.replaceChild(box, copy); box.focus(); box.select();
          };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(letter).then(done, select); else select();
        });
        status.appendChild(copy);
        window.location.href = 'mailto:' + studioEmail + '?subject=' + encodeURIComponent(t('Website enquiry from {name}', { name: data.name })) + '&body=' + encodeURIComponent(letter.replace(/\n/g, '\r\n'));
        return;
      }

      setBusy(true);
      // give up after 15 seconds instead of leaving the button spinning forever
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = window.setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data),
        credentials: 'omit',
        referrerPolicy: 'strict-origin-when-cross-origin',
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        if (!res.ok) throw new Error('Request failed: ' + res.status);
        // some services answer 200 with { success: false }
        return res.json().then(function (j) { if (j && j.success === false) throw new Error('Rejected'); }, function () {});
      }).then(function () {
        form.reset();
        $$('.field', form).forEach(function (f) { f.classList.remove('is-invalid'); });
        showStatus('success', t('Thank you, {name}. Your message is on its way.', { name: data.name.split(' ')[0] }),
          t('You’ll get a reply at {email}.', { email: data.email }));
        status.focus();
      }).catch(function () {
        showStatus('error', t('Your message didn’t send.'),
          t('Something went wrong on this side. Your details are still in the form, so please try again in a moment.') + orEmail);
      }).then(function () { window.clearTimeout(timer); setBusy(false); });
    });

  }

  // "Ask for a private showing" starts the message, unless something is already written
  $$('[data-message]').forEach(function (link) {
    link.addEventListener('click', function () {
      var msg = $('#f-message'), type = $('#f-type');
      if (msg && !msg.value.trim()) { msg.value = link.getAttribute('data-message'); msg.dispatchEvent(new Event('input', { bubbles: true })); }
      if (type && !type.value) { type.value = link.getAttribute('data-type') || ''; type.dispatchEvent(new Event('input', { bubbles: true })); }
    });
  });

  /* ---------- Legal notice: links open the right panel -------------------- */
  var legalPanels = { notice: $('#legal-notice'), privacy: $('#legal-privacy') };
  $$('[data-legal]').forEach(function (link) {
    link.addEventListener('click', function () {
      var panel = legalPanels[link.getAttribute('data-legal')];
      if (panel) panel.open = true;
    });
  });

  /* ---------- Copyright year ---------------------------------------------- */
  $$('[data-year]').forEach(function (el) {
    var y = new Date().getFullYear();
    if (y > 2026) el.textContent = '2026–' + y; // first published in 2026
  });

  /* First paint */
  requestFrame();
  window.addEventListener('load', requestFrame);
  // tells the failsafe in <head> that everything above ran to the end
  window.__montraReady = true;
})();
