const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('motion-ready');

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08, rootMargin: '0px 0px 40px 0px' });

  function observe(root) {
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    if (root.matches('[data-reveal]')) observer.observe(root);
    root.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element));
  }

  observe(document.body);
  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) observe(node);
    }
  }).observe(document.body, { childList: true, subtree: true });
}

const whatsappLink = document.createElement('a');
whatsappLink.className = 'whatsapp-float';
whatsappLink.href = 'https://wa.me/59895008218?text=Hola%2C%20quisiera%20hablar%20con%20Daver%20Inmobiliaria';
whatsappLink.target = '_blank';
whatsappLink.rel = 'noopener noreferrer';
whatsappLink.setAttribute('aria-label', 'Escribinos por WhatsApp');
whatsappLink.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path fill="currentColor" d="M16 2.7A13.2 13.2 0 0 0 4.65 22.65L2.8 29.2l6.72-1.76A13.3 13.3 0 1 0 16 2.7Zm0 24.1a10.8 10.8 0 0 1-5.52-1.51l-.4-.24-3.97 1.04 1.06-3.88-.26-.41A10.85 10.85 0 1 1 16 26.8Zm5.95-8.13c-.33-.16-1.95-.96-2.25-1.07-.3-.11-.52-.16-.74.16-.22.33-.85 1.07-1.04 1.29-.19.22-.38.24-.71.08-.33-.17-1.4-.52-2.67-1.65-.99-.88-1.65-1.96-1.84-2.29-.19-.33-.02-.5.14-.67.15-.15.33-.38.49-.57.17-.19.22-.33.33-.55.11-.22.06-.41-.03-.57-.08-.17-.74-1.78-1.02-2.44-.27-.64-.54-.55-.74-.56h-.63c-.22 0-.57.08-.87.41-.3.33-1.15 1.13-1.15 2.75s1.18 3.18 1.35 3.4c.16.22 2.32 3.55 5.63 4.98.79.34 1.4.54 1.88.69.79.25 1.5.22 2.07.13.63-.09 1.95-.79 2.23-1.57.27-.77.27-1.43.19-1.56-.08-.14-.3-.22-.63-.39Z"/></svg>';
document.body.append(whatsappLink);
