const navigation = document.querySelector('.signal-nav');
const navLinks = [...document.querySelectorAll('.signal-nav a')];
const sections = [...document.querySelectorAll('main > section')];
const filter = document.querySelector('#skillFilter');
const skillGroups = [...document.querySelectorAll('.tool-group')];
const skillEmpty = document.querySelector('#skillEmpty');

window.createPortfolioField?.(document.querySelector('#signal-field'), {sections});

let activeIndex = -1;
let navFrame = 0;
function updateNavigation() {
  navFrame = 0;
  const edge = innerHeight * .40;
  const index = sections.findLastIndex(section => section.getBoundingClientRect().top <= edge);
  const next = Math.max(0, index);
  if (activeIndex === next) return;
  activeIndex = next;
  navLinks.forEach((link, position) => {
    if (position === next) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  const activeLink = navLinks[next];
  if (activeLink && navigation.scrollWidth > navigation.clientWidth) {
    const link = activeLink.getBoundingClientRect();
    const nav = navigation.getBoundingClientRect();
    const offset = Math.min(link.left - nav.left, 0) + Math.max(link.right - nav.right, 0);
    if (offset) navigation.scrollBy({ left: offset, behavior: 'instant' });
  }
}
function queueNavigation() {
  if (!navFrame) navFrame = requestAnimationFrame(updateNavigation);
}
window.addEventListener('scroll', queueNavigation, {passive:true});
window.addEventListener('resize', queueNavigation);
updateNavigation();

filter?.addEventListener('input', (event) => {
  const value = event.target.value.trim().toLowerCase();
  let hasResults = false;
  skillGroups.forEach((group) => {
    const matches = group.textContent.toLowerCase().includes(value);
    group.hidden = !matches;
    hasResults ||= matches;
  });
  skillEmpty.textContent = hasResults ? '' : 'No matching skills.';
});

const contact = document.querySelector('#contactForm');
contact?.addEventListener('keydown', event => {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    contact.requestSubmit();
  }
});
contact?.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const subject = encodeURIComponent(`Portfolio enquiry from ${form.get('name')}`);
  const body = encodeURIComponent(`${form.get('message')}\n\nAbout: ${form.get('about')}\nReply to: ${form.get('email')}`);
  window.location.href = `mailto:saifi121004@gmail.com?subject=${subject}&body=${body}`;
  document.querySelector('#formStatus').textContent = 'Opening your mail client…';
});

document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
    event.target.closest('input, textarea, select, button, a, dialog, [contenteditable], #hire-panel')) return;
  const key = event.key.toLowerCase();
  if (key !== 'j' && key !== 'k') return;
  const index = Math.max(0, Math.min(sections.length - 1, activeIndex + (key === 'j' ? 1 : -1)));
  navLinks[index]?.click();
});

const caseFile = document.querySelector('#case-file');
if (caseFile?.showModal) {
  document.querySelectorAll('.project-card').forEach((card) => {
    const heading = card.querySelector('h3');
    const source = card.querySelector('a');
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'button case-open';
    open.textContent = 'View case file';
    open.setAttribute('aria-label', `View case file: ${heading.textContent}`);
    open.addEventListener('click', () => {
      caseFile.querySelector('#case-title').textContent = heading.textContent;
      caseFile.querySelector('.case-meta').textContent = card.querySelector('.project-top').innerText.replace(/\s*\n\s*/g,' · ');
      caseFile.querySelector('.case-description').textContent = card.querySelector('p').textContent;
      caseFile.querySelector('.case-stack').textContent = [...card.querySelectorAll('.project-stats span')].map(tag => tag.textContent).join(' · ');
      const link = caseFile.querySelector('.case-link');
      link.href = source.href;
      link.textContent = source.textContent.replace(/\s*↗$/, '');
      caseFile.showModal();
    });
    source.replaceWith(open);
  });
}
