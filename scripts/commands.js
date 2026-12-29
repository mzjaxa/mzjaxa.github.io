/* Command bar: press "/" anywhere, or use the button at the bottom of the page.
   Uses projects, vouches, roles, root, themeToggle and renderReviews from mzja.html. */
(() => {
    const $ = id => document.getElementById(id);
    const bar = $('cmdBar'), openBtn = $('cmdOpen'), panel = $('cmdPanel');
    const log = $('cmdLog'), form = $('cmdForm'), input = $('cmdInput'), hints = $('cmdHints');
    const page = document.querySelector('main');

    /* ---------- Chat output ---------- */
    const say = (text, kind = '') => {
        const line = document.createElement('p');
        line.textContent = text;
        if (kind) line.className = kind;
        log.append(line);
        log.scrollTop = log.scrollHeight;
        return line;
    };
    const fail = text => say(text, 'bad');

    /* ---------- Easter eggs, remembered in this browser ---------- */
    const eggs = {
        staff: 'The other side', flip: 'Upside down', creative: 'Block breaker', spectator: 'Ghost mode',
        rain: 'Rainy day', thunder: 'Storm chaser', diamonds: 'Diamonds!', cat: 'Cat person',
        kill: 'Oops', op: 'Nice try', ban: 'Untouchable', fly: 'Liftoff', enchant: 'Shiny',
        seed: 'World seed', stop: 'Pulled the plug', herobrine: 'Not removed'
    };
    let found = [];
    try { found = JSON.parse(localStorage.getItem('eggs')) || []; } catch {}
    found = found.filter(id => id in eggs);
    const total = Object.keys(eggs).length;
    const egg = id => {
        if (found.includes(id)) return;
        found.push(id);
        try { localStorage.setItem('eggs', JSON.stringify(found)); } catch {}
        say(`Easter egg found: ${eggs[id]} (${found.length}/${total})`, 'egg');
        if (found.length === total) say('You found every single one. Send mzja a screenshot!', 'egg');
    };

    /* ---------- Falling things: rain and diamonds ---------- */
    const canvas = $('cmdSky'), ctx = canvas.getContext('2d');
    let drops = [], raining = false, frame = 0;
    const size = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
    const drop = type => ({
        type, x: Math.random() * canvas.width, y: -Math.random() * canvas.height,
        v: type === 'rain' ? 12 + Math.random() * 8 : 3 + Math.random() * 4, s: 8 + Math.random() * 10
    });
    const tick = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drops = drops.filter(d => {
            d.y += d.v;
            if (d.y > canvas.height + 20) {
                if (d.type !== 'rain' || !raining) return false;
                d.y = -20; d.x = Math.random() * canvas.width;
            }
            ctx.beginPath();
            if (d.type === 'rain') {
                ctx.strokeStyle = 'rgba(90, 140, 210, 0.5)';
                ctx.lineWidth = 1.5;
                ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 2, d.y + 16); ctx.stroke();
            } else {
                ctx.fillStyle = '#4fd6d2';
                ctx.moveTo(d.x, d.y - d.s); ctx.lineTo(d.x + d.s * 0.7, d.y);
                ctx.lineTo(d.x, d.y + d.s); ctx.lineTo(d.x - d.s * 0.7, d.y); ctx.fill();
            }
            return true;
        });
        frame = drops.length ? requestAnimationFrame(tick) : 0;
        if (!frame) ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    const fall = (type, count) => {
        size();
        for (let i = 0; i < count; i++) drops.push(drop(type));
        if (!frame) frame = requestAnimationFrame(tick);
    };
    addEventListener('resize', () => { if (frame) size(); });

    /* ---------- Page effects ---------- */
    const breakable = '.project, .review, .role, .chip, .vouch-list li';
    page.addEventListener('click', e => {
        const block = page.classList.contains('fx-creative') && e.target.closest(breakable);
        if (block) block.classList.add('broken');
    });
    const mode = name => {
        page.classList.remove('fx-creative', 'fx-spectator');
        page.querySelectorAll('.broken').forEach(b => b.classList.remove('broken'));
        if (name) page.classList.add(name);
    };
    const toggle = (cls, on, off) => say(page.classList.toggle(cls) ? on : off);
    const reset = () => {
        mode();
        page.classList.remove('fx-flip', 'fx-fly', 'fx-enchant');
        raining = false; drops = [];
        document.querySelectorAll('.cat').forEach(c => c.remove());
    };
    const setSide = side => {
        mode();
        root.dataset.side = side;
        document.title = side === 'staff' ? 'mzja — Minecraft Staff' : 'mzja — Minecraft Developer';
        renderReviews();
        scrollTo({ top: 0, behavior: 'instant' });
        page.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'ease-out' });
    };
    $('backToDev').addEventListener('click', () => setSide('dev'));
    $('sideSwitch').addEventListener('click', () => setSide(root.dataset.side === 'dev' ? 'staff' : 'dev'));
    const setTheme = theme => { if (root.dataset.theme !== theme) themeToggle.click(); };

    const summonCat = () => {
        const cat = document.createElement('div');
        cat.className = 'cat';
        cat.setAttribute('aria-hidden', 'true');
        cat.innerHTML = `<svg viewBox="0 0 90 60"><g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round">
            <path d="M16 32C4 28 4 14 10 8"/><path class="leg" d="M26 42v13"/><path class="leg b" d="M34 42v13"/>
            <path class="leg" d="M52 42v13"/><path class="leg b" d="M60 42v13"/></g>
            <g fill="currentColor"><rect x="14" y="24" width="52" height="22" rx="11"/><circle cx="68" cy="22" r="13"/>
            <path d="M57 16 57 2 67 10zM79 16 79 2 69 10z"/></g>
            <g fill="#fff"><circle cx="65" cy="21" r="2.2"/><circle cx="74" cy="21" r="2.2"/></g></svg>`;
        document.body.append(cat);
        cat.addEventListener('animationend', e => { if (e.target === cat) cat.remove(); });
    };

    /* ---------- Commands ----------
       Give a command `help` to list it in /help. Without it, the command stays secret. */
    const places = () => [...document.querySelectorAll('section[id]')].filter(s => s.offsetParent).map(s => s.id);
    const commands = {
        help: { help: 'show this list', run() {
            Object.entries(commands).filter(([, c]) => c.help)
                .forEach(([name, c]) => say(`/${name}${c.use ? ' ' + c.use : ''}: ${c.help}`));
            say('The best ones are not on this list. Think like a Minecraft player.', 'egg');
        } },
        tp: { help: 'jump to a section', use: '<place>', args: places, run([place]) {
            if (!places().includes(place)) return fail(`Usage: /tp ${places().join(' | ')}`);
            $(place).scrollIntoView();
            say(`Teleported you to ${place}.`);
        } },
        time: { help: 'light or dark mode', use: 'set <day|night>', args: () => ['set day', 'set night'], run(args) {
            const t = args[args.length - 1];
            if (t !== 'day' && t !== 'night') return fail('Usage: /time set day | night');
            setTheme(t === 'day' ? 'light' : 'dark');
            say(`Set the time to ${t}.`);
        } },
        plugins: { help: "list mzja's projects", run() {
            say(`Plugins (${projects.length + 1}): MZHub, ${projects.map(p => p.name).join(', ')}`, 'good');
        } },
        list: { help: 'see who vouches for mzja', run() { say(`${vouches.length} people vouch for mzja: ${vouches.join(', ')}`); } },
        msg: { help: 'message mzja', use: 'mzja', args: () => ['mzja'], run() {
            const a = document.createElement('a');
            a.href = document.querySelector('.hero-actions a').href;
            a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open Discord';
            say("mzja can't read this chat, but Discord works: ").append(a);
        } },
        eggs: { help: 'see how many easter eggs you found', run() {
            say(`Easter eggs: ${found.length}/${total}`, 'egg');
            if (found.length) say(found.map(id => eggs[id]).join(', '));
        } },
        reset: { help: 'undo every effect', run() { reset(); say('Everything is back to normal.'); } },
        clear: { help: 'empty the chat', run() { log.replaceChildren(); } },

        /* Secret from here on */
        gamemode: { run([m]) {
            const now = `Set own game mode to ${m}.`;
            if (m === 'creative') { mode('fx-creative'); say(`${now} Click any card to break it. /gamemode survival puts them back.`); return egg('creative'); }
            if (m === 'survival') { mode(); return say(now); }
            if (m === 'spectator') { mode('fx-spectator'); say(`${now} /gamemode survival brings you back.`); return egg('spectator'); }
            if (m === 'adventure') return say('You can look, but you cannot break anything. So, a normal website.');
            fail('Game modes: survival, creative, adventure, spectator.');
        } },
        staff: { run() {
            if (root.dataset.side === 'staff') return say('You are already on the staff side. /dev takes you back.');
            reset(); setSide('staff'); close();
            say('Opened the staff side. /dev takes you back.', 'good');
            egg('staff');
        } },
        dev: { run() {
            if (root.dataset.side === 'dev') return say('You are already on the developer side.');
            setSide('dev'); close();
            say('Back to the developer side.', 'good');
        } },
        weather: { args: () => ['clear', 'rain', 'thunder'], run([w]) {
            if (w === 'clear') { raining = false; return say('Set the weather to clear.'); }
            if (w !== 'rain' && w !== 'thunder') return fail('Usage: /weather clear | rain | thunder');
            if (!raining) { raining = true; fall('rain', 160); }
            if (w === 'thunder') setTheme('dark');
            say(`Set the weather to ${w}. /weather clear stops it.`);
            egg(w);
        } },
        give: { run(args) {
            if (!args.join(' ').includes('diamond')) return fail('mzja only hands out diamonds.');
            say('Gave 64 diamonds to you. No refunds.');
            fall('diamond', 64);
            egg('diamonds');
        } },
        summon: { run([mob]) {
            if (mob === 'herobrine') return commands.herobrine.run();
            if (mob !== 'cat') return fail('Only cats are allowed here. Try again.');
            summonCat(); say('Summoned a cat.'); egg('cat');
        } },
        dinnerbone: { run() { toggle('fx-flip', 'Did the website just flip? Run it again to fix it.', 'Right way up again.'); egg('flip'); } },
        fly: { run() { toggle('fx-fly', 'Set flying to true. Look at the photo.', 'Set flying to false.'); if (page.classList.contains('fx-fly')) scrollTo(0, 0); egg('fly'); } },
        enchant: { run() { toggle('fx-enchant', 'Applied Shiny V to the big name at the top.', 'Removed the enchantment.'); if (page.classList.contains('fx-enchant')) scrollTo(0, 0); egg('enchant'); } },
        kill: { run() { close(); $('deathScreen').showModal(); egg('kill'); } },
        op: { run() { fail('Nice try. Only mzja can do that.'); egg('op'); } },
        ban: { run([who = 'nobody']) {
            if (who.toLowerCase() === 'mzja') { fail('You cannot ban the owner. This has been reported to the owner.'); return egg('ban'); }
            say(`Banned ${who}. Not really, but it felt good.`);
        } },
        seed: { run() { say('Seed: 67726520 (it spells nothing, stop looking)'); egg('seed'); } },
        stop: { run() { say('Stopping the server...'); setTimeout(() => { say('Just kidding. Websites do not sleep.'); egg('stop'); }, 1200); } },
        herobrine: { run() { say('Removed Herobrine.'); setTimeout(() => { say('<Herobrine> no you did not', 'bad'); egg('herobrine'); }, 1800); } },
        tps: { run() { say('TPS: 20.0, 20.0, 20.0. Of course.', 'good'); } },
        say: { run(args) { say(args.length ? `[You] ${args.join(' ')}` : 'You said nothing. Wise.'); } }
    };
    const alias = { gm: 'gamemode', tell: 'msg', w: 'msg', pl: 'plugins', '?': 'help', deop: 'op', grumm: 'dinnerbone' };

    const run = text => {
        const [raw, ...rest] = text.replace(/^\/+\s*/, '').trim().split(/\s+/);
        const name = raw.toLowerCase();
        const key = Object.hasOwn(alias, name) ? alias[name] : name;
        say(`/${[raw, ...rest].join(' ')}`, 'typed');
        if (!Object.hasOwn(commands, key)) return fail(`Unknown command "${raw}". Try /help.`);
        commands[key].run(key === 'say' ? rest : rest.map(a => a.toLowerCase()));
    };

    /* Links to mzja.html#staff open the staffing side straight away */
    if (location.hash === '#staff') setSide('staff');

    /* ---------- Typing, suggestions and history ---------- */
    const matches = () => {
        const text = input.value.replace(/^\//, '').toLowerCase();
        const [name, ...rest] = text.split(' ');
        if (!rest.length) return Object.keys(commands).filter(c => commands[c].help && c.startsWith(name) && c !== name);
        const cmd = Object.hasOwn(commands, name) && commands[name];
        const typed = rest.join(' ');
        return cmd && cmd.args ? cmd.args().filter(a => a.startsWith(typed) && a !== typed).map(a => `${name} ${a}`) : [];
    };
    const suggest = () => {
        hints.replaceChildren(...matches().map(m => {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = '/' + m;
            b.addEventListener('click', () => complete(m));
            return b;
        }));
    };
    const complete = m => {
        const wantsMore = !m.includes(' ') && commands[m].args;
        input.value = '/' + m + (wantsMore ? ' ' : '');
        suggest();
        input.focus();
    };

    const history = [];
    let at = 0;
    const open = () => {
        panel.hidden = false; openBtn.hidden = true;
        openBtn.setAttribute('aria-expanded', 'true');
        if (!log.children.length) say('Type /help to see the commands. Some are secret.');
        if (!input.value) input.value = '/';
        suggest();
        input.focus();
    };
    const close = () => {
        panel.hidden = true; openBtn.hidden = false;
        openBtn.setAttribute('aria-expanded', 'false');
        openBtn.focus({ preventScroll: true });
    };

    openBtn.addEventListener('click', open);
    $('cmdClose').addEventListener('click', close);
    input.addEventListener('input', suggest);
    form.addEventListener('submit', e => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text.replace(/\//g, '')) return;
        history.push(text); at = history.length;
        input.value = '/';
        run(text);
        if (!panel.hidden) suggest();
    });
    input.addEventListener('keydown', e => {
        if (e.key === 'Tab' && !e.shiftKey && input.value.length > 1 && matches().length) { e.preventDefault(); complete(matches()[0]); }
        if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && history.length) {
            e.preventDefault();
            at = Math.max(0, Math.min(history.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
            input.value = history[at] || '/';
            suggest();
        }
    });
    bar.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) close(); });
    document.addEventListener('keydown', e => {
        if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.target.closest('input, textarea, dialog')) return;
        e.preventDefault();
        open();
    });
})();
