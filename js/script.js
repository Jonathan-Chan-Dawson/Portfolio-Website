document.addEventListener('DOMContentLoaded', () => {
  const navigation = document.querySelector('.top-tabs');
  if (navigation) {
    const menu = document.createElement('button');
    menu.type = 'button';
    menu.className = 'mobile-menu';
    navigation.id = 'mainNavigation';
    menu.setAttribute('aria-controls', navigation.id);
    const setMenu = open => {
      menu.textContent = open ? 'Close ×' : 'Menu ☰';
      menu.setAttribute('aria-expanded', String(open));
      navigation.classList.toggle('expanded', open);
    };
    setMenu(false);
    navigation.before(menu);
    menu.onclick = () => setMenu(!navigation.classList.contains('expanded'));
    document.addEventListener('click', event => {
      if (!menu.contains(event.target)) setMenu(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && navigation.classList.contains('expanded')) {
        setMenu(false);
        menu.focus();
      }
    });
  }
  const toast = document.querySelector('#toast');
  const showToast = (message) => {
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 3200);
  };

  const toolsGrid = document.querySelector('.tools-grid');
  if (toolsGrid) {
    const toolNames = ['Question', 'Oracle', 'Terminal', 'Clicker', 'View all'];
    const toolTabs = document.createElement('div');
    toolTabs.className = 'tool-tabs';
    toolTabs.setAttribute('role', 'tablist');
    toolTabs.setAttribute('aria-label', 'Playground tools');
    toolTabs.innerHTML = toolNames.map((name, index) => `<button class="tool-tab${index === 0 ? ' active' : ''}" role="tab" aria-selected="${index === 0}" data-tool="${index}">0${index + 1} / ${name}</button>`).join('');
    toolsGrid.before(toolTabs);
    const panels = [...toolsGrid.querySelectorAll('.tool-panel')];
    panels.forEach((panel, index) => { panel.classList.toggle('active', index === 0); panel.dataset.toolPanel = String(index); });
    toolTabs.addEventListener('click', (event) => {
      const tab = event.target.closest('.tool-tab');
      if (!tab) return;
      toolTabs.querySelectorAll('.tool-tab').forEach((item) => { item.classList.toggle('active', item === tab); item.setAttribute('aria-selected', String(item === tab)); });
      const showAll = tab.dataset.tool === '4';
      toolsGrid.classList.toggle('view-all', showAll);
      panels.forEach((panel) => panel.classList.toggle('active', showAll || panel.dataset.toolPanel === tab.dataset.tool));
    });
    const questionInput = document.createElement('input');
    questionInput.className = 'question-input';
    questionInput.id = 'questionInput';
    questionInput.value = 'Do you like surprises?';
    questionInput.setAttribute('aria-label', 'Question text');
    const questionText = document.querySelector('#questionText') || document.querySelector('.question-stage span');
    if (questionText) { questionText.textContent = questionInput.value; questionText.closest('.tool-panel').querySelector('.question-stage').before(questionInput); questionInput.addEventListener('input', () => { questionText.textContent = questionInput.value || ' '; }); }
  }

  document.querySelectorAll('.filters button').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.filters button').forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      document.querySelectorAll('.project-card').forEach((card) => {
        card.hidden = button.dataset.filter !== 'all' && card.dataset.filter !== button.dataset.filter;
      });
    });
  });

  const signals = ['Hidden room', 'Identity check', 'Surprise', 'Power up', 'System log'];
  const key = id => 'jd-signal-' + id;
  const found = new Set();
  function refreshSignals() {
    signals.forEach((name, id) => {
      try { if (localStorage.getItem(key(id))) found.add(id); } catch {}
      const clue = document.querySelectorAll('#clues li')[id];
      if (clue && found.has(id)) {
        clue.classList.add('received');
        clue.textContent = '✓ ' + name;
      }
    });
    const complete = found.size === signals.length;
    const count = document.querySelector('#foundCount');
    if (count) {
      count.textContent = found.size + ' / ' + signals.length;
      document.querySelector('#reward').hidden = !complete;
    }
    document.body.classList.toggle('aurora', complete);
  }
  function discover(id) {
    const fresh = !found.has(id);
    found.add(id);
    try { localStorage.setItem(key(id), '1'); } catch {}
    refreshSignals();
    showToast(fresh && found.size === signals.length
      ? 'All five found! Aurora unlocked on the homepage.'
      : signals[id] + ' · ' + found.size + '/5 signals found');
  }
  refreshSignals();
  window.addEventListener('pageshow', refreshSignals);
  window.addEventListener('storage', refreshSignals);

  const doorGrid = document.querySelector('#doorGrid');
  for (let index = 1; doorGrid && index <= 12; index += 1) {
    const door = document.createElement('button');
    door.className = 'door';
    door.setAttribute('aria-pressed', 'false');
    door.innerHTML = `<span class="door-number">DOOR_${String(index).padStart(2, '0')}</span><span class="door-knob"></span>`;
    door.addEventListener('click', () => {
      const open = door.classList.toggle('open');
      door.setAttribute('aria-pressed', String(open));
      if (!open) { document.querySelector('#vaultMessage').textContent = 'Door closed.'; return; }
      const messages = ['A quiet room full of loud ideas.', 'You found a pixel hiding in plain sight.', 'This door leads to another door.', 'The void says: keep making.', 'Nothing here. Which is suspicious.'];
      const message = index === 7 ? 'Signal received. You found the room behind the room.' : messages[index % messages.length];
      document.querySelector('#vaultMessage').textContent = message;
      if (index === 7) discover(0);
    });
    doorGrid.appendChild(door);
  }

  const numberDisplay = document.querySelector('#randomNumber');
  const numberButton = document.querySelector('#numberBtn');
  if (numberButton) numberButton.addEventListener('click', () => { numberDisplay.textContent = Math.floor(Math.random() * 900) + 100; });

  const printButton = document.querySelector('#printBtn');
  if (printButton) printButton.addEventListener('click', () => {
    const input = document.querySelector('#terminalInput');
    const output = document.querySelector('#terminalOutput');
    const match = input.value.trim().toLowerCase() === 'whoami';
    output.append(document.createElement('br'), '> ' + input.value);
    if (match) {
      output.append(document.createElement('br'), 'Jonathan Dawson // Signal received');
      discover(1);
    }
    output.scrollTop = output.scrollHeight;
    input.value = '';
  });
  document.querySelector('#terminalInput')?.addEventListener('keydown', event => {
    if (event.key === 'Enter') printButton.click();
  });

  const noButton = document.querySelector('#noBtn');
  const noMessages = ['Too slow.', 'Nice try.', 'The NO button has relocated.', 'It yearns to be free.'];
  if (noButton) {
    noButton.addEventListener('mouseenter', () => { noButton.style.transform = `translate(${Math.random() * 120 - 60}px, ${Math.random() * 70 - 35}px)`; document.querySelector('#questionStatus').textContent = noMessages[Math.floor(Math.random() * noMessages.length)]; });
    document.querySelector('#yesBtn').addEventListener('click', () => { document.querySelector('#questionStatus').textContent = 'Surprise! You found a signal.'; discover(2); });
  }

  let clicks = 0;
  let level = 0;
  const clickButton = document.querySelector('#clickButton');
  if (clickButton) {
    const balance = document.querySelector('#clickCount');
    clickButton.addEventListener('click', () => {
      clicks += level + 1;
      balance.textContent = clicks;
    });
    document.querySelector('#upgradeButton').addEventListener('click', event => {
      const cost = 10 + level * 15;
      if (clicks < cost) return showToast(`Need ${cost - clicks} more to upgrade.`);
      clicks -= cost;
      balance.textContent = clicks;
      level++;
      event.currentTarget.querySelector('span').textContent = 10 + level * 15;
      document.querySelector('#upgradeStatus').textContent = `Level ${level} / +${level + 1} per click`;
      if (level === 1) discover(3);
    });
  }

  let knocks = 0;
  document.querySelector('#logoSecret')?.addEventListener('click', () => {
    if (++knocks === 5) {
      discover(4);
      knocks = 0;
    } else showToast('System log · ' + knocks + ' of 5 knocks');
  });
});
